import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Calendar,
  HeartPulse,
  Home,
  LayoutGrid,
  Loader2,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { auth, formatReadableError, signOutLifeCare } from './firebase';
import {
  addCaregiverLink,
  addChildProfile,
  addCycleLog,
  addEmergencyContact,
  addExpense,
  addHealthReading,
  addMedicalRecord,
  addMedicine,
  createNotification,
  deleteEmergencyContact,
  deleteMedicalRecord,
  deleteMedicine,
  type LiveDataState,
  markNotificationRead,
  resolveSosRequest,
  saveAiMessage,
  saveOnboardingProfile,
  subscribeAiMessages,
  subscribeCaregiverLinks,
  subscribeChildren,
  subscribeCycleLogs,
  subscribeEmergencyContacts,
  subscribeExpenses,
  subscribeHealthReadings,
  subscribeMedicalRecords,
  subscribeMedicines,
  subscribeMoodLogs,
  subscribeMySosRequests,
  subscribeNotifications,
  subscribeUserProfile,
  triggerSosRequest,
  updateAccessibilityAndConsent,
  updateCaregiverWellness,
  updateChildVaccines,
  updateMedicineDoseStatus,
  updateRecordSharing,
  addMoodLog,
} from './services/patientCareService';
import {
  adminUpdateUserVerification,
  adminVerifyDoctor,
  adminVerifyHospital,
  adminVerifyPharmacy,
  bookAppointment,
  cancelQueueToken,
  consentToBloodRequest,
  createBloodRequest,
  createPharmacyRequest,
  doctorUpdateAppointment,
  generateQueueToken,
  hospitalUpdateToken,
  patientUpdateAppointment,
  registerOrUpdateDoctorProfile,
  registerOrUpdateHospital,
  registerOrUpdatePharmacy,
  saveBloodDonorProfile,
  seedDebugDemoEcosystem,
  subscribeAllSosForAdmin,
  subscribeAllUsersForAdmin,
  subscribeBloodDonors,
  subscribeBloodRequests,
  subscribeDoctorAppointments,
  subscribeDoctors,
  subscribeHospitalQueueTokens,
  subscribeHospitals,
  subscribePatientAppointments,
  subscribePatientPharmacyRequests,
  subscribePatientQueueTokens,
  subscribePharmacies,
  subscribePharmacyOwnerRequests,
  updateBloodRequestStatus,
  updatePharmacyRequestStatus,
} from './services/ecosystemService';
import {
  type AiMessage,
  type AppScreenId,
  type Appointment,
  type BloodDonor,
  type BloodRequest,
  type CaregiverLink,
  type ChildProfile,
  type CycleLog,
  type DoctorProfile,
  type EmergencyContact,
  type EmergencyRequest,
  type HealthcareExpense,
  type HealthReading,
  type HospitalProfile,
  type MedicalRecord,
  type MedicineItem,
  type MoodLog,
  type NotificationItem,
  type PharmacyProfile,
  type PharmacyRequest,
  type QueueToken,
  type UserProfile,
  UserRole,
} from './types/models';
import { ErrorBoundary, SafetyNoticeBanner } from './components/CommonComponents';
import { AuthScreen, OnboardingScreen } from './components/AuthAndOnboarding';
import { HealthHubScreen, HomeScreen, ProfileScreen } from './components/HomeAndHubScreens';
import {
  AdminPortalScreen,
  DoctorPortalScreen,
  HospitalPortalScreen,
  PharmacyPortalScreen,
} from './components/RolePortals';
import {
  AppointmentsModuleScreen,
  HealthTrackerModuleScreen,
  MedicineModuleScreen,
  MentalHealthModuleScreen,
} from './components/modules/CoreCareModules';
import {
  AiAssistantModuleScreen,
  EmergencySosModuleScreen,
} from './components/modules/EmergencyAndAiModules';
import {
  BloodDonorModuleScreen,
  ElderlyCareModuleScreen,
  MedicalRecordsModuleScreen,
  WomensHealthModuleScreen,
} from './components/modules/RecordsAndBloodModules';
import {
  ChildVaccineModuleScreen,
  CostEstimatorModuleScreen,
  HospitalQueueModuleScreen,
  PharmacyFinderModuleScreen,
} from './components/modules/HospitalChildCostModules';
import { ReportAnalyzerModuleScreen } from './components/modules/ReportAnalyzerModule';
import { LanguageProvider, useI18n } from './LanguageContext';
import { USER_ROLE_TA } from './i18n/taMeta';
import { OfflineIndicator, PWAInstallButton } from './components/AndroidAppInstallUI';

