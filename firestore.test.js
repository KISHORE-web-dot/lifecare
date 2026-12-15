const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_123";
const BOB_UID = "bob_456";
const ADMIN_UID = "admin_789";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

test("Unauthenticated users cannot read or write any LifeCare collections", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).get());
  await assertFails(unauthDb.collection("doctors").get());
  await assertFails(
    unauthDb.collection("users").doc(ALICE_UID).collection("medicines").doc("med_1").set({
      userId: ALICE_UID,
      name: "Metformin",
      dosage: "500mg",
      frequency: "DAILY",
      scheduleTime: "08:00",
      durationDays: 30,
      remainingQuantity: 28,
      lowStockThreshold: 5,
      lastStatus: "PENDING",
      sharedWithCaregiver: true,
      createdAt: new Date(Date.now() - 1000),
      updatedAt: new Date(Date.now() - 1000),
    })
  );
});

test("User profile: owner create/update works; self-escalation to SUPER_ADMIN or VERIFIED doctor fails", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, {
    email: "alice@example.com",
    email_verified: true,
  }).firestore();
  const now = new Date(Date.now() - 1000);

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).set({
      userId: ALICE_UID,
      displayName: "Alice Patient",
      email: "alice@example.com",
      role: "PATIENT",
      verificationStatus: "NONE",
      preferredLanguage: "en",
      lowBandwidthMode: false,
      elderlyMode: false,
      consentAccepted: true,
      aiTrainingConsent: false,
      createdAt: now,
      updatedAt: now,
    })
  );

  // Privilege escalation attempt to SUPER_ADMIN must fail
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      role: "SUPER_ADMIN",
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Self-verifying as DOCTOR must fail
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      role: "DOCTOR",
      verificationStatus: "VERIFIED",
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Applying as DOCTOR with PENDING status succeeds
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).update({
      role: "DOCTOR",
      verificationStatus: "PENDING",
      updatedAt: new Date(Date.now() - 500),
    })
  );
});

test("User-scoped medicines & private mental health mood logs enforce strict owner isolation", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const now = new Date(Date.now() - 1000);

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("medicines").doc("med_1").set({
      userId: ALICE_UID,
      name: "Vitamin D3",
      dosage: "1000 IU",
      frequency: "DAILY",
      scheduleTime: "09:00",
      durationDays: 60,
      remainingQuantity: 45,
      lowStockThreshold: 7,
      lastStatus: "PENDING",
      sharedWithCaregiver: false,
      createdAt: now,
      updatedAt: now,
    })
  );

  // Partial update on medicine
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("medicines").doc("med_1").update({
      lastStatus: "TAKEN",
      remainingQuantity: 44,
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Cross-user read/write blocked
  await assertFails(bobDb.collection("users").doc(ALICE_UID).collection("medicines").get());

  // Private mood log isolated even from admin
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("mood_logs").doc("mood_1").set({
      userId: ALICE_UID,
      moodScore: 4,
      moodLabel: "Calm",
      sleepHours: 7.5,
      stressLevel: 3,
      journalEntry: "Felt rested after morning breathing.",
      breathingCompleted: true,
      createdAt: now,
      updatedAt: now,
    })
  );

  const adminDb = testEnv.authenticatedContext(ADMIN_UID, {
    email: "720824103081@hit.edu.in",
    email_verified: true,
  }).firestore();
  await assertFails(adminDb.collection("users").doc(ALICE_UID).collection("mood_logs").get());
});

test("Doctors verification, scoped appointments, and blood request consent rules", async () => {
  const doctorDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const patientDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, {
    email: "720824103081@hit.edu.in",
    email_verified: true,
  }).firestore();
  const now = new Date(Date.now() - 1000);

  // Doctor cannot self-verify
  await assertFails(
    doctorDb.collection("doctors").doc("doc_bob").set({
      ownerId: BOB_UID,
      name: "Dr. Bob",
      specialty: "General Medicine",
      location: "Chennai",
      qualification: "MBBS, MD",
      experienceYears: 8,
      consultationFee: 500,
      verified: true,
      telemedicineReady: true,
      createdAt: now,
      updatedAt: now,
    })
  );

  // Doctor creates unverified listing
  await assertSucceeds(
    doctorDb.collection("doctors").doc("doc_bob").set({
      ownerId: BOB_UID,
      name: "Dr. Bob",
      specialty: "General Medicine",
      location: "Chennai",
      qualification: "MBBS, MD",
      experienceYears: 8,
      consultationFee: 500,
      verified: false,
      telemedicineReady: true,
      createdAt: now,
      updatedAt: now,
    })
  );

  // Admin verifies doctor
  await assertSucceeds(
    adminDb.collection("doctors").doc("doc_bob").update({
      verified: true,
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Patient books appointment and queries with patientId filter
  await assertSucceeds(
    patientDb.collection("appointments").doc("appt_1").set({
      patientId: ALICE_UID,
      patientName: "Alice",
      doctorId: "doc_bob",
      doctorOwnerId: BOB_UID,
      doctorName: "Dr. Bob",
      specialty: "General Medicine",
      consultationMode: "ONLINE_VIDEO",
      slotLabel: "Tomorrow 10:00 AM",
      feeAmount: 500,
      status: "BOOKED",
      languageCode: "ta",
      createdAt: now,
      updatedAt: now,
    })
  );

  await assertSucceeds(
    patientDb.collection("appointments").where("patientId", "==", ALICE_UID).get()
  );

  // Unfiltered appointments query fails
  await assertFails(patientDb.collection("appointments").get());

  // Blood request consent flow
  await assertSucceeds(
    patientDb.collection("blood_requests").doc("req_1").set({
      requesterId: ALICE_UID,
      requesterName: "Alice",
      bloodGroup: "O+",
      city: "Chennai",
      urgency: "URGENT",
      hospitalName: "City General",
      status: "OPEN",
      createdAt: now,
      updatedAt: now,
    })
  );

  // Donor Bob consents
  await assertSucceeds(
    doctorDb.collection("blood_requests").doc("req_1").update({
      status: "DONOR_CONSENTED",
      consentedDonorId: BOB_UID,
      consentedDonorContact: "Ready via hospital blood bank desk",
      updatedAt: new Date(Date.now() - 500),
    })
  );
});
