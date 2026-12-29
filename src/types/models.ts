export enum UserRole {
  PATIENT = 'PATIENT',
  DOCTOR = 'DOCTOR',
  HOSPITAL_ADMIN = 'HOSPITAL_ADMIN',
  PHARMACY_ADMIN = 'PHARMACY_ADMIN',
  BLOOD_DONOR = 'BLOOD_DONOR',
  CAREGIVER = 'CAREGIVER',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

export const USER_ROLE_META: Record<UserRole, { label: string; subtitle: string }> = {
  [UserRole.PATIENT]: { label: 'Patient', subtitle: 'Personal health, medicines, bookings & AI care' },
  [UserRole.DOCTOR]: { label: 'Doctor', subtitle: 'Consultations, prescriptions & schedule' },
  [UserRole.HOSPITAL_ADMIN]: { label: 'Hospital Admin', subtitle: 'Queues, departments & cost estimates' },
  [UserRole.PHARMACY_ADMIN]: { label: 'Pharmacy Admin', subtitle: 'Medicine catalog, orders & refills' },
  [UserRole.BLOOD_DONOR]: { label: 'Blood Donor', subtitle: 'Voluntary donor network & emergency help' },
  [UserRole.CAREGIVER]: { label: 'Caregiver', subtitle: 'Monitor elderly & family health' },
  [UserRole.SUPER_ADMIN]: { label: 'Super Admin', subtitle: 'Platform verification & oversight' },
};

export enum VerificationStatus {
  NONE = 'NONE',
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  [VerificationStatus.NONE]: 'Standard',
  [VerificationStatus.PENDING]: 'Pending Review',
  [VerificationStatus.VERIFIED]: 'Verified',
  [VerificationStatus.REJECTED]: 'Needs Attention',
};

export enum HealthMetricType {
  BLOOD_PRESSURE = 'BLOOD_PRESSURE',
  BLOOD_GLUCOSE = 'BLOOD_GLUCOSE',
  HEART_RATE = 'HEART_RATE',
  WEIGHT = 'WEIGHT',
  TEMPERATURE = 'TEMPERATURE',
  SPO2 = 'SPO2',
}

export const HEALTH_METRIC_META: Record<
  HealthMetricType,
  { label: string; unit: string; normalHint: string }
> = {
  [HealthMetricType.BLOOD_PRESSURE]: {
    label: 'Blood Pressure',
    unit: 'mmHg',
    normalHint: 'Typical adult range ~120/80 mmHg',
  },
  [HealthMetricType.BLOOD_GLUCOSE]: {
    label: 'Blood Glucose',
    unit: 'mg/dL',
    normalHint: 'Fasting reference ~70-99 mg/dL',
  },
  [HealthMetricType.HEART_RATE]: {
    label: 'Heart Rate',
    unit: 'bpm',
    normalHint: 'Resting reference ~60-100 bpm',
  },
  [HealthMetricType.WEIGHT]: {
    label: 'Weight',
    unit: 'kg',
    normalHint: 'Track with height for BMI',
  },
  [HealthMetricType.TEMPERATURE]: {
    label: 'Temperature',
    unit: '°C',
    normalHint: 'Typical ~36.5-37.3 °C',
  },
  [HealthMetricType.SPO2]: {
    label: 'Oxygen (SpO₂)',
    unit: '%',
    normalHint: 'Typical ~95-100%',
  },
};

export enum RecordCategory {
  PRESCRIPTION = 'PRESCRIPTION',
  LAB_REPORT = 'LAB_REPORT',
  XRAY_SCAN = 'XRAY_SCAN',
  DISCHARGE_SUMMARY = 'DISCHARGE_SUMMARY',
  VACCINATION = 'VACCINATION',
  ALLERGY = 'ALLERGY',
}

export const RECORD_CATEGORY_META: Record<RecordCategory, string> = {
  [RecordCategory.PRESCRIPTION]: 'Prescription',
  [RecordCategory.LAB_REPORT]: 'Lab Report',
  [RecordCategory.XRAY_SCAN]: 'X-Ray / Scan',
  [RecordCategory.DISCHARGE_SUMMARY]: 'Discharge Summary',
  [RecordCategory.VACCINATION]: 'Vaccination',
  [RecordCategory.ALLERGY]: 'Allergy Record',
};

export enum ConsultationMode {
  ONLINE_VIDEO = 'ONLINE_VIDEO',
  ONLINE_AUDIO = 'ONLINE_AUDIO',
  ONLINE_TEXT = 'ONLINE_TEXT',
  IN_PERSON = 'IN_PERSON',
}

export const CONSULTATION_MODE_META: Record<ConsultationMode, string> = {
  [ConsultationMode.ONLINE_VIDEO]: 'Video Call',
  [ConsultationMode.ONLINE_AUDIO]: 'Audio Call',
  [ConsultationMode.ONLINE_TEXT]: 'Text Consult',
  [ConsultationMode.IN_PERSON]: 'In-Person',
};

export type TimestampLike = { seconds: number; nanoseconds: number; toDate?: () => Date } | Date | null;

export interface UserProfile {
  id: string;
  userId: string;
  displayName: string;
  email: string;
  phone: string;
  role: string;
  verificationStatus: string;
  preferredLanguage: string;
  lowBandwidthMode: boolean;
  elderlyMode: boolean;
  consentAccepted: boolean;
  aiTrainingConsent: boolean;
  bloodGroup: string;
  allergies: string;
  emergencyNotes: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface MedicineItem {
  id: string;
  userId: string;
  name: string;
  dosage: string;
  frequency: string;
  scheduleTime: string;
  durationDays: number;
  remainingQuantity: number;
  lowStockThreshold: number;
  lastStatus: string;
  sharedWithCaregiver: boolean;
  notes: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface HealthReading {
  id: string;
  userId: string;
  metricType: string;
  valuePrimary: number;
  valueSecondary: number | null;
  unit: string;
  notes: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface MoodLog {
  id: string;
  userId: string;
  moodScore: number;
  moodLabel: string;
  sleepHours: number;
  stressLevel: number;
  journalEntry: string;
  breathingCompleted: boolean;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface MedicalRecord {
  id: string;
  userId: string;
  title: string;
  category: string;
  fileFormat: string;
  summary: string;
  recordDate: string;
  sharedDoctorNames: string;
  accessCount: number;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface EmergencyContact {
  id: string;
  userId: string;
  name: string;
  relation: string;
  phone: string;
  notifyOnSos: boolean;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface CycleLog {
  id: string;
  userId: string;
  startDate: string;
  cycleLengthDays: number;
  periodDays: number;
  symptoms: string;
  pregnancyWeek: number;
  privateNote: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface ChildProfile {
  id: string;
  userId: string;
  childName: string;
  dateOfBirth: string;
  countryCode: string;
  completedVaccinesCsv: string;
  certificateNotes: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface HealthcareExpense {
  id: string;
  userId: string;
  title: string;
  category: string;
  estimatedAmount: number;
  actualAmount: number;
  insuranceProvider: string;
  hospitalName: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface AiMessage {
  id: string;
  userId: string;
  sender: string;
  text: string;
  languageCode: string;
  flaggedUrgent: boolean;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface CaregiverLink {
  id: string;
  userId: string;
  caregiverName: string;
  caregiverEmail: string;
  relationship: string;
  elderlyName: string;
  canViewMedications: boolean;
  canReceiveSos: boolean;
  wellnessStatus: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface DoctorProfile {
  id: string;
  ownerId: string;
  name: string;
  specialty: string;
  location: string;
  qualification: string;
  experienceYears: number;
  consultationFee: number;
  languagesCsv: string;
  slotsCsv: string;
  verified: boolean;
  telemedicineReady: boolean;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorOwnerId: string;
  doctorName: string;
  specialty: string;
  consultationMode: string;
  slotLabel: string;
  feeAmount: number;
  status: string;
  prescriptionNotes: string;
  languageCode: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface HospitalProfile {
  id: string;
  ownerId: string;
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
  verified: boolean;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface QueueToken {
  id: string;
  patientId: string;
  patientName: string;
  hospitalId: string;
  hospitalOwnerId: string;
  hospitalName: string;
  department: string;
  tokenNumber: number;
  status: string;
  estimatedWaitMinutes: number;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface PharmacyProfile {
  id: string;
  ownerId: string;
  name: string;
  location: string;
  operatingHours: string;
  phone: string;
  catalogSummary: string;
  verified: boolean;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface PharmacyRequest {
  id: string;
  patientId: string;
  patientName: string;
  pharmacyId: string;
  pharmacyOwnerId: string;
  pharmacyName: string;
  medicineQuery: string;
  requestType: string;
  status: string;
  prescriptionNote: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface BloodDonor {
  id: string;
  userId: string;
  displayName: string;
  bloodGroup: string;
  city: string;
  available: boolean;
  donationCount: number;
  eligibleConfirmed: boolean;
  lastDonationNote: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface BloodRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  bloodGroup: string;
  city: string;
  urgency: string;
  hospitalName: string;
  status: string;
  consentedDonorId: string;
  consentedDonorContact: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface EmergencyRequest {
  id: string;
  userId: string;
  userName: string;
  bloodGroup: string;
  allergies: string;
  locationLabel: string;
  status: string;
  notifiedContactsCount: number;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: string;
  read: boolean;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export type AppScreenId =
  | 'HOME'
  | 'APPOINTMENTS'
  | 'HEALTH_HUB'
  | 'AI_ASSISTANT'
  | 'PROFILE'
  | 'MEDICINES'
  | 'HEALTH_TRACKER'
  | 'MENTAL_HEALTH'
  | 'EMERGENCY_SOS'
  | 'MEDICAL_RECORDS'
  | 'BLOOD_DONOR'
  | 'RURAL_CARE'
  | 'WOMENS_HEALTH'
  | 'ELDERLY_CARE'
  | 'HOSPITAL_QUEUE'
  | 'PHARMACY_FINDER'
  | 'CHILD_VACCINATION'
  | 'COST_ESTIMATOR'
  | 'REPORT_ANALYZER'
  | 'DOCTOR_PORTAL'
  | 'HOSPITAL_PORTAL'
  | 'PHARMACY_PORTAL'
  | 'ADMIN_PORTAL';
