import {
  ConsultationMode,
  HealthMetricType,
  RecordCategory,
  UserRole,
  VerificationStatus,
  type AppScreenId,
} from '../types/models';

export const DISCLAIMERS_TA = {
  EMERGENCY_SOS:
    'LifeCare SOS உங்கள் அங்கீகரிக்கப்பட்ட தொடர்புகளுக்கு எச்சரிக்கை அனுப்பி அருகிலுள்ள மருத்துவமனைகளைக் காட்டுகிறது. இது உள்ளூர் அவசர சேவைகளுக்கு (112 / 911 / 108) மாற்றல்ல.',
  AI_SAFETY:
    'AI நல உதவியாளர் பொதுவான கல்வி வழிகாட்டுதலை மட்டுமே வழங்குகிறது. இது நோய்களைக் கண்டறியவோ, மருந்துகள் பரிந்துரைக்கவோ அல்லது உரிமம் பெற்ற மருத்துவருக்கு மாற்றாகவோ செயல்படாது.',
  COST_ESTIMATE:
    'அனைத்து மருத்துவச் செலவு மதிப்பீடுகளும் ஒப்பீட்டிற்கான தோராய அளவுகளே; இறுதி மருத்துவமனை கட்டண உத்தரவாதம் அல்ல.',
  VITALS:
    'உடல்நல அளவீடுகள் தனிப்பட்ட கண்காணிப்பு மற்றும் மருத்துவருடன் பகிர்வதற்காகப் பதிவு செய்யப்படுகின்றன. LifeCare தானாக நோய்களைக் கண்டறியாது.',
};

export const MODULE_TILE_TA: Partial<Record<AppScreenId, { title: string; subtitle: string }>> = {
  MEDICINES: { title: 'மருந்துகள்', subtitle: 'நினைவூட்டல் & இருப்பு' },
  APPOINTMENTS: { title: 'மருத்துவர்கள்', subtitle: 'முன்பதிவு & ஆலோசனை' },
  HEALTH_TRACKER: { title: 'உடல் அளவுகள்', subtitle: 'BP, சர்க்கரை & PDF' },
  MENTAL_HEALTH: { title: 'மன நலம்', subtitle: 'மனநிலை & மூச்சுப் பயிற்சி' },
  EMERGENCY_SOS: { title: 'SOS உதவி', subtitle: 'அவசர உதவி & ID' },
  AI_ASSISTANT: { title: 'AI நலம்', subtitle: 'அறிகுறி & அறிக்கை' },
  MEDICAL_RECORDS: { title: 'பதிவுகள்', subtitle: 'பாதுகாப்பு & பகிர்வு' },
  BLOOD_DONOR: { title: 'ரத்த வங்கி', subtitle: 'தானம் & தேவைகள்' },
  RURAL_CARE: { title: 'கிராமப்புற நலம்', subtitle: 'தமிழ்/EN தொலை மருத்துவம்' },
  WOMENS_HEALTH: { title: 'பெண்கள் நலம்', subtitle: 'சுழற்சி & மகப்பேறு' },
  ELDERLY_CARE: { title: 'முதியோர் நலம்', subtitle: 'பெரிய எழுத்து & எச்சரிக்கை' },
  HOSPITAL_QUEUE: { title: 'வரிசைகள்', subtitle: 'மருத்துவமனை டோக்கன்' },
  PHARMACY_FINDER: { title: 'மருந்தகம்', subtitle: 'மருந்து & இருப்பு' },
  CHILD_VACCINATION: { title: 'குழந்தை தடுப்பூசி', subtitle: 'தடுப்பூசி அட்டவணை' },
  COST_ESTIMATOR: { title: 'செலவு வழிகாட்டி', subtitle: 'தோராய ஒப்பீடு' },
  REPORT_ANALYZER: { title: 'அறிக்கை ஆய்வு', subtitle: 'AI ஆய்வக & Rx சோதனை' },
};

export const USER_ROLE_TA: Record<UserRole, { label: string; subtitle: string }> = {
  [UserRole.PATIENT]: {
    label: 'நோயாளர்',
    subtitle: 'தனிப்பட்ட நலம், மருந்துகள், முன்பதிவு & AI பராமரிப்பு',
  },
  [UserRole.DOCTOR]: {
    label: 'மருத்துவர்',
    subtitle: 'ஆலோசனைகள், மருந்துச்சீட்டு & நேர அட்டவணை',
  },
  [UserRole.HOSPITAL_ADMIN]: {
    label: 'மருத்துவமனை நிர்வாகி',
    subtitle: 'வரிசைகள், துறைகள் & செலவு மதிப்பீடுகள்',
  },
  [UserRole.PHARMACY_ADMIN]: {
    label: 'மருந்தக நிர்வாகி',
    subtitle: 'மருந்து பட்டியல், ஆர்டர்கள் & நிரப்பல்கள்',
  },
  [UserRole.BLOOD_DONOR]: {
    label: 'ரத்த தானம் செய்பவர்',
    subtitle: 'தன்னார்வ தான நெட்வொர்க் & அவசர உதவி',
  },
  [UserRole.CAREGIVER]: {
    label: 'பராமரிப்பாளர்',
    subtitle: 'முதியோர் & குடும்ப நலனைக் கண்காணிக்க',
  },
  [UserRole.SUPER_ADMIN]: {
    label: 'சூப்பர் நிர்வாகி',
    subtitle: 'தள சரிபார்ப்பு & மேற்பார்வை',
  },
};

