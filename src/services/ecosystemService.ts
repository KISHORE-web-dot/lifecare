import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  type Appointment,
  type BloodDonor,
  type BloodRequest,
  type DoctorProfile,
  type EmergencyRequest,
  type HospitalProfile,
  type PharmacyProfile,
  type PharmacyRequest,
  type QueueToken,
  type UserProfile,
  type VerificationStatus,
} from '../types/models';
import { getTimeSeconds, type LiveDataState } from './patientCareService';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Google Sign-In is required.');
  return uid;
}

function mapDocs<T extends { id: string }>(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>
): T[] {
  return docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id }) as T);
}

function safeListen<T>(
  label: string,
  path: string,
  factory: (onNext: (data: T) => void, onErr: (err: unknown) => void) => Unsubscribe,
  callback: (state: LiveDataState<T>) => void,
  emptyValue: NoInfer<T>
): Unsubscribe {
  callback({ status: 'loading', data: emptyValue });
  return factory(
    (data) => callback({ status: 'success', data }),
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        callback({
          status: 'error',
          data: emptyValue,
          error: wrapped instanceof Error ? wrapped.message : `Unable to load ${label}`,
        });
      }
    }
  );
}

// --- Doctors & Appointments ---
export function subscribeDoctors(callback: (state: LiveDataState<DoctorProfile[]>) => void): Unsubscribe {
  return safeListen(
    'doctors',
    'doctors',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'doctors'), limit(50)),
        (snap) => {
          const list = mapDocs<DoctorProfile>(snap.docs).sort(
            (a, b) => Number(Boolean(b.verified)) - Number(Boolean(a.verified))
          );
          onNext(list);
        },
        onErr
      ),
    callback,
    []
  );
}

export function subscribePatientAppointments(
  uid: string,
  callback: (state: LiveDataState<Appointment[]>) => void
): Unsubscribe {
  return safeListen(
    'patient appointments',
    'appointments',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'appointments'), where('patientId', '==', uid), limit(50)),
        (snap) => {
          const list = mapDocs<Appointment>(snap.docs).sort(
            (a, b) => getTimeSeconds(b.createdAt) - getTimeSeconds(a.createdAt)
          );
          onNext(list);
        },
        onErr
      ),
    callback,
    []
  );
}

export function subscribeDoctorAppointments(
  doctorOwnerId: string,
  callback: (state: LiveDataState<Appointment[]>) => void
): Unsubscribe {
  return safeListen(
    'doctor appointments',
    'appointments',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'appointments'), where('doctorOwnerId', '==', doctorOwnerId), limit(50)),
        (snap) => {
          const list = mapDocs<Appointment>(snap.docs).sort(
            (a, b) => getTimeSeconds(b.createdAt) - getTimeSeconds(a.createdAt)
          );
          onNext(list);
        },
        onErr
      ),
    callback,
    []
  );
}

