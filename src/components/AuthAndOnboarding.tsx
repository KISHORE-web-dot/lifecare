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

export function AuthScreen() {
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
        <div className="mx-auto h-18 w-18 rounded-3xl bg-[#1677E8] text-white flex items-center justify-center shadow-lg shadow-[#1677E8]/25">
          <HeartPulse className="h-10 w-10" />
        </div>

        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight">LifeCare</h1>
          <p className="text-base font-medium text-[#1677E8] dark:text-[#60A5FA]">
            All-in-One Smart Healthcare Platform
          </p>
        </div>

        <img
          src="/images/img_hero_healthcare.jpg"
          alt="LifeCare digital healthcare ecosystem banner"
          className="w-full h-44 object-cover rounded-2xl border border-[#CBD5E1]/60 dark:border-[#334155] shadow-sm"
        />

        <LifeCareCard className="text-left">
          <h2 className="text-base font-bold">Unified Care, Private by Design</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center gap-3">
              <Stethoscope className="h-5 w-5 text-[#14B8A6] shrink-0" />
              <span>15 integrated health modules &amp; tele-consultations</span>
            </div>
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-[#14B8A6] shrink-0" />
              <span>Role-based portals for patients, doctors, hospitals &amp; pharmacies</span>
            </div>
            <div className="flex items-center gap-3">
              <Lock className="h-5 w-5 text-[#14B8A6] shrink-0" />
              <span>Encrypted cloud sync with consent-gated sharing</span>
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
              <span>Signing in...</span>
            </>
          ) : (
            <span>Sign in with Google</span>
          )}
        </button>

        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          Protected by Google Identity &amp; Firebase Security Rules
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
  const [name, setName] = useState(
    existingProfile?.displayName?.trim() ? existingProfile.displayName : defaultName
  );
  const [phone, setPhone] = useState(existingProfile?.phone ?? '');
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    (existingProfile?.role as UserRole) || UserRole.PATIENT
  );
  const [language, setLanguage] = useState(existingProfile?.preferredLanguage || 'en');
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

  const selectableRoles: UserRole[] = [
    UserRole.PATIENT,
    UserRole.DOCTOR,
    UserRole.HOSPITAL_ADMIN,
    UserRole.PHARMACY_ADMIN,
    UserRole.BLOOD_DONOR,
    UserRole.CAREGIVER,
  ];
  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setValidationError('Please enter your full name.');
      return;
    }
    if (!consentAccepted) {
      setValidationError('Please accept health data consent to proceed.');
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
          <h1 className="text-2xl sm:text-3xl font-bold">Welcome to LifeCare</h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            Complete your profile and privacy preferences. Only essential details are collected for
            your chosen services.
          </p>
        </div>

        <LifeCareCard>
          <h2 className="text-base font-bold">1. Your Identity</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                data-testid="onboarding_name_input"
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3.5 py-2.5 text-sm"
                placeholder="Enter your full name"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone Number (optional)</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3.5 py-2.5 text-sm"
                placeholder="+91 ..."
              />
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Signed in email: <span className="font-medium">{defaultEmail}</span>
            </p>
          </div>
        </LifeCareCard>

        <LifeCareCard>
          <h2 className="text-base font-bold">2. Select Primary Role</h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Doctor, Hospital &amp; Pharmacy roles enter verification review before appearing as
            verified.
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
                {USER_ROLE_META[role].label}
              </button>
            ))}
          </div>
          <p className="text-xs font-medium text-[#1677E8] dark:text-[#60A5FA]">
            {USER_ROLE_META[selectedRole].subtitle}
          </p>
        </LifeCareCard>

        <LifeCareCard>
          <h2 className="text-base font-bold">3. Emergency Medical Profile &amp; Accessibility</h2>
          <div className="space-y-3">
            <div>
              <span className="block text-xs font-semibold mb-1.5">Blood Group</span>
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
                Known Allergies (e.g., Penicillin, Peanuts)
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
                Important Medical Conditions / Notes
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
                <div className="text-sm font-semibold">Preferred Language</div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  English &amp; Tamil supported
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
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
                  onClick={() => setLanguage('ta')}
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
                <div className="text-sm font-semibold">Elderly Easy-Read Mode</div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Larger typography &amp; high-contrast buttons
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
                <div className="text-sm font-semibold">Rural Low-Bandwidth Mode</div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Compact text-first sync for slower connections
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
          <h2 className="text-base font-bold">4. Health Data Consent</h2>
          <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              data-testid="consent_checkbox"
              className="mt-1 h-4 w-4 accent-[#1677E8] shrink-0"
            />
            <span>
              I consent to LifeCare storing my health records securely for my care tools and sharing
              only when I authorize it.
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
              Optional: Allow saving my AI assistant conversation history for continuity (never used
              for model training without explicit permission).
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
          <span>Save &amp; Enter LifeCare</span>
        </button>
      </form>
    </div>
  );
}