export const VERIFICATION_LABEL_TA: Record<VerificationStatus, string> = {
  [VerificationStatus.NONE]: 'சாதாரணம்',
  [VerificationStatus.PENDING]: 'சரிபார்ப்பு நிலுவையில்',
  [VerificationStatus.VERIFIED]: 'சரிபார்க்கப்பட்டது',
  [VerificationStatus.REJECTED]: 'கவனம் தேவை',
};

export const HEALTH_METRIC_TA: Record<HealthMetricType, { label: string; normalHint: string }> = {
  [HealthMetricType.BLOOD_PRESSURE]: {
    label: 'ரத்த அழுத்தம்',
    normalHint: 'வழக்கமான பெரியவர் அளவு ~120/80 mmHg',
  },
  [HealthMetricType.BLOOD_GLUCOSE]: {
    label: 'ரத்த சர்க்கரை',
    normalHint: 'உணவுக்கு முன் அளவு ~70-99 mg/dL',
  },
  [HealthMetricType.HEART_RATE]: {
    label: 'இதயத் துடிப்பு',
    normalHint: 'ஓய்வு நிலை அளவு ~60-100 bpm',
  },
  [HealthMetricType.WEIGHT]: {
    label: 'எடை',
    normalHint: 'BMI க்காக உயரத்துடன் கண்காணிக்கவும்',
  },
  [HealthMetricType.TEMPERATURE]: {
    label: 'உடல் வெப்பம்',
    normalHint: 'சாதாரண அளவு ~36.5-37.3 °C',
  },
  [HealthMetricType.SPO2]: {
    label: 'ஆக்சிஜன் (SpO₂)',
    normalHint: 'சாதாரண அளவு ~95-100%',
  },
};

export const RECORD_CATEGORY_TA: Record<RecordCategory, string> = {
  [RecordCategory.PRESCRIPTION]: 'மருந்துச்சீட்டு',
  [RecordCategory.LAB_REPORT]: 'ஆய்வக அறிக்கை',
  [RecordCategory.XRAY_SCAN]: 'எக்ஸ்-ரே / ஸ்கேன்',
  [RecordCategory.DISCHARGE_SUMMARY]: 'மருத்துவமனை வெளியேற்ற அறிக்கை',
  [RecordCategory.VACCINATION]: 'தடுப்பூசி',
  [RecordCategory.ALLERGY]: 'ஒவ்வாமை பதிவு',
};

export const CONSULTATION_MODE_TA: Record<ConsultationMode, string> = {
  [ConsultationMode.ONLINE_VIDEO]: 'வீடியோ ஆலோசனை',
  [ConsultationMode.ONLINE_AUDIO]: 'ஆடியோ (குறைந்த டேட்டா)',
  [ConsultationMode.ONLINE_TEXT]: 'குறுஞ்செய்தி ஆலோசனை',
  [ConsultationMode.IN_PERSON]: 'நேரடி மருத்துவமனை வருகை',
};

export const STATUS_TA: Record<string, string> = {
  PENDING: 'நிலுவையில்',
  TAKEN: 'எடுக்கப்பட்டது',
  SKIPPED: 'தவிர்க்கப்பட்டது',
  MISSED: 'தவறவிட்டது',
  CONFIRMED: 'உறுதி செய்யப்பட்டது',
  COMPLETED: 'முடிந்தது',
  CANCELLED: 'ரத்து செய்யப்பட்டது',
  RESCHEDULED: 'மாற்றி அமைக்கப்பட்டது',
  ACTIVE: 'செயலில்',
  RESOLVED: 'தீர்க்கப்பட்டது',
  OPEN: 'திறந்த நிலை',
  FULFILLED: 'நிறைவேற்றப்பட்டது',
  DONOR_CONSENTED: 'தானம் செய்பவர் சம்மதித்தார்',
  URGENT: 'அவசரம்',
  EMERGENCY: 'மிக அவசரம்',
  ROUTINE: 'வழக்கமானது',
  GOOD: 'நலமாக உள்ளேன்',
  NEEDS_ATTENTION: 'கவனம் தேவை',
  IN_CONSULTATION: 'ஆலோசனையில்',
  WAITING: 'காத்திருப்பில்',
  AVAILABLE_VERIFIED: 'கையிருப்பில் உள்ளது',
  OUT_OF_STOCK: 'கையிருப்பு இல்லை',
  REQUESTED: 'கோரப்பட்டது',
};

export function translateStatus(status: string, isTamil: boolean): string {
  if (!isTamil) return status;
  return STATUS_TA[status] || status;
}