export async function registerOrUpdateDoctorProfile(
  doctor: {
    name: string;
    specialty: string;
    location: string;
    qualification: string;
    experienceYears: number;
    consultationFee: number;
    languagesCsv: string;
    slotsCsv: string;
    telemedicineReady: boolean;
  },
  existingId?: string
): Promise<void> {
  const uid = requireUid();
  if (!doctor.name.trim() || !doctor.specialty.trim()) {
    throw new Error('Doctor name and specialty are required.');
  }
  const path = existingId ? `doctors/${existingId}` : 'doctors';
  try {
    if (!existingId) {
      await setDoc(doc(collection(db, 'doctors')), {
        ownerId: uid,
        name: doctor.name.trim().slice(0, 100),
        specialty: doctor.specialty.trim().slice(0, 80),
        location: (doctor.location.trim() || 'Telemedicine').slice(0, 120),
        qualification: (doctor.qualification.trim() || 'MBBS').slice(0, 120),
        experienceYears: Math.min(80, Math.max(0, Math.trunc(doctor.experienceYears || 0))),
        consultationFee: Math.min(100000, Math.max(0, doctor.consultationFee || 0)),
        languagesCsv: doctor.languagesCsv.trim().slice(0, 200),
        slotsCsv: doctor.slotsCsv.trim().slice(0, 400),
        verified: false,
        telemedicineReady: Boolean(doctor.telemedicineReady),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'doctors', existingId), {
        name: doctor.name.trim().slice(0, 100),
        specialty: doctor.specialty.trim().slice(0, 80),
        location: (doctor.location.trim() || 'Telemedicine').slice(0, 120),
        qualification: (doctor.qualification.trim() || 'MBBS').slice(0, 120),
        experienceYears: Math.min(80, Math.max(0, Math.trunc(doctor.experienceYears || 0))),
        consultationFee: Math.min(100000, Math.max(0, doctor.consultationFee || 0)),
        languagesCsv: doctor.languagesCsv.trim().slice(0, 200),
        slotsCsv: doctor.slotsCsv.trim().slice(0, 400),
        telemedicineReady: Boolean(doctor.telemedicineReady),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function bookAppointment(params: {
  doctor: DoctorProfile;
  patientName: string;
  consultationMode: string;
  slotLabel: string;
  languageCode: string;
}): Promise<void> {
  const uid = requireUid();
  try {
    await setDoc(doc(collection(db, 'appointments')), {
      patientId: uid,
      patientName: (params.patientName.trim() || 'Patient').slice(0, 100),
      doctorId: params.doctor.id,
      doctorOwnerId: params.doctor.ownerId,
      doctorName: params.doctor.name,
      specialty: params.doctor.specialty,
      consultationMode: params.consultationMode,
      slotLabel: (params.slotLabel.trim() || 'Next Available').slice(0, 80),
      feeAmount: params.doctor.consultationFee,
      status: 'BOOKED',
      languageCode: (params.languageCode || 'en').slice(0, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'appointments');
  }
}

export async function patientUpdateAppointment(
  appointmentId: string,
  status: 'RESCHEDULED' | 'CANCELLED',
  slotLabel: string,
  consultationMode: string
): Promise<void> {
  requireUid();
  const path = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      status,
      slotLabel: slotLabel.slice(0, 80),
      consultationMode,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function doctorUpdateAppointment(
  appointmentId: string,
  status: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED',
  prescriptionNotes: string
): Promise<void> {
  requireUid();
  const path = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      status,
      prescriptionNotes: prescriptionNotes.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Hospitals & Queue Manager ---
export function subscribeHospitals(
  callback: (state: LiveDataState<HospitalProfile[]>) => void
): Unsubscribe {
  return safeListen(
    'hospitals',
    'hospitals',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'hospitals'), limit(50)),
        (snap) => {
          const list = mapDocs<HospitalProfile>(snap.docs).sort(
            (a, b) => Number(Boolean(b.verified)) - Number(Boolean(a.verified))
          );
          onNext(list);
        },
        onErr
      ),
    callback,
    []
  );
}

export function subscribePatientQueueTokens(
  uid: string,
  callback: (state: LiveDataState<QueueToken[]>) => void
): Unsubscribe {
  return safeListen(
    'queue tokens',
    'queue_tokens',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'queue_tokens'), where('patientId', '==', uid), limit(30)),
        (snap) => {
          const list = mapDocs<QueueToken>(snap.docs).sort(
            (a, b) => getTimeSeconds(b.createdAt) - getTimeSeconds(a.createdAt)
          );
          onNext(list);
        },
        onErr
      ),
    callback,
    []
  );
}

export function subscribeHospitalQueueTokens(
  hospitalOwnerId: string,
  callback: (state: LiveDataState<QueueToken[]>) => void
): Unsubscribe {
  return safeListen(
    'hospital queue tokens',
    'queue_tokens',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'queue_tokens'), where('hospitalOwnerId', '==', hospitalOwnerId), limit(50)),
        (snap) => {
          const list = mapDocs<QueueToken>(snap.docs).sort((a, b) => a.tokenNumber - b.tokenNumber);
          onNext(list);
        },
        onErr
      ),
    callback,
    []
  );
}

