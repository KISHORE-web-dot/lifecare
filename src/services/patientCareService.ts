import {
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  type AiMessage,
  type CaregiverLink,
  type ChildProfile,
  type CycleLog,
  type EmergencyContact,
  type EmergencyRequest,
  type HealthcareExpense,
  type HealthReading,
  type MedicalRecord,
  type MedicineItem,
  type MoodLog,
  type NotificationItem,
  type UserProfile,
  UserRole,
  VerificationStatus,
} from '../types/models';

export interface LiveDataState<T> {
  status: 'loading' | 'success' | 'error';
  data: T;
  error?: string;
}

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
  unsubscribeFactory: (
    onNext: (data: T) => void,
    onErr: (err: unknown) => void
  ) => Unsubscribe,
  callback: (state: LiveDataState<T>) => void,
  emptyValue: NoInfer<T>
): Unsubscribe {
  callback({ status: 'loading', data: emptyValue });
  return unsubscribeFactory(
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

export function subscribeUserProfile(
  uid: string,
  callback: (state: LiveDataState<UserProfile | null>) => void
): Unsubscribe {
  if (!uid) {
    callback({ status: 'success', data: null });
    return () => {};
  }
  const path = `users/${uid}`;
  callback({ status: 'loading', data: null });
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        callback({ status: 'success', data: null });
      } else {
        callback({
          status: 'success',
          data: { ...(snap.data() as Omit<UserProfile, 'id'>), id: snap.id },
        });
      }
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        callback({
          status: 'error',
          data: null,
          error: wrapped instanceof Error ? wrapped.message : 'Failed to load profile',
        });
      }
    }
  );
}