const BOOTSTRAP_ADMIN_EMAILS = ['720824103081@hit.edu.in', 'kishoresaravanamuthu2006@gmail.com'];

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileState, setProfileState] = useState<LiveDataState<UserProfile | null>>({
    status: 'loading',
    data: null,
  });
  const [editingProfile, setEditingProfile] = useState(false);

  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(() => {
    try {
      return localStorage.getItem('lifecare_dark_theme') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkTheme);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDarkTheme ? '#0B1320' : '#1677E8');
    }
    try {
      localStorage.setItem('lifecare_dark_theme', isDarkTheme ? '1' : '0');
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [isDarkTheme]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authUser) return;
    const unsub = subscribeUserProfile(authUser.uid, setProfileState);
    return unsub;
  }, [authUser]);

  const [localLang, setLocalLang] = useState<'en' | 'ta'>(() => {
    try {
      return localStorage.getItem('lifecare_lang') === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });
  const [optimisticLang, setOptimisticLang] = useState<'en' | 'ta' | null>(null);

  const effectiveProfileState: LiveDataState<UserProfile | null> = authUser
    ? profileState
    : { status: 'success', data: null };

  const activeLang = authUser
    ? optimisticLang ??
      (effectiveProfileState.data?.preferredLanguage === 'ta'
        ? 'ta'
        : effectiveProfileState.data?.preferredLanguage === 'en'
          ? 'en'
          : localLang)
    : localLang;

  const handleGlobalLanguageChange = (next: 'en' | 'ta') => {
    setLocalLang(next);
    setOptimisticLang(next);
    try {
      localStorage.setItem('lifecare_lang', next);
    } catch {
      // Ignore storage errors
    }
    if (authUser && effectiveProfileState.data) {
      void updateAccessibilityAndConsent({ preferredLanguage: next }).catch(() => {
        // Handled cleanly if network fails
      });
    }
  };

  return (
    <LanguageProvider lang={activeLang} onChangeLanguage={handleGlobalLanguageChange}>
      <ErrorBoundary>
        <OfflineIndicator />
        {authLoading || (authUser && effectiveProfileState.status === 'loading') ? (
          <div className="min-h-screen bg-[#F5F8FC] dark:bg-[#0B1320] flex flex-col items-center justify-center gap-3 p-6">
            <Loader2 className="h-8 w-8 animate-spin text-[#1677E8]" />
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              {activeLang === 'ta'
                ? 'LifeCare தளம் ஏற்றப்படுகிறது...'
                : 'Loading LifeCare workspace...'}
            </p>
          </div>
        ) : !authUser ? (
          <AuthScreen />
        ) : effectiveProfileState.status === 'error' ? (
          <div className="min-h-screen bg-[#F5F8FC] dark:bg-[#0B1320] flex items-center justify-center p-6">
            <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#131F33] border border-[#DC3545]/30 p-6 space-y-4 shadow-md">
              <SafetyNoticeBanner
                text={formatReadableError(
                  new Error(
                    effectiveProfileState.error ||
                      (activeLang === 'ta'
                        ? 'உங்கள் LifeCare சுயவிவரத்தை ஏற்ற முடியவில்லை.'
                        : 'Unable to load your LifeCare profile.')
                  )
                )}
                isUrgent
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="flex-1 rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white font-semibold py-2.5 px-4 text-sm"
                >
                  {activeLang === 'ta' ? 'மீண்டும் முயற்சி' : 'Retry'}
                </button>
                <button
                  type="button"
                  onClick={() => void signOutLifeCare()}
                  className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] font-semibold py-2.5 px-4 text-sm"
                >
                  {activeLang === 'ta' ? 'வெளியேறு' : 'Sign Out'}
                </button>
              </div>
            </div>
          </div>
        ) : !effectiveProfileState.data ||
          !effectiveProfileState.data.consentAccepted ||
          editingProfile ? (
          <OnboardingScreen
            defaultName={authUser.displayName || ''}
            defaultEmail={authUser.email || ''}
            existingProfile={effectiveProfileState.data}
            onComplete={async (params) => {
              const nextLang = params.preferredLanguage === 'ta' ? 'ta' : 'en';
              setLocalLang(nextLang);
              setOptimisticLang(nextLang);
              try {
                localStorage.setItem('lifecare_lang', nextLang);
              } catch {
                // Ignore storage errors
              }
              await saveOnboardingProfile({
                displayName: params.displayName,
                email: authUser.email || '',
                phone: params.phone,
                role: params.role,
                preferredLanguage: params.preferredLanguage,
                lowBandwidthMode: params.lowBandwidthMode,
                elderlyMode: params.elderlyMode,
                consentAccepted: params.consentAccepted,
                aiTrainingConsent: params.aiTrainingConsent,
                bloodGroup: params.bloodGroup,
                allergies: params.allergies,
                emergencyNotes: params.emergencyNotes,
                isNewProfile: params.isNewProfile,
              });
              setEditingProfile(false);
            }}
          />
        ) : (
          <LifeCareMainShell
            user={authUser}
            profile={effectiveProfileState.data}
            isDarkTheme={isDarkTheme}
            onToggleDarkTheme={setIsDarkTheme}
            onRequestEditProfile={() => setEditingProfile(true)}
            onOptimisticLanguageChange={handleGlobalLanguageChange}
          />
        )}
      </ErrorBoundary>
    </LanguageProvider>
  );
}

