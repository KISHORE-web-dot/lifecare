import { useState } from 'react';
import {
  CheckCircle2,
  HeartPulse,
  Loader2,
  Lock,
  Shield,
  Stethoscope,
} from 'lucide-react';
import { signInWithGooglePopup, formatReadableError } from '../firebase';
import { LifeCareCard, SafetyNoticeBanner } from './CommonComponents';
import { USER_ROLE_META, UserRole, type UserProfile } from '../types/models';
import { USER_ROLE_TA } from '../i18n/taMeta';
import { useI18n } from '../LanguageContext';
import { PWAInstallButton } from './AndroidAppInstallUI';

export function AuthScreen() {
  const { isTamil, tr, setAppLanguage } = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignIn = async () => {
    setErrorMessage(null);
    setIsLoading(true);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setErrorMessage(formatReadableError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1677E8]/12 via-[#F5F8FC] to-[#14B8A6]/10 dark:from-[#1677E8]/15 dark:via-[#0B1320] dark:to-[#14B8A6]/10 flex items-center justify-center p-5">
      <div className="w-full max-w-lg space-y-5 text-center">
        <div className="flex items-center justify-between gap-2">
          <PWAInstallButton compact />
          <div className="inline-flex rounded-xl bg-white dark:bg-[#131F33] border border-[#CBD5E1] dark:border-[#334155] p-1 gap-1">
            <button
              type="button"
              onClick={() => setAppLanguage('en')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                !isTamil ? 'bg-[#1677E8] text-white' : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setAppLanguage('ta')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                isTamil ? 'bg-[#1677E8] text-white' : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              தமிழ்
            </button>
          </div>
        </div>

        <div className="mx-auto h-18 w-18 rounded-3xl bg-[#1677E8] text-white flex items-center justify-center shadow-lg shadow-[#1677E8]/25">
          <HeartPulse className="h-10 w-10" />
        </div>

        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight">LifeCare</h1>
          <p className="text-base font-medium text-[#1677E8] dark:text-[#60A5FA]">
            {tr('All-in-One Smart Healthcare Platform', 'ஒருங்கிணைந்த ஸ்மார்ட் நலத் தளம்')}
          </p>
        </div>

        <img
          src="/images/img_hero_healthcare.jpg"
          alt={tr('LifeCare digital healthcare ecosystem banner', 'LifeCare டிஜிட்டல் நல சேவை')}
          className="w-full h-44 object-cover rounded-2xl border border-[#CBD5E1]/60 dark:border-[#334155] shadow-sm"
        />

        <LifeCareCard className="text-left">
          <h2 className="text-base font-bold">
            {tr('Unified Care, Private by Design', 'ஒருங்கிணைந்த பராமரிப்பு, முழு பாதுகாப்பு')}
          </h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center gap-3">
              <Stethoscope className="h-5 w-5 text-[#14B8A6] shrink-0" />
              <span>
                {tr(
                  '16 integrated health modules & tele-consultations',
                  '16 ஒருங்கிணைந்த நல சேவைகள் & தொலை மருத்துவ ஆலோசனைகள்'
                )}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-[#14B8A6] shrink-0" />
              <span>
                {tr(
                  'Role-based portals for patients, doctors, hospitals & pharmacies',
                  'நோயாளர்கள், மருத்துவர்கள், மருத்துவமனைகள் & மருந்தகங்களுக்கான தனி போர்ட்டல்கள்'
                )}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Lock className="h-5 w-5 text-[#14B8A6] shrink-0" />
              <span>
                {tr(
                  'Encrypted cloud sync with consent-gated sharing',
                  'சம்மதத்துடன் கூடிய பாதுகாப்பான கிளவுட் பகிர்வு'
                )}
              </span>
            </div>
          </div>
        </LifeCareCard>

        {errorMessage && <SafetyNoticeBanner text={errorMessage} isUrgent />}

        <button
          type="button"
          onClick={handleSignIn}
          disabled={isLoading}
          data-testid="google_sign_in_button"
          className="w-full h-14 rounded-2xl bg-[#1677E8] hover:bg-[#0E56B3] disabled:opacity-60 text-white font-semibold text-base shadow-md shadow-[#1677E8]/20 flex items-center justify-center gap-2 transition-colors"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>{tr('Signing in...', 'உள்நுழைகிறது...')}</span>
            </>
          ) : (
            <span>{tr('Sign in with Google', 'Google மூலம் உள்நுழையவும்')}</span>
          )}
        </button>

        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          {tr(
            'Protected by Google Identity & Firebase Security Rules',
            'Google அடையாளம் & Firebase பாதுகாப்பு விதிகளால் பாதுகாக்கப்பட்டது'
          )}
        </p>
      </div>
    </div>
  );
}

export function OnboardingScreen({
  defaultName,
  defaultEmail,
  existingProfile,
  onComplete,
}: {
  defaultName: string;
  defaultEmail: string;
  existingProfile: UserProfile | null;
  onComplete: (params: {
    displayName: string;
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
  }) => Promise<void>;
}) {
  const { lang, tr, setAppLanguage } = useI18n();
  const [name, setName] = useState(
    existingProfile?.displayName?.trim() ? existingProfile.displayName : defaultName
  );
  const [phone, setPhone] = useState(existingProfile?.phone ?? '');
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    (existingProfile?.role as UserRole) || UserRole.PATIENT
  );
  const [language, setLanguage] = useState(existingProfile?.preferredLanguage || lang || 'en');
  const [lowBandwidth, setLowBandwidth] = useState(existingProfile?.lowBandwidthMode ?? false);
  const [elderlyMode, setElderlyMode] = useState(existingProfile?.elderlyMode ?? false);
  const [bloodGroup, setBloodGroup] = useState(existingProfile?.bloodGroup || 'O+');
  const [allergies, setAllergies] = useState(existingProfile?.allergies ?? '');
  const [emergencyNotes, setEmergencyNotes] = useState(existingProfile?.emergencyNotes ?? '');
  const [consentAccepted, setConsentAccepted] = useState(existingProfile?.consentAccepted ?? false);
  const [aiTrainingConsent, setAiTrainingConsent] = useState(
    existingProfile?.aiTrainingConsent ?? false
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isTamil = language === 'ta';

  const selectableRoles: UserRole[] = [
    UserRole.PATIENT,
    UserRole.DOCTOR,
    UserRole.HOSPITAL_ADMIN,
    UserRole.PHARMACY_ADMIN,
    UserRole.BLOOD_DONOR,
    UserRole.CAREGIVER,
  ];
  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  const handleLanguagePick = (next: 'en' | 'ta') => {
    setLanguage(next);
    setAppLanguage(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setValidationError(tr('Please enter your full name.', 'உங்கள் முழுப் பெயரை உள்ளிடவும்.'));
      return;
    }
    if (!consentAccepted) {
      setValidationError(
        tr(
          'Please accept health data consent to proceed.',
          'தொடர சுகாதார தரவு சம்மதத்தை ஏற்கவும்.'
        )
      );
      return;
    }
    setValidationError(null);
    setSaving(true);
    try {
      await onComplete({
        displayName: name.trim(),
        phone: phone.trim(),
        role: selectedRole,
        preferredLanguage: language,
        lowBandwidthMode: lowBandwidth,
        elderlyMode,
        consentAccepted,
        aiTrainingConsent,
        bloodGroup,
        allergies: allergies.trim(),
        emergencyNotes: emergencyNotes.trim(),
        isNewProfile: !existingProfile,
      });
    } catch (err) {
      setValidationError(formatReadableError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] dark:bg-[#0B1320] py-8 px-4">
      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold">
            {tr('Welcome to LifeCare', 'LifeCare-க்கு நல்வரவு')}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            {tr(
              'Complete your profile and privacy preferences. Only essential details are collected for your chosen services.',
              'உங்கள் சுயவிவரம் மற்றும் தனியுரிமை விருப்பங்களைப் பூர்த்தி செய்யவும். தேவையான விவரங்கள் மட்டுமே சேகரிக்கப்படுகின்றன.'
            )}
          </p>
        </div>

        <LifeCareCard>
          <h2 className="text-base font-bold">{tr('1. Your Identity', '1. உங்கள் அடையாளம்')}</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1">
                {tr('Full Name', 'முழுப் பெயர்')}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                data-testid="onboarding_name_input"
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3.5 py-2.5 text-sm"
                placeholder={tr('Enter your full name', 'உங்கள் முழுப் பெயரை உள்ளிடவும்')}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                {tr('Phone Number (optional)', 'தொலைபேசி எண் (விருப்பத்தேர்வு)')}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3.5 py-2.5 text-sm"
                placeholder="+91 ..."
              />
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {tr('Signed in email:', 'உள்நுழைந்த மின்னஞ்சல்:')}{' '}
              <span className="font-medium">{defaultEmail}</span>
            </p>
          </div>
        </LifeCareCard>

        <LifeCareCard>
          <h2 className="text-base font-bold">
            {tr('2. Select Primary Role', '2. முதன்மைப் பொறுப்பைத் தேர்ந்தெடுக்கவும்')}
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {tr(
              'Doctor, Hospital & Pharmacy roles enter verification review before appearing as verified.',
              'மருத்துவர், மருத்துவமனை & மருந்தகப் பொறுப்புகள் சரிபார்ப்புக்குப் பிறகே அங்கீகரிக்கப்படும்.'
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            {selectableRoles.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  selectedRole === role
                    ? 'bg-[#1677E8] text-white border-[#1677E8]'
                    : 'bg-[#F5F8FC] dark:bg-[#0B1320] border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                {isTamil ? USER_ROLE_TA[role].label : USER_ROLE_META[role].label}
              </button>
            ))}
          </div>
          <p className="text-xs font-medium text-[#1677E8] dark:text-[#60A5FA]">
            {isTamil ? USER_ROLE_TA[selectedRole].subtitle : USER_ROLE_META[selectedRole].subtitle}
          </p>
        </LifeCareCard>

        <LifeCareCard>
          <h2 className="text-base font-bold">
            {tr(
              '3. Emergency Medical Profile & Accessibility',
              '3. அவசர மருத்துவ விவரம் & அணுகல் வசதிகள்'
            )}
          </h2>
          <div className="space-y-3">
            <div>
              <span className="block text-xs font-semibold mb-1.5">
                {tr('Blood Group', 'ரத்த வகை')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {bloodGroups.map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setBloodGroup(bg)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      bloodGroup === bg
                        ? 'bg-[#DC3545] text-white border-[#DC3545]'
                        : 'bg-[#F5F8FC] dark:bg-[#0B1320] border-[#CBD5E1] dark:border-[#334155]'
                    }`}
                  >
                    {bg}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                {tr(
                  'Known Allergies (e.g., Penicillin, Peanuts)',
                  'அறியப்பட்ட ஒவ்வாமைகள் (எ.கா., பெனிசிலின், வேர்க்கடலை)'
                )}
              </label>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                {tr('Important Medical Conditions / Notes', 'முக்கிய மருத்துவ நிலைகள் / குறிப்புகள்')}
              </label>
              <input
                type="text"
                value={emergencyNotes}
                onChange={(e) => setEmergencyNotes(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div>
                <div className="text-sm font-semibold">{tr('Preferred Language', 'விருப்ப மொழி')}</div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {tr('English & Tamil supported', 'English & தமிழ் ஆதரவு உண்டு')}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleLanguagePick('en')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    language === 'en'
                      ? 'bg-[#1677E8] text-white border-[#1677E8]'
                      : 'border-[#CBD5E1] dark:border-[#334155]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguagePick('ta')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    language === 'ta'
                      ? 'bg-[#1677E8] text-white border-[#1677E8]'
                      : 'border-[#CBD5E1] dark:border-[#334155]'
                  }`}
                >
                  தமிழ்
                </button>
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-semibold">
                  {tr('Elderly Easy-Read Mode', 'முதியோர் எளிய வாசிப்பு முறை')}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {tr(
                    'Larger typography & high-contrast buttons',
                    'பெரிய எழுத்துகள் & தெளிவான பொத்தான்கள்'
                  )}
                </div>
              </div>
              <input
                type="checkbox"
                checked={elderlyMode}
                onChange={(e) => setElderlyMode(e.target.checked)}
                className="h-5 w-5 accent-[#1677E8]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-semibold">
                  {tr('Rural Low-Bandwidth Mode', 'குறைந்த இணைய வேக பயன்முறை')}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {tr(
                    'Compact text-first sync for slower connections',
                    'மெதுவான இணையத்திற்கு வேகமான உரை முறை'
                  )}
                </div>
              </div>
              <input
                type="checkbox"
                checked={lowBandwidth}
                onChange={(e) => setLowBandwidth(e.target.checked)}
                className="h-5 w-5 accent-[#1677E8]"
              />
            </label>
          </div>
        </LifeCareCard>

        <LifeCareCard>
          <h2 className="text-base font-bold">
            {tr('4. Health Data Consent', '4. சுகாதார தரவு சம்மதம்')}
          </h2>
          <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              data-testid="consent_checkbox"
              className="mt-1 h-4 w-4 accent-[#1677E8] shrink-0"
            />
            <span>
              {tr(
                'I consent to LifeCare storing my health records securely for my care tools and sharing only when I authorize it.',
                'எனது நலப் பராமரிப்புக்காக மருத்துவப் பதிவுகளை LifeCare பாதுகாப்பாகச் சேமிக்கவும், நான் அனுமதிக்கும்போது மட்டுமே பகிரவும் சம்மதிக்கிறேன்.'
              )}
            </span>
          </label>
          <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm">
            <input
              type="checkbox"
              checked={aiTrainingConsent}
              onChange={(e) => setAiTrainingConsent(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#1677E8] shrink-0"
            />
            <span>
              {tr(
                'Optional: Allow saving my AI assistant conversation history for continuity (never used for model training without explicit permission).',
                'விருப்பம்: தொடர்ச்சிக்காக எனது AI உரையாடல் வரலாற்றைச் சேமிக்க அனுமதிக்கிறேன் (அனுமதியின்றி பயிற்சிக்கு பயன்படுத்தப்படாது).'
              )}
            </span>
          </label>
        </LifeCareCard>

        {validationError && <SafetyNoticeBanner text={validationError} isUrgent />}

        <button
          type="submit"
          disabled={saving}
          data-testid="onboarding_continue_button"
          className="w-full h-13 rounded-2xl bg-[#1677E8] hover:bg-[#0E56B3] disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          {saving ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <CheckCircle2 className="h-5 w-5" />
          )}
          <span>{tr('Save & Enter LifeCare', 'சேமித்து LifeCare-க்குள் செல்லவும்')}</span>
        </button>
      </form>
    </div>
  );
}