export async function registerOrUpdateHospital(
  hospital: {
    name: string;
    location: string;
    departmentsCsv: string;
    currentTokenNumber: number;
    activeQueueCount: number;
    avgConsultMinutes: number;
    consultationEstimate: number;
    diagnosticEstimate: number;
    procedureEstimate: number;
    emergencyPhone: string;
  },
  existingId?: string
): Promise<void> {
  const uid = requireUid();
  if (!hospital.name.trim() || !hospital.location.trim()) {
    throw new Error('Hospital name and location are required.');
  }
  const path = existingId ? `hospitals/${existingId}` : 'hospitals';
  try {
    const shared = {
      name: hospital.name.trim().slice(0, 120),
      location: hospital.location.trim().slice(0, 120),
      departmentsCsv: hospital.departmentsCsv.trim().slice(0, 400),
      currentTokenNumber: Math.min(100000, Math.max(0, Math.trunc(hospital.currentTokenNumber || 0))),
      activeQueueCount: Math.min(10000, Math.max(0, Math.trunc(hospital.activeQueueCount || 0))),
      avgConsultMinutes: Math.min(180, Math.max(1, Math.trunc(hospital.avgConsultMinutes || 10))),
      consultationEstimate: Math.min(1000000, Math.max(0, hospital.consultationEstimate || 0)),
      diagnosticEstimate: Math.min(1000000, Math.max(0, hospital.diagnosticEstimate || 0)),
      procedureEstimate: Math.min(10000000, Math.max(0, hospital.procedureEstimate || 0)),
      emergencyPhone: hospital.emergencyPhone.trim().slice(0, 30),
      updatedAt: serverTimestamp(),
    };

    if (!existingId) {
      await setDoc(doc(collection(db, 'hospitals')), {
        ownerId: uid,
        ...shared,
        verified: false,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'hospitals', existingId), shared);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function generateQueueToken(
  hospital: HospitalProfile,
  patientName: string,
  department: string
): Promise<void> {
  const uid = requireUid();
  const nextToken = Math.max(1, hospital.currentTokenNumber + hospital.activeQueueCount + 1);
  const estimatedWait = Math.min(1440, Math.max(0, hospital.activeQueueCount * hospital.avgConsultMinutes));
  try {
    await setDoc(doc(collection(db, 'queue_tokens')), {
      patientId: uid,
      patientName: (patientName.trim() || 'Patient').slice(0, 100),
      hospitalId: hospital.id,
      hospitalOwnerId: hospital.ownerId,
      hospitalName: hospital.name,
      department: (department.trim() || 'General Medicine').slice(0, 80),
      tokenNumber: nextToken,
      status: 'WAITING',
      estimatedWaitMinutes: estimatedWait,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'queue_tokens');
  }
}

export async function cancelQueueToken(tokenId: string): Promise<void> {
  requireUid();
  try {
    await updateDoc(doc(db, 'queue_tokens', tokenId), {
      status: 'CANCELLED',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `queue_tokens/${tokenId}`);
  }
}

export async function hospitalUpdateToken(
  tokenId: string,
  status: string,
  estimatedWaitMinutes: number
): Promise<void> {
  requireUid();
  try {
    await updateDoc(doc(db, 'queue_tokens', tokenId), {
      status,
      estimatedWaitMinutes: Math.min(1440, Math.max(0, Math.trunc(estimatedWaitMinutes))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `queue_tokens/${tokenId}`);
  }
}

// --- Pharmacies & Requests ---
export function subscribePharmacies(
  callback: (state: LiveDataState<PharmacyProfile[]>) => void
): Unsubscribe {
  return safeListen(
    'pharmacies',
    'pharmacies',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'pharmacies'), limit(50)),
        (snap) => {
          const list = mapDocs<PharmacyProfile>(snap.docs).sort(
            (a, b) => Number(Boolean(b.verified)) - Number(Boolean(a.verified))
          );
          onNext(list);
        },
        onErr
      ),
    callback,
    []
  );
}

export function subscribePatientPharmacyRequests(
  uid: string,
  callback: (state: LiveDataState<PharmacyRequest[]>) => void
): Unsubscribe {
  return safeListen(
    'pharmacy requests',
    'pharmacy_requests',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'pharmacy_requests'), where('patientId', '==', uid), limit(30)),
        (snap) => {
          const list = mapDocs<PharmacyRequest>(snap.docs).sort(
            (a, b) => getTimeSeconds(b.createdAt) - getTimeSeconds(a.createdAt)
          );
          onNext(list);
        },
        onErr
      ),
    callback,
    []
  );
}

export function subscribePharmacyOwnerRequests(
  pharmacyOwnerId: string,
  callback: (state: LiveDataState<PharmacyRequest[]>) => void
): Unsubscribe {
  return safeListen(
    'incoming pharmacy orders',
    'pharmacy_requests',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'pharmacy_requests'), where('pharmacyOwnerId', '==', pharmacyOwnerId), limit(50)),
        (snap) => {
          const list = mapDocs<PharmacyRequest>(snap.docs).sort(
            (a, b) => getTimeSeconds(b.createdAt) - getTimeSeconds(a.createdAt)
          );
          onNext(list);
        },
        onErr
      ),
    callback,
    []
  );
}