function LifeCareMainShell({
  user,
  profile,
  isDarkTheme,
  onToggleDarkTheme,
  onRequestEditProfile,
  onOptimisticLanguageChange,
}: {
  user: User;
  profile: UserProfile;
  isDarkTheme: boolean;
  onToggleDarkTheme: (val: boolean) => void;
  onRequestEditProfile: () => void;
  onOptimisticLanguageChange: (lang: 'en' | 'ta') => void;
}) {
  const { isTamil, tr } = useI18n();
  const [activeScreen, setActiveScreen] = useState<AppScreenId>(() => {
    if (typeof window === 'undefined') return 'HOME';
    const param = new URLSearchParams(window.location.search).get('screen');
    const validScreens: AppScreenId[] = [
      'HOME',
      'APPOINTMENTS',
      'HEALTH_HUB',
      'AI_ASSISTANT',
      'PROFILE',
      'EMERGENCY_SOS',
      'REPORT_ANALYZER',
      'MEDICINES',
      'HEALTH_TRACKER',
      'MENTAL_HEALTH',
      'MEDICAL_RECORDS',
      'BLOOD_DONOR',
      'WOMENS_HEALTH',
      'ELDERLY_CARE',
      'HOSPITAL_QUEUE',
      'PHARMACY_FINDER',
      'CHILD_VACCINATION',
      'RURAL_CARE',
      'COST_ESTIMATOR',
    ];
    if (param && validScreens.includes(param as AppScreenId)) {
      return param as AppScreenId;
    }
    return 'HOME';
  });
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);

  const isAdminUser = Boolean(
    user.emailVerified &&
      user.email &&
      BOOTSTRAP_ADMIN_EMAILS.includes(user.email.toLowerCase())
  );

  // Patient care subscriptions
  const [medicinesState, setMedicinesState] = useState<LiveDataState<MedicineItem[]>>({
    status: 'loading',
    data: [],
  });
  const [readingsState, setReadingsState] = useState<LiveDataState<HealthReading[]>>({
    status: 'loading',
    data: [],
  });
  const [moodLogsState, setMoodLogsState] = useState<LiveDataState<MoodLog[]>>({
    status: 'loading',
    data: [],
  });
  const [recordsState, setRecordsState] = useState<LiveDataState<MedicalRecord[]>>({
    status: 'loading',
    data: [],
  });
  const [contactsState, setContactsState] = useState<LiveDataState<EmergencyContact[]>>({
    status: 'loading',
    data: [],
  });
  const [sosState, setSosState] = useState<LiveDataState<EmergencyRequest[]>>({
    status: 'loading',
    data: [],
  });
  const [cycleLogsState, setCycleLogsState] = useState<LiveDataState<CycleLog[]>>({
    status: 'loading',
    data: [],
  });
  const [childrenState, setChildrenState] = useState<LiveDataState<ChildProfile[]>>({
    status: 'loading',
    data: [],
  });
  const [expensesState, setExpensesState] = useState<LiveDataState<HealthcareExpense[]>>({
    status: 'loading',
    data: [],
  });
  const [aiMessagesState, setAiMessagesState] = useState<LiveDataState<AiMessage[]>>({
    status: 'loading',
    data: [],
  });
  const [caregiverLinksState, setCaregiverLinksState] = useState<LiveDataState<CaregiverLink[]>>({
    status: 'loading',
    data: [],
  });
  const [notificationsState, setNotificationsState] = useState<LiveDataState<NotificationItem[]>>({
    status: 'loading',
    data: [],
  });

  // Ecosystem subscriptions
  const [doctorsState, setDoctorsState] = useState<LiveDataState<DoctorProfile[]>>({
    status: 'loading',
    data: [],
  });
  const [appointmentsState, setAppointmentsState] = useState<LiveDataState<Appointment[]>>({
    status: 'loading',
    data: [],
  });
  const [doctorAppointmentsState, setDoctorAppointmentsState] = useState<
    LiveDataState<Appointment[]>
  >({ status: 'loading', data: [] });
  const [hospitalsState, setHospitalsState] = useState<LiveDataState<HospitalProfile[]>>({
    status: 'loading',
    data: [],
  });
  const [patientTokensState, setPatientTokensState] = useState<LiveDataState<QueueToken[]>>({
    status: 'loading',
    data: [],
  });
  const [hospitalTokensState, setHospitalTokensState] = useState<LiveDataState<QueueToken[]>>({
    status: 'loading',
    data: [],
  });
  const [pharmaciesState, setPharmaciesState] = useState<LiveDataState<PharmacyProfile[]>>({
    status: 'loading',
    data: [],
  });
  const [patientPharmReqState, setPatientPharmReqState] = useState<
    LiveDataState<PharmacyRequest[]>
  >({ status: 'loading', data: [] });
  const [ownerPharmReqState, setOwnerPharmReqState] = useState<LiveDataState<PharmacyRequest[]>>({
    status: 'loading',
    data: [],
  });
  const [bloodDonorsState, setBloodDonorsState] = useState<LiveDataState<BloodDonor[]>>({
    status: 'loading',
    data: [],
  });
  const [bloodRequestsState, setBloodRequestsState] = useState<LiveDataState<BloodRequest[]>>({
    status: 'loading',
    data: [],
  });

  // Conditional Admin Oversight state
  const [adminUsersState, setAdminUsersState] = useState<LiveDataState<UserProfile[]> | null>(null);
  const [adminSosState, setAdminSosState] = useState<LiveDataState<EmergencyRequest[]> | null>(null);

  useEffect(() => {
    const uid = user.uid;
    const unsubs = [
      subscribeMedicines(uid, setMedicinesState),
      subscribeHealthReadings(uid, setReadingsState),
      subscribeMoodLogs(uid, setMoodLogsState),
      subscribeMedicalRecords(uid, setRecordsState),
      subscribeEmergencyContacts(uid, setContactsState),
      subscribeMySosRequests(uid, setSosState),
      subscribeCycleLogs(uid, setCycleLogsState),
      subscribeChildren(uid, setChildrenState),
      subscribeExpenses(uid, setExpensesState),
      subscribeAiMessages(uid, setAiMessagesState),
      subscribeCaregiverLinks(uid, setCaregiverLinksState),
      subscribeNotifications(uid, setNotificationsState),
      subscribeDoctors(setDoctorsState),
      subscribePatientAppointments(uid, setAppointmentsState),
      subscribeDoctorAppointments(uid, setDoctorAppointmentsState),
      subscribeHospitals(setHospitalsState),
      subscribePatientQueueTokens(uid, setPatientTokensState),
      subscribeHospitalQueueTokens(uid, setHospitalTokensState),
      subscribePharmacies(setPharmaciesState),
      subscribePatientPharmacyRequests(uid, setPatientPharmReqState),
      subscribePharmacyOwnerRequests(uid, setOwnerPharmReqState),
      subscribeBloodDonors(setBloodDonorsState),
      subscribeBloodRequests(setBloodRequestsState),
    ];

    if (isAdminUser) {
      unsubs.push(
        subscribeAllUsersForAdmin((s) => setAdminUsersState(s)),
        subscribeAllSosForAdmin((s) => setAdminSosState(s))
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [user.uid, isAdminUser]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showSuccess = (text: string) => setToast({ text, isError: false });
  const showError = (err: unknown) => setToast({ text: formatReadableError(err), isError: true });

  const runAction = async (fn: () => Promise<void>, successMessage?: string) => {
    try {
      await fn();
      if (successMessage) showSuccess(successMessage);
    } catch (err) {
      showError(err);
    }
  };

  const navTabs: Array<{ id: AppScreenId; label: string; icon: typeof Home }> = [
    { id: 'HOME', label: tr('Home', 'முகப்பு'), icon: Home },
    { id: 'APPOINTMENTS', label: tr('Care', 'மருத்துவம்'), icon: Calendar },
    { id: 'HEALTH_HUB', label: tr('Health', 'நல மையம்'), icon: LayoutGrid },
    { id: 'AI_ASSISTANT', label: tr('AI', 'AI'), icon: Sparkles },
    { id: 'PROFILE', label: tr('Profile', 'சுயவிவரம்'), icon: UserIcon },
  ];

  const isTopTab = (id: AppScreenId) =>
    ['HOME', 'APPOINTMENTS', 'HEALTH_HUB', 'AI_ASSISTANT', 'PROFILE'].includes(id);

  const renderScreen = () => {
    switch (activeScreen) {
      case 'HOME':
        return (
          <HomeScreen
            profile={profile}
            medicinesState={medicinesState}
            appointmentsState={appointmentsState}
            readingsState={readingsState}
            doctorsState={doctorsState}
            hospitalsState={hospitalsState}
            pharmaciesState={pharmaciesState}
            notificationsState={notificationsState}
            onNavigate={setActiveScreen}
            onMarkMedicineTaken={(med) =>
              void runAction(
                () =>
                  updateMedicineDoseStatus(
                    med.id,
                    'TAKEN',
                    Math.max(0, med.remainingQuantity - 1)
                  ),
                tr(`${med.name} marked taken`, `${med.name} எடுக்கப்பட்டது எனப் பதிவானது`)
              )
            }
            onMarkNotificationRead={(id) =>
              void runAction(() => markNotificationRead(id))
            }
          />
        );

      case 'HEALTH_HUB':
        return (
          <HealthHubScreen
            medicinesState={medicinesState}
            readingsState={readingsState}
            isAdminUser={isAdminUser}
            onNavigate={setActiveScreen}
          />
        );

      case 'PROFILE':
        return (
          <ProfileScreen
            profile={profile}
            isAdminUser={isAdminUser}
            isDarkTheme={isDarkTheme}
            onToggleDarkTheme={onToggleDarkTheme}
            onUpdateAccessibility={(params) => {
              if (params.preferredLanguage === 'en' || params.preferredLanguage === 'ta') {
                onOptimisticLanguageChange(params.preferredLanguage);
              }
              void runAction(
                () => updateAccessibilityAndConsent(params),
                tr('Preferences updated', 'விருப்பங்கள் புதுப்பிக்கப்பட்டன')
              );
            }}
            onEditFullProfile={onRequestEditProfile}
            onOpenPortal={setActiveScreen}
            onSeedDemo={() =>
              void runAction(
                () => seedDebugDemoEcosystem(),
                tr(
                  'Seeded labeled [DEMO] doctors, hospital & pharmacy',
                  'மாதிரி [DEMO] மருத்துவர்கள், மருத்துவமனை & மருந்தகம் சேர்க்கப்பட்டன'
                )
              )
            }
          />
        );

      case 'MEDICINES':
        return (
          <MedicineModuleScreen
            medicinesState={medicinesState}
            onAddMedicine={(med) =>
              runAction(async () => {
                await addMedicine(med);
                await createNotification(
                  'Medicine Reminder Scheduled',
                  `${med.name} (${med.dosage}) scheduled at ${med.scheduleTime}.`,
                  'MEDICINE'
                );
              }, `${med.name} added to schedule`)
            }
            onMarkDose={(med, status) =>
              runAction(
                () =>
                  updateMedicineDoseStatus(
                    med.id,
                    status,
                    status === 'TAKEN'
                      ? Math.max(0, med.remainingQuantity - 1)
                      : med.remainingQuantity
                  ),
                `${med.name} marked ${status.toLowerCase()}`
              )
            }
            onDeleteMedicine={(id) =>
              runAction(() => deleteMedicine(id), 'Medicine removed')
            }
            onBack={() => setActiveScreen('HOME')}
          />
        );

      case 'APPOINTMENTS':
      case 'RURAL_CARE':
        return (
          <AppointmentsModuleScreen
            isRuralConnectMode={activeScreen === 'RURAL_CARE'}
            preferredLanguage={profile.preferredLanguage || 'en'}
            lowBandwidthMode={profile.lowBandwidthMode}
            doctorsState={doctorsState}
            appointmentsState={appointmentsState}
            onBookAppointment={(doctor, mode, slot) =>
              runAction(async () => {
                await bookAppointment({
                  doctor,
                  patientName: profile.displayName,
                  consultationMode: mode,
                  slotLabel: slot,
                  languageCode: profile.preferredLanguage || 'en',
                });
                await createNotification(
                  'Consultation Booked',
                  `${doctor.name} booked for ${slot}.`,
                  'APPOINTMENT'
                );
              }, `Booked with ${doctor.name}`)
            }
            onRescheduleOrCancel={(id, status, slot, mode) =>
              runAction(
                () => patientUpdateAppointment(id, status, slot, mode),
                `Appointment ${status.toLowerCase()}`
              )
            }
            onToggleLanguage={(lang) => {
              if (lang === 'en' || lang === 'ta') {
                onOptimisticLanguageChange(lang);
              }
              void runAction(() => updateAccessibilityAndConsent({ preferredLanguage: lang }));
            }}
            onToggleLowBandwidth={(val) =>
              void runAction(() => updateAccessibilityAndConsent({ lowBandwidthMode: val }))
            }
            onBack={() => setActiveScreen('HOME')}
          />
        );

      case 'HEALTH_TRACKER':
        return (
          <HealthTrackerModuleScreen
            readingsState={readingsState}
            onAddReading={(r) =>
              runAction(() => addHealthReading(r), 'Health reading saved')
            }
            onBack={() => setActiveScreen('HEALTH_HUB')}
          />
        );

      case 'MENTAL_HEALTH':
        return (
          <MentalHealthModuleScreen
            moodLogsState={moodLogsState}
            lowBandwidthMode={profile.lowBandwidthMode}
            onSaveMoodLog={(log) =>
              runAction(() => addMoodLog(log), 'Mood check-in saved privately')
            }
            onOpenSos={() => setActiveScreen('EMERGENCY_SOS')}
            onBack={() => setActiveScreen('HEALTH_HUB')}
          />
        );

      case 'EMERGENCY_SOS':
        return (
          <EmergencySosModuleScreen
            profile={profile}
            contactsState={contactsState}
            sosRequestsState={sosState}
            hospitalsState={hospitalsState}
            onAddContact={(c) =>
              runAction(() => addEmergencyContact(c), 'Emergency contact added')
            }
            onDeleteContact={(id) =>
              runAction(() => deleteEmergencyContact(id), 'Emergency contact removed')
            }
            onTriggerSos={(locationLabel, contactsCount) =>
              runAction(async () => {
                await triggerSosRequest({
                  userName: profile.displayName,
                  bloodGroup: profile.bloodGroup,
                  allergies: profile.allergies,
                  locationLabel,
                  contactsCount,
                });
                await createNotification(
                  'SOS Alert Dispatched',
                  `Emergency alert logged with ${contactsCount} contact(s).`,
                  'SOS'
                );
              }, 'SOS Alert Dispatched')
            }
            onResolveSos={(id) =>
              runAction(() => resolveSosRequest(id), 'Marked safe & SOS resolved')
            }
            onBack={() => setActiveScreen('HOME')}
          />
        );

      case 'AI_ASSISTANT':
        return (
          <AiAssistantModuleScreen
            messagesState={aiMessagesState}
            lowBandwidthMode={profile.lowBandwidthMode}
            preferredLanguage={profile.preferredLanguage || 'en'}
            saveHistoryConsent={profile.aiTrainingConsent}
            onToggleSaveHistory={(val) =>
              void runAction(
                () => updateAccessibilityAndConsent({ aiTrainingConsent: val }),
                val ? 'AI history saving enabled' : 'Session-only AI mode enabled'
              )
            }
            onSaveAiPair={async (userText, assistantText, langCode, flaggedUrgent) => {
              await saveAiMessage('USER', userText, langCode, false);
              await saveAiMessage('ASSISTANT', assistantText, langCode, flaggedUrgent);
            }}
            onOpenSos={() => setActiveScreen('EMERGENCY_SOS')}
            onBack={() => setActiveScreen('HOME')}
          />
        );

      case 'MEDICAL_RECORDS':
        return (
          <MedicalRecordsModuleScreen
            recordsState={recordsState}
            onAddRecord={(rec) =>
              runAction(() => addMedicalRecord(rec), 'Medical record saved')
            }
            onUpdateSharing={(id, names, inc) =>
              runAction(
                () => updateRecordSharing(id, names, inc),
                names ? `Shared with ${names}` : 'Sharing revoked'
              )
            }
            onDeleteRecord={(id) =>
              runAction(() => deleteMedicalRecord(id), 'Medical record deleted')
            }
            onBack={() => setActiveScreen('HEALTH_HUB')}
          />
        );

      case 'REPORT_ANALYZER':
        return (
          <ReportAnalyzerModuleScreen
            preferredLanguage={profile.preferredLanguage || 'en'}
            onOpenSos={() => setActiveScreen('EMERGENCY_SOS')}
            onOpenAppointments={() => setActiveScreen('APPOINTMENTS')}
            onSaveToRecords={(rec) =>
              runAction(() => addMedicalRecord(rec), 'Analyzed report saved to Records Vault')
            }
            onBack={() => setActiveScreen('HEALTH_HUB')}
          />
        );

      case 'BLOOD_DONOR':
        return (
          <BloodDonorModuleScreen
            currentUserId={user.uid}
            profile={profile}
            donorsState={bloodDonorsState}
            requestsState={bloodRequestsState}
            onSaveDonor={(donor, existingId) =>
              runAction(
                () => saveBloodDonorProfile(donor, existingId),
                'Blood donor profile updated'
              )
            }
            onCreateRequest={(req) =>
              runAction(() => createBloodRequest(req), 'Blood request published')
            }
            onConsentRequest={(id, note) =>
              runAction(
                () => consentToBloodRequest(id, note),
                'Consent shared with requester'
              )
            }
            onUpdateRequestStatus={(id, status) =>
              runAction(
                () => updateBloodRequestStatus(id, status),
                `Request marked ${status.toLowerCase()}`
              )
            }
            onBack={() => setActiveScreen('HEALTH_HUB')}
          />
        );

      case 'WOMENS_HEALTH':
        return (
          <WomensHealthModuleScreen
            cycleLogsState={cycleLogsState}
            onAddCycleLog={(log) =>
              runAction(() => addCycleLog(log), 'Private cycle log saved')
            }
            onBookObgyn={() => setActiveScreen('APPOINTMENTS')}
            onBack={() => setActiveScreen('HEALTH_HUB')}
          />
        );

      case 'ELDERLY_CARE':
        return (
          <ElderlyCareModuleScreen
            elderlyMode={profile.elderlyMode}
            caregiverLinksState={caregiverLinksState}
            onToggleElderlyMode={(val) =>
              void runAction(
                () => updateAccessibilityAndConsent({ elderlyMode: val }),
                val ? 'Elderly Easy-Read Mode enabled' : 'Standard display restored'
              )
            }
            onAddCaregiverLink={(link) =>
              runAction(() => addCaregiverLink(link), 'Family caregiver linked')
            }
            onUpdateWellness={(id, status) =>
              runAction(
                () => updateCaregiverWellness(id, status),
                `Check-in sent: ${status}`
              )
            }
            onOpenMedicines={() => setActiveScreen('MEDICINES')}
            onOpenSos={() => setActiveScreen('EMERGENCY_SOS')}
            onBack={() => setActiveScreen('HEALTH_HUB')}
          />
        );

      case 'HOSPITAL_QUEUE':
        return (
          <HospitalQueueModuleScreen
            hospitalsState={hospitalsState}
            tokensState={patientTokensState}
            onGenerateToken={(hospital, dept) =>
              runAction(async () => {
                await generateQueueToken(hospital, profile.displayName, dept);
                await createNotification(
                  'Queue Token Generated',
                  `OPD token requested at ${hospital.name} (${dept}).`,
                  'QUEUE'
                );
              }, `Token generated for ${hospital.name}`)
            }
            onCancelToken={(id) =>
              runAction(() => cancelQueueToken(id), 'Queue token cancelled')
            }
            onBack={() => setActiveScreen('HEALTH_HUB')}
          />
        );

      case 'PHARMACY_FINDER':
        return (
          <PharmacyFinderModuleScreen
            pharmaciesState={pharmaciesState}
            requestsState={patientPharmReqState}
            onCreateRequest={(params) =>
              runAction(
                () =>
                  createPharmacyRequest({
                    ...params,
                    patientName: profile.displayName,
                  }),
                `Inquiry sent to ${params.pharmacy.name}`
              )
            }
            onBack={() => setActiveScreen('HEALTH_HUB')}
          />
        );

      case 'CHILD_VACCINATION':
        return (
          <ChildVaccineModuleScreen
            childrenState={childrenState}
            onAddChild={(child) =>
              runAction(() => addChildProfile(child), `${child.childName} profile added`)
            }
            onUpdateChildVaccines={(id, csv, notes) =>
              runAction(
                () => updateChildVaccines(id, csv, notes),
                'Immunization record updated'
              )
            }
            onBookPediatrician={() => setActiveScreen('APPOINTMENTS')}
            onBack={() => setActiveScreen('HEALTH_HUB')}
          />
        );

      case 'COST_ESTIMATOR':
        return (
          <CostEstimatorModuleScreen
            hospitalsState={hospitalsState}
            expensesState={expensesState}
            onAddExpense={(exp) =>
              runAction(() => addExpense(exp), 'Healthcare expense logged')
            }
            onBack={() => setActiveScreen('HEALTH_HUB')}
          />
        );

      case 'DOCTOR_PORTAL':
        return (
          <DoctorPortalScreen
            currentUserId={user.uid}
            defaultName={profile.displayName}
            doctorsState={doctorsState}
            doctorAppointmentsState={doctorAppointmentsState}
            onSaveDoctorProfile={(docData, existingId) =>
              void runAction(
                () => registerOrUpdateDoctorProfile(docData, existingId),
                'Doctor profile saved'
              )
            }
            onUpdateAppointment={(id, status, notes) =>
              void runAction(
                () => doctorUpdateAppointment(id, status, notes),
                `Visit updated (${status})`
              )
            }
            onBack={() => setActiveScreen('PROFILE')}
          />
        );

      case 'HOSPITAL_PORTAL':
        return (
          <HospitalPortalScreen
            currentUserId={user.uid}
            hospitalsState={hospitalsState}
            hospitalTokensState={hospitalTokensState}
            onSaveHospital={(hosp, existingId) =>
              void runAction(
                () => registerOrUpdateHospital(hosp, existingId),
                'Hospital profile saved'
              )
            }
            onUpdateToken={(id, status, wait) =>
              void runAction(
                () => hospitalUpdateToken(id, status, wait),
                `Queue token updated (${status})`
              )
            }
            onBack={() => setActiveScreen('PROFILE')}
          />
        );

      case 'PHARMACY_PORTAL':
        return (
          <PharmacyPortalScreen
            currentUserId={user.uid}
            pharmaciesState={pharmaciesState}
            pharmacyRequestsState={ownerPharmReqState}
            onSavePharmacy={(pharm, existingId) =>
              void runAction(
                () => registerOrUpdatePharmacy(pharm, existingId),
                'Pharmacy profile saved'
              )
            }
            onUpdateRequestStatus={(id, status) =>
              void runAction(
                () => updatePharmacyRequestStatus(id, status),
                `Order updated (${status})`
              )
            }
            onBack={() => setActiveScreen('PROFILE')}
          />
        );

      case 'ADMIN_PORTAL':
        return (
          <AdminPortalScreen
            isAdminUser={isAdminUser}
            doctorsState={doctorsState}
            hospitalsState={hospitalsState}
            pharmaciesState={pharmaciesState}
            adminUsersState={adminUsersState}
            adminSosState={adminSosState}
            onVerifyDoctor={(id, v) =>
              void runAction(() => adminVerifyDoctor(id, v), 'Doctor verification updated')
            }
            onVerifyHospital={(id, v) =>
              void runAction(() => adminVerifyHospital(id, v), 'Hospital verification updated')
            }
            onVerifyPharmacy={(id, v) =>
              void runAction(() => adminVerifyPharmacy(id, v), 'Pharmacy verification updated')
            }
            onVerifyUser={(id, s) =>
              void runAction(() => adminUpdateUserVerification(id, s), 'User verification updated')
            }
            onSeedDemo={() =>
              void runAction(
                () => seedDebugDemoEcosystem(),
                'Seeded labeled [DEMO] ecosystem data'
              )
            }
            onBack={() => setActiveScreen('PROFILE')}
          />
        );
    }
  };

  return (
    <div
      className={`min-h-screen bg-[#F5F8FC] dark:bg-[#0B1320] text-[#172B4D] dark:text-[#F1F5F9] flex ${
        profile.elderlyMode ? 'elderly-scale' : ''
      }`}
    >
      {/* Desktop Left Sidebar Rail */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 bg-white dark:bg-[#131F33] border-r border-[#CBD5E1]/60 dark:border-[#334155] p-4 justify-between no-print">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2 pt-1">
            <div className="h-10 w-10 rounded-xl bg-[#1677E8] text-white flex items-center justify-center shadow-xs">
              <HeartPulse className="h-6 w-6" />
            </div>
            <div>
              <div className="font-extrabold text-lg leading-none">LifeCare</div>
              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                {tr('Smart Healthcare', 'ஸ்மார்ட் நல சேவை')}
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const selected =
                activeScreen === tab.id ||
                (!isTopTab(activeScreen) && tab.id === 'HEALTH_HUB');
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveScreen(tab.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    selected
                      ? 'bg-[#DCEBFF] text-[#0A2E5C] dark:bg-[#123769] dark:text-[#60A5FA]'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F5F8FC] dark:hover:bg-[#1E2D45]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5">
          <PWAInstallButton />
          <div className="rounded-xl bg-[#F5F8FC] dark:bg-[#0B1320] p-3 text-xs space-y-1">
            <div className="font-bold truncate">{profile.displayName}</div>
            <div className="text-[#64748B] dark:text-[#94A3B8] truncate">
              {isTamil
                ? USER_ROLE_TA[profile.role as UserRole]?.label || profile.role
                : UserRole[profile.role as keyof typeof UserRole] || profile.role}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 md:pl-60 pb-22 md:pb-8">
        <div className="max-w-4xl mx-auto">{renderScreen()}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#131F33]/95 backdrop-blur border-t border-[#CBD5E1]/60 dark:border-[#334155] grid grid-cols-5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] no-print">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const selected =
            activeScreen === tab.id || (!isTopTab(activeScreen) && tab.id === 'HEALTH_HUB');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveScreen(tab.id)}
              className={`flex flex-col items-center justify-center py-1 text-[11px] font-semibold ${
                selected
                  ? 'text-[#1677E8] dark:text-[#60A5FA]'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              <Icon className="h-5 w-5 mb-0.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:max-w-sm z-50 no-print">
          <div
            className={`rounded-2xl px-4 py-3 shadow-lg border flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
              toast.isError
                ? 'bg-[#FEE2E2] text-[#991B1B] border-[#DC3545]/40'
                : 'bg-[#172B4D] text-white border-[#334155]'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="opacity-75 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