export async function saveOnboardingProfile(params: {
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  preferredLanguage: string;
  lowBandwidthMode: boolean;
  elderlyMode: boolean;
  consentAccepted: boolean;
  aiTrainingConsent: boolean;
  bloodGroup: string;
  allergies: string;
  emergencyNotes: string;
  isNewProfile: boolean;
}): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}`;
  const trimmedName = params.displayName.trim();
  if (!trimmedName) throw new Error('Display name is required.');

  const safeRole = params.role === UserRole.SUPER_ADMIN ? UserRole.PATIENT : params.role;
  const verification =
    safeRole === UserRole.DOCTOR ||
    safeRole === UserRole.HOSPITAL_ADMIN ||
    safeRole === UserRole.PHARMACY_ADMIN
      ? VerificationStatus.PENDING
      : VerificationStatus.NONE;

  try {
    const basePayload: Record<string, unknown> = {
      displayName: trimmedName.slice(0, 100),
      email: params.email.trim().slice(0, 120),
      phone: params.phone.trim().slice(0, 30),
      role: safeRole,
      verificationStatus: verification,
      preferredLanguage: (params.preferredLanguage || 'en').slice(0, 10),
      lowBandwidthMode: Boolean(params.lowBandwidthMode),
      elderlyMode: Boolean(params.elderlyMode),
      consentAccepted: Boolean(params.consentAccepted),
      aiTrainingConsent: Boolean(params.aiTrainingConsent),
      bloodGroup: params.bloodGroup.trim().slice(0, 10),
      allergies: params.allergies.trim().slice(0, 300),
      emergencyNotes: params.emergencyNotes.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    };

    if (params.isNewProfile) {
      await setDoc(doc(db, 'users', uid), {
        userId: uid,
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid), basePayload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateAccessibilityAndConsent(params: {
  preferredLanguage?: string;
  lowBandwidthMode?: boolean;
  elderlyMode?: boolean;
  aiTrainingConsent?: boolean;
  role?: UserRole;
}): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}`;
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (params.preferredLanguage !== undefined) {
    updates.preferredLanguage = params.preferredLanguage.slice(0, 10);
  }
  if (params.lowBandwidthMode !== undefined) {
    updates.lowBandwidthMode = params.lowBandwidthMode;
  }
  if (params.elderlyMode !== undefined) {
    updates.elderlyMode = params.elderlyMode;
  }
  if (params.aiTrainingConsent !== undefined) {
    updates.aiTrainingConsent = params.aiTrainingConsent;
  }
  if (params.role && params.role !== UserRole.SUPER_ADMIN) {
    updates.role = params.role;
    updates.verificationStatus =
      params.role === UserRole.DOCTOR ||
      params.role === UserRole.HOSPITAL_ADMIN ||
      params.role === UserRole.PHARMACY_ADMIN
        ? VerificationStatus.PENDING
        : VerificationStatus.NONE;
  }
  try {
    await updateDoc(doc(db, 'users', uid), updates);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Module 1: Medicines
export function subscribeMedicines(
  uid: string,
  callback: (state: LiveDataState<MedicineItem[]>) => void
): Unsubscribe {
  const path = `users/${uid}/medicines`;
  return safeListen(
    'medicines',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'users', uid, 'medicines'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => onNext(mapDocs<MedicineItem>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export async function addMedicine(item: {
  name: string;
  dosage: string;
  frequency: string;
  scheduleTime: string;
  durationDays: number;
  remainingQuantity: number;
  lowStockThreshold: number;
  sharedWithCaregiver: boolean;
  notes: string;
}): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/medicines`;
  if (!item.name.trim() || !item.dosage.trim()) {
    throw new Error('Medicine name and dosage are required.');
  }
  try {
    const ref = doc(collection(db, 'users', uid, 'medicines'));
    await setDoc(ref, {
      userId: uid,
      name: item.name.trim().slice(0, 100),
      dosage: item.dosage.trim().slice(0, 60),
      frequency: ['DAILY', 'WEEKLY', 'CUSTOM'].includes(item.frequency) ? item.frequency : 'DAILY',
      scheduleTime: (item.scheduleTime.trim() || '08:00 AM').slice(0, 40),
      durationDays: Math.min(3650, Math.max(1, Math.trunc(item.durationDays || 30))),
      remainingQuantity: Math.min(10000, Math.max(0, Math.trunc(item.remainingQuantity || 0))),
      lowStockThreshold: Math.min(500, Math.max(0, Math.trunc(item.lowStockThreshold || 5))),
      lastStatus: 'PENDING',
      sharedWithCaregiver: Boolean(item.sharedWithCaregiver),
      notes: item.notes.trim().slice(0, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateMedicineDoseStatus(
  medicineId: string,
  newStatus: string,
  newRemainingQuantity: number
): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/medicines/${medicineId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'medicines', medicineId), {
      lastStatus: newStatus,
      remainingQuantity: Math.min(10000, Math.max(0, Math.trunc(newRemainingQuantity))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteMedicine(medicineId: string): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/medicines/${medicineId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'medicines', medicineId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Module 3: Health Readings
export function subscribeHealthReadings(
  uid: string,
  callback: (state: LiveDataState<HealthReading[]>) => void
): Unsubscribe {
  const path = `users/${uid}/health_readings`;
  return safeListen(
    'health readings',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'users', uid, 'health_readings'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => onNext(mapDocs<HealthReading>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export async function addHealthReading(reading: {
  metricType: string;
  valuePrimary: number;
  valueSecondary: number | null;
  unit: string;
  notes: string;
}): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/health_readings`;
  try {
    const payload: Record<string, unknown> = {
      userId: uid,
      metricType: reading.metricType,
      valuePrimary: Math.min(1000, Math.max(0, reading.valuePrimary)),
      unit: reading.unit.trim().slice(0, 20),
      notes: reading.notes.trim().slice(0, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (reading.valueSecondary !== null && !Number.isNaN(reading.valueSecondary)) {
      payload.valueSecondary = Math.min(500, Math.max(0, reading.valueSecondary));
    }
    await setDoc(doc(collection(db, 'users', uid, 'health_readings')), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Module 4: Mood Logs
export function subscribeMoodLogs(
  uid: string,
  callback: (state: LiveDataState<MoodLog[]>) => void
): Unsubscribe {
  const path = `users/${uid}/mood_logs`;
  return safeListen(
    'mood logs',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'users', uid, 'mood_logs'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => onNext(mapDocs<MoodLog>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export async function addMoodLog(log: {
  moodScore: number;
  moodLabel: string;
  sleepHours: number;
  stressLevel: number;
  journalEntry: string;
  breathingCompleted: boolean;
}): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/mood_logs`;
  try {
    await setDoc(doc(collection(db, 'users', uid, 'mood_logs')), {
      userId: uid,
      moodScore: Math.min(5, Math.max(1, Math.trunc(log.moodScore))),
      moodLabel: (log.moodLabel.trim() || 'Balanced').slice(0, 40),
      sleepHours: Math.min(24, Math.max(0, log.sleepHours)),
      stressLevel: Math.min(10, Math.max(1, Math.trunc(log.stressLevel))),
      journalEntry: log.journalEntry.trim().slice(0, 2000),
      breathingCompleted: Boolean(log.breathingCompleted),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Module 7: Digital Medical Records
export function subscribeMedicalRecords(
  uid: string,
  callback: (state: LiveDataState<MedicalRecord[]>) => void
): Unsubscribe {
  const path = `users/${uid}/medical_records`;
  return safeListen(
    'medical records',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'users', uid, 'medical_records'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => onNext(mapDocs<MedicalRecord>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export async function addMedicalRecord(record: {
  title: string;
  category: string;
  fileFormat: string;
  summary: string;
  recordDate: string;
  sharedDoctorNames?: string;
}): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/medical_records`;
  if (!record.title.trim()) throw new Error('Document title is required.');
  const safeFormat = ['PDF', 'JPG', 'JPEG', 'PNG'].includes(record.fileFormat.toUpperCase())
    ? record.fileFormat.toUpperCase()
    : 'PDF';
  try {
    await setDoc(doc(collection(db, 'users', uid, 'medical_records')), {
      userId: uid,
      title: record.title.trim().slice(0, 120),
      category: record.category,
      fileFormat: safeFormat,
      summary: record.summary.trim().slice(0, 1000),
      recordDate: (record.recordDate.trim() || '2026-12-01').slice(0, 40),
      sharedDoctorNames: (record.sharedDoctorNames || '').trim().slice(0, 300),
      accessCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateRecordSharing(
  recordId: string,
  sharedDoctorNames: string,
  incrementAccess = false
): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/medical_records/${recordId}`;
  const updates: Record<string, unknown> = {
    sharedDoctorNames: sharedDoctorNames.trim().slice(0, 300),
    updatedAt: serverTimestamp(),
  };
  if (incrementAccess) {
    updates.accessCount = increment(1);
  }
  try {
    await updateDoc(doc(db, 'users', uid, 'medical_records', recordId), updates);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteMedicalRecord(recordId: string): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/medical_records/${recordId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'medical_records', recordId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Module 5: Emergency Contacts & SOS
export function subscribeEmergencyContacts(
  uid: string,
  callback: (state: LiveDataState<EmergencyContact[]>) => void
): Unsubscribe {
  const path = `users/${uid}/emergency_contacts`;
  return safeListen(
    'emergency contacts',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'users', uid, 'emergency_contacts'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => onNext(mapDocs<EmergencyContact>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export async function addEmergencyContact(contact: {
  name: string;
  relation: string;
  phone: string;
  notifyOnSos?: boolean;
}): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/emergency_contacts`;
  if (!contact.name.trim() || contact.phone.trim().length < 3) {
    throw new Error('Valid contact name and phone number are required.');
  }
  try {
    await setDoc(doc(collection(db, 'users', uid, 'emergency_contacts')), {
      userId: uid,
      name: contact.name.trim().slice(0, 100),
      relation: (contact.relation.trim() || 'Family').slice(0, 50),
      phone: contact.phone.trim().slice(0, 30),
      notifyOnSos: contact.notifyOnSos ?? true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteEmergencyContact(contactId: string): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/emergency_contacts/${contactId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'emergency_contacts', contactId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeMySosRequests(
  uid: string,
  callback: (state: LiveDataState<EmergencyRequest[]>) => void
): Unsubscribe {
  const path = 'emergency_requests';
  return safeListen(
    'SOS history',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'emergency_requests'), where('userId', '==', uid), limit(30)),
        (snap) => {
          const items = mapDocs<EmergencyRequest>(snap.docs).sort(
            (a, b) => getTimeSeconds(b.createdAt) - getTimeSeconds(a.createdAt)
          );
          onNext(items);
        },
        onErr
      ),
    callback,
    []
  );
}

export async function triggerSosRequest(params: {
  userName: string;
  bloodGroup: string;
  allergies: string;
  locationLabel: string;
  contactsCount: number;
}): Promise<void> {
  const uid = requireUid();
  const path = 'emergency_requests';
  try {
    await setDoc(doc(collection(db, 'emergency_requests')), {
      userId: uid,
      userName: (params.userName.trim() || 'LifeCare Patient').slice(0, 100),
      bloodGroup: params.bloodGroup.trim().slice(0, 10),
      allergies: params.allergies.trim().slice(0, 300),
      locationLabel: (params.locationLabel.trim() || 'Location shared by user').slice(0, 200),
      status: 'ACTIVE',
      notifiedContactsCount: Math.min(100, Math.max(0, Math.trunc(params.contactsCount))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function resolveSosRequest(sosId: string): Promise<void> {
  requireUid();
  const path = `emergency_requests/${sosId}`;
  try {
    await updateDoc(doc(db, 'emergency_requests', sosId), {
      status: 'RESOLVED',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Module 10: Women's Healthcare
export function subscribeCycleLogs(
  uid: string,
  callback: (state: LiveDataState<CycleLog[]>) => void
): Unsubscribe {
  const path = `users/${uid}/cycles`;
  return safeListen(
    'cycle logs',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'users', uid, 'cycles'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => onNext(mapDocs<CycleLog>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export async function addCycleLog(cycle: {
  startDate: string;
  cycleLengthDays: number;
  periodDays: number;
  symptoms: string;
  pregnancyWeek: number;
  privateNote: string;
}): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/cycles`;
  try {
    await setDoc(doc(collection(db, 'users', uid, 'cycles')), {
      userId: uid,
      startDate: (cycle.startDate.trim() || '2026-12-01').slice(0, 40),
      cycleLengthDays: Math.min(90, Math.max(15, Math.trunc(cycle.cycleLengthDays || 28))),
      periodDays: Math.min(20, Math.max(1, Math.trunc(cycle.periodDays || 5))),
      symptoms: cycle.symptoms.trim().slice(0, 300),
      pregnancyWeek: Math.min(45, Math.max(0, Math.trunc(cycle.pregnancyWeek || 0))),
      privateNote: cycle.privateNote.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Module 14: Child Vaccination Tracker
export function subscribeChildren(
  uid: string,
  callback: (state: LiveDataState<ChildProfile[]>) => void
): Unsubscribe {
  const path = `users/${uid}/children`;
  return safeListen(
    'child profiles',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'users', uid, 'children'), orderBy('createdAt', 'desc'), limit(30)),
        (snap) => onNext(mapDocs<ChildProfile>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export async function addChildProfile(child: {
  childName: string;
  dateOfBirth: string;
  countryCode: string;
}): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/children`;
  if (!child.childName.trim()) throw new Error('Child name is required.');
  try {
    await setDoc(doc(collection(db, 'users', uid, 'children')), {
      userId: uid,
      childName: child.childName.trim().slice(0, 80),
      dateOfBirth: (child.dateOfBirth.trim() || '2025-01-15').slice(0, 40),
      countryCode: (child.countryCode.trim() || 'IN').slice(0, 10),
      completedVaccinesCsv: '',
      certificateNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateChildVaccines(
  childId: string,
  completedCsv: string,
  certNotes: string
): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/children/${childId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'children', childId), {
      completedVaccinesCsv: completedCsv.slice(0, 1000),
      certificateNotes: certNotes.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Module 15: Healthcare Expenses
export function subscribeExpenses(
  uid: string,
  callback: (state: LiveDataState<HealthcareExpense[]>) => void
): Unsubscribe {
  const path = `users/${uid}/expenses`;
  return safeListen(
    'expenses',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'users', uid, 'expenses'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => onNext(mapDocs<HealthcareExpense>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export async function addExpense(expense: {
  title: string;
  category: string;
  estimatedAmount: number;
  actualAmount: number;
  insuranceProvider: string;
  hospitalName: string;
}): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/expenses`;
  if (!expense.title.trim()) throw new Error('Expense title is required.');
  const safeCat = ['CONSULTATION', 'DIAGNOSTIC', 'PROCEDURE', 'PHARMACY'].includes(expense.category)
    ? expense.category
    : 'CONSULTATION';
  try {
    await setDoc(doc(collection(db, 'users', uid, 'expenses')), {
      userId: uid,
      title: expense.title.trim().slice(0, 120),
      category: safeCat,
      estimatedAmount: Math.min(10000000, Math.max(0, expense.estimatedAmount || 0)),
      actualAmount: Math.min(10000000, Math.max(0, expense.actualAmount || 0)),
      insuranceProvider: expense.insuranceProvider.trim().slice(0, 100),
      hospitalName: expense.hospitalName.trim().slice(0, 120),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Module 6: AI Conversations
export function subscribeAiMessages(
  uid: string,
  callback: (state: LiveDataState<AiMessage[]>) => void
): Unsubscribe {
  const path = `users/${uid}/ai_conversations`;
  return safeListen(
    'AI conversation history',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'users', uid, 'ai_conversations'), orderBy('createdAt', 'asc'), limit(60)),
        (snap) => onNext(mapDocs<AiMessage>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export async function saveAiMessage(
  sender: 'USER' | 'ASSISTANT',
  text: string,
  languageCode: string,
  flaggedUrgent: boolean
): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/ai_conversations`;
  const trimmed = text.trim().slice(0, 8000);
  if (!trimmed) return;
  try {
    await setDoc(doc(collection(db, 'users', uid, 'ai_conversations')), {
      userId: uid,
      sender,
      text: trimmed,
      languageCode: (languageCode || 'en').slice(0, 10),
      flaggedUrgent: Boolean(flaggedUrgent),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Module 11: Elderly Care & Caregiver Links
export function subscribeCaregiverLinks(
  uid: string,
  callback: (state: LiveDataState<CaregiverLink[]>) => void
): Unsubscribe {
  const path = `users/${uid}/caregiver_links`;
  return safeListen(
    'caregiver links',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'users', uid, 'caregiver_links'), orderBy('createdAt', 'desc'), limit(30)),
        (snap) => onNext(mapDocs<CaregiverLink>(snap.docs)),
        onErr
      ),
    callback,
    []
  );
}

export async function addCaregiverLink(link: {
  elderlyName: string;
  caregiverName: string;
  caregiverEmail: string;
  relationship: string;
  canViewMedications?: boolean;
  canReceiveSos?: boolean;
  wellnessStatus?: string;
}): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/caregiver_links`;
  if (!link.caregiverName.trim() || !link.elderlyName.trim()) {
    throw new Error('Caregiver and elderly member names are required.');
  }
  try {
    await setDoc(doc(collection(db, 'users', uid, 'caregiver_links')), {
      userId: uid,
      caregiverName: link.caregiverName.trim().slice(0, 100),
      caregiverEmail: link.caregiverEmail.trim().slice(0, 120),
      relationship: (link.relationship.trim() || 'Family').slice(0, 50),
      elderlyName: link.elderlyName.trim().slice(0, 100),
      canViewMedications: link.canViewMedications ?? true,
      canReceiveSos: link.canReceiveSos ?? true,
      wellnessStatus: link.wellnessStatus || 'PENDING',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCaregiverWellness(linkId: string, status: string): Promise<void> {
  const uid = requireUid();
  const path = `users/${uid}/caregiver_links/${linkId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'caregiver_links', linkId), {
      wellnessStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Notifications
export function subscribeNotifications(
  uid: string,
  callback: (state: LiveDataState<NotificationItem[]>) => void
): Unsubscribe {
  const path = 'notifications';
  return safeListen(
    'notifications',
    path,
    (onNext, onErr) =>
      onSnapshot(
        query(collection(db, 'notifications'), where('userId', '==', uid), limit(30)),
        (snap) => {
          const items = mapDocs<NotificationItem>(snap.docs).sort(
            (a, b) => getTimeSeconds(b.createdAt) - getTimeSeconds(a.createdAt)
          );
          onNext(items);
        },
        onErr
      ),
    callback,
    []
  );
}

export async function createNotification(
  title: string,
  message: string,
  category: string
): Promise<void> {
  const uid = requireUid();
  const path = 'notifications';
  try {
    await setDoc(doc(collection(db, 'notifications')), {
      userId: uid,
      title: title.trim().slice(0, 120),
      message: message.trim().slice(0, 400),
      category: category.slice(0, 40),
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  requireUid();
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function getTimeSeconds(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    return Number((ts as { seconds: number }).seconds) || 0;
  }
  if (ts instanceof Date) return Math.floor(ts.getTime() / 1000);
  return 0;
}