export async function registerOrUpdatePharmacy(
  pharmacy: {
    name: string;
    location: string;
    operatingHours: string;
    phone: string;
    catalogSummary: string;
  },
  existingId?: string
): Promise<void> {
  const uid = requireUid();
  if (!pharmacy.name.trim() || !pharmacy.location.trim()) {
    throw new Error('Pharmacy name and location are required.');
  }
  const path = existingId ? `pharmacies/${existingId}` : 'pharmacies';
  try {
    const shared = {
      name: pharmacy.name.trim().slice(0, 120),
      location: pharmacy.location.trim().slice(0, 120),
      operatingHours: (pharmacy.operatingHours.trim() || '8:00 AM - 10:00 PM').slice(0, 80),
      phone: pharmacy.phone.trim().slice(0, 30),
      catalogSummary: pharmacy.catalogSummary.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    };
    if (!existingId) {
      await setDoc(doc(collection(db, 'pharmacies')), {
        ownerId: uid,
        ...shared,
        verified: false,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'pharmacies', existingId), shared);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createPharmacyRequest(params: {
  pharmacy: PharmacyProfile;
  patientName: string;
  medicineQuery: string;
  requestType: string;
  prescriptionNote: string;
}): Promise<void> {
  const uid = requireUid();
  if (!params.medicineQuery.trim()) throw new Error('Medicine name or inquiry is required.');
  try {
    await setDoc(doc(collection(db, 'pharmacy_requests')), {
      patientId: uid,
      patientName: (params.patientName.trim() || 'Patient').slice(0, 100),
      pharmacyId: params.pharmacy.id,
      pharmacyOwnerId: params.pharmacy.ownerId,
      pharmacyName: params.pharmacy.name,
      medicineQuery: params.medicineQuery.trim().slice(0, 200),
      requestType: params.requestType,
      status: 'PENDING',
      prescriptionNote: params.prescriptionNote.trim().slice(0, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'pharmacy_requests');
  }
}

export async function updatePharmacyRequestStatus(
  requestId: string,
  status: string
): Promise<void> {
  requireUid();
  try {
    await updateDoc(doc(db, 'pharmacy_requests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `pharmacy_requests/${requestId}`);
  }
}

// --- Blood Donors & Requests ---
export function subscribeBloodDonors(
  callback: (state: LiveDataState<BloodDonor[]>) => void
): Unsubscribe {
  return safeListen(
    'blood donors',
    'blood_donors',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'blood_donors'), limit(50)),
        (snap) => onNext(mapDocs<BloodDonor>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export function subscribeBloodRequests(
  callback: (state: LiveDataState<BloodRequest[]>) => void
): Unsubscribe {
  return safeListen(
    'blood requests',
    'blood_requests',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'blood_requests'), limit(50)),
        (snap) => {
          const list = mapDocs<BloodRequest>(snap.docs).sort(
            (a, b) => getTimeSeconds(b.createdAt) - getTimeSeconds(a.createdAt)
          );
          onNext(list);
        },
        onErr
      ),
    callback,
    []
  );
}

export async function saveBloodDonorProfile(
  donor: {
    displayName: string;
    bloodGroup: string;
    city: string;
    available: boolean;
    donationCount: number;
    eligibleConfirmed: boolean;
    lastDonationNote?: string;
  },
  existingId?: string
): Promise<void> {
  const uid = requireUid();
  if (!donor.city.trim()) throw new Error('City is required for donor search.');
  const path = existingId ? `blood_donors/${existingId}` : 'blood_donors';
  try {
    const shared = {
      displayName: (donor.displayName.trim() || 'Volunteer Donor').slice(0, 100),
      bloodGroup: donor.bloodGroup,
      city: donor.city.trim().slice(0, 80),
      available: Boolean(donor.available),
      donationCount: Math.min(500, Math.max(0, Math.trunc(donor.donationCount || 0))),
      eligibleConfirmed: Boolean(donor.eligibleConfirmed),
      lastDonationNote: (donor.lastDonationNote || '').trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    };
    if (!existingId) {
      await setDoc(doc(collection(db, 'blood_donors')), {
        userId: uid,
        ...shared,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'blood_donors', existingId), shared);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createBloodRequest(request: {
  requesterName: string;
  bloodGroup: string;
  city: string;
  hospitalName: string;
  urgency: string;
}): Promise<void> {
  const uid = requireUid();
  if (!request.city.trim() || !request.hospitalName.trim()) {
    throw new Error('City and hospital name are required.');
  }
  try {
    await setDoc(doc(collection(db, 'blood_requests')), {
      requesterId: uid,
      requesterName: (request.requesterName.trim() || 'Requester').slice(0, 100),
      bloodGroup: request.bloodGroup,
      city: request.city.trim().slice(0, 80),
      urgency: request.urgency,
      hospitalName: request.hospitalName.trim().slice(0, 120),
      status: 'OPEN',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'blood_requests');
  }
}

export async function consentToBloodRequest(
  requestId: string,
  donorContactNote: string
): Promise<void> {
  const uid = requireUid();
  if (!donorContactNote.trim()) {
    throw new Error('Please enter how the requester can reach you.');
  }
  try {
    await updateDoc(doc(db, 'blood_requests', requestId), {
      status: 'DONOR_CONSENTED',
      consentedDonorId: uid,
      consentedDonorContact: donorContactNote.trim().slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `blood_requests/${requestId}`);
  }
}

export async function updateBloodRequestStatus(
  requestId: string,
  status: string
): Promise<void> {
  requireUid();
  try {
    await updateDoc(doc(db, 'blood_requests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `blood_requests/${requestId}`);
  }
}

// --- Admin Oversight ---
export function subscribeAllUsersForAdmin(
  callback: (state: LiveDataState<UserProfile[]>) => void
): Unsubscribe {
  return safeListen(
    'users',
    'users',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'users'), limit(100)),
        (snap) => onNext(mapDocs<UserProfile>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export function subscribeAllSosForAdmin(
  callback: (state: LiveDataState<EmergencyRequest[]>) => void
): Unsubscribe {
  return safeListen(
    'SOS monitor',
    'emergency_requests',
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'emergency_requests'), limit(50)),
        (snap) => {
          const list = mapDocs<EmergencyRequest>(snap.docs).sort(
            (a, b) => getTimeSeconds(b.createdAt) - getTimeSeconds(a.createdAt)
          );
          onNext(list);
        },
        onErr
      ),
    callback,
    []
  );
}

export async function adminVerifyDoctor(doctorId: string, verified: boolean): Promise<void> {
  requireUid();
  try {
    await updateDoc(doc(db, 'doctors', doctorId), { verified, updatedAt: serverTimestamp() });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `doctors/${doctorId}`);
  }
}

export async function adminVerifyHospital(hospitalId: string, verified: boolean): Promise<void> {
  requireUid();
  try {
    await updateDoc(doc(db, 'hospitals', hospitalId), { verified, updatedAt: serverTimestamp() });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `hospitals/${hospitalId}`);
  }
}

export async function adminVerifyPharmacy(pharmacyId: string, verified: boolean): Promise<void> {
  requireUid();
  try {
    await updateDoc(doc(db, 'pharmacies', pharmacyId), { verified, updatedAt: serverTimestamp() });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `pharmacies/${pharmacyId}`);
  }
}

export async function adminUpdateUserVerification(
  userId: string,
  status: VerificationStatus
): Promise<void> {
  requireUid();
  try {
    await updateDoc(doc(db, 'users', userId), {
      verificationStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function seedDebugDemoEcosystem(): Promise<void> {
  if (!import.meta.env.DEV) {
    throw new Error('Demo seeding is only enabled in development mode.');
  }
  const uid = requireUid();
  const demoEntries: Array<{
    collectionName: 'doctors' | 'hospitals' | 'pharmacies';
    docId: string;
    data: Record<string, unknown>;
  }> = [
    {
      collectionName: 'doctors',
      docId: 'demo_doc_meera',
      data: {
        ownerId: uid,
        name: '[DEMO] Dr. Meera Sundaram',
        specialty: 'General Medicine',
        location: 'Chennai Rural Connect',
        qualification: 'MBBS, MD (General Medicine)',
        experienceYears: 11,
        consultationFee: 350,
        languagesCsv: 'Tamil, English',
        slotsCsv: '09:30 AM,11:30 AM,04:30 PM',
        verified: false,
        telemedicineReady: true,
      },
    },
    {
      collectionName: 'doctors',
      docId: 'demo_doc_arjun',
      data: {
        ownerId: uid,
        name: '[DEMO] Dr. Arjun Nair',
        specialty: 'Pediatrics & Child Care',
        location: 'Coimbatore Hub',
        qualification: 'MBBS, DCH',
        experienceYears: 9,
        consultationFee: 450,
        languagesCsv: 'English, Tamil',
        slotsCsv: '10:00 AM,02:00 PM,06:00 PM',
        verified: false,
        telemedicineReady: true,
      },
    },
    {
      collectionName: 'hospitals',
      docId: 'demo_hosp_city',
      data: {
        ownerId: uid,
        name: '[DEMO] LifeCare Community Hospital',
        location: 'Anna Nagar, Chennai',
        departmentsCsv: 'General Medicine,Cardiology,Pediatrics,Maternity,Emergency',
        currentTokenNumber: 14,
        activeQueueCount: 4,
        avgConsultMinutes: 8,
        consultationEstimate: 400,
        diagnosticEstimate: 1100,
        procedureEstimate: 12500,
        emergencyPhone: '108',
        verified: false,
      },
    },
    {
      collectionName: 'pharmacies',
      docId: 'demo_pharm_green',
      data: {
        ownerId: uid,
        name: '[DEMO] MedTrust 24x7 Pharmacy',
        location: 'T. Nagar, Chennai',
        operatingHours: 'Open 24 Hours (Demo)',
        phone: '044-0000-1111',
        catalogSummary:
          'Chronic care, pediatric syrups, inhalers, insulin (availability verified on request)',
        verified: false,
      },
    },
  ];

  for (const entry of demoEntries) {
    const path = `${entry.collectionName}/${entry.docId}`;
    const ref = doc(db, entry.collectionName, entry.docId);
    try {
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, {
          ...entry.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }
}
