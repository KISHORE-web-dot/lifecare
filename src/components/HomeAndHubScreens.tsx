import { useState } from 'react';
import {
  BadgeCheck,
  Bell,
  Building2,
  Edit3,
  LogOut,
  Search,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Store,
  User,
} from 'lucide-react';
import {
  ALL_FIFTEEN_MODULES,
  LifeCareCard,
  Modal,
  StatusBadge,
} from './CommonComponents';
import { signOutLifeCare } from '../firebase';
import { type LiveDataState } from '../services/patientCareService';
import {
  type AppScreenId,
  type Appointment,
  type DoctorProfile,
  type HealthReading,
  type HospitalProfile,
  type MedicineItem,
  type NotificationItem,
  type PharmacyProfile,
  USER_ROLE_META,
  type UserProfile,
  UserRole,
  VERIFICATION_LABEL,
  VerificationStatus,
} from '../types/models';
import { useI18n } from '../LanguageContext';
import {
  MODULE_TILE_TA,
  translateStatus,
  USER_ROLE_TA,
  VERIFICATION_LABEL_TA,
} from '../i18n/taMeta';
import { AndroidAppInstallCard, PWAInstallButton } from './AndroidAppInstallUI';

export function HomeScreen({
  profile,
  medicinesState,
  appointmentsState,
  readingsState,
  doctorsState,
  hospitalsState,
  pharmaciesState,
  notificationsState,
  onNavigate,
  onMarkMedicineTaken,
  onMarkNotificationRead,
}: {
  profile: UserProfile | null;
  medicinesState: LiveDataState<MedicineItem[]>;
  appointmentsState: LiveDataState<Appointment[]>;
  readingsState: LiveDataState<HealthReading[]>;
  doctorsState: LiveDataState<DoctorProfile[]>;
  hospitalsState: LiveDataState<HospitalProfile[]>;
  pharmaciesState: LiveDataState<PharmacyProfile[]>;
  notificationsState: LiveDataState<NotificationItem[]>;
  onNavigate: (id: AppScreenId) => void;
  onMarkMedicineTaken: (med: MedicineItem) => void;
  onMarkNotificationRead: (id: string) => void;
}) {
  const { isTamil, tr, setAppLanguage } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);

  const notifications = notificationsState.data;
  const unreadCount = notifications.filter((n) => !n.read).length;
  const medicines = medicinesState.data;
  const activeAppointments = appointmentsState.data.filter(
    (a) => a.status !== 'CANCELLED' && a.status !== 'COMPLETED'
  );
  const readings = readingsState.data;
  const doctors = doctorsState.data;
  const hospitals = hospitalsState.data;
  const pharmacies = pharmaciesState.data;

  const lowBandwidth = profile?.lowBandwidthMode === true;
  const role = (profile?.role as UserRole) || UserRole.PATIENT;

  const q = searchQuery.trim().toLowerCase();
  const showSearchResults = q.length >= 2;
  const matchedDocs = showSearchResults
    ? doctors.filter(
        (d) => d.name.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q)
      )
    : [];
  const matchedHosps = showSearchResults
    ? hospitals.filter(
        (h) => h.name.toLowerCase().includes(q) || h.location.toLowerCase().includes(q)
      )
    : [];
  const matchedPharms = showSearchResults
    ? pharmacies.filter((p) => p.name.toLowerCase().includes(q))
    : [];
  const matchedMeds = showSearchResults
    ? medicines.filter((m) => m.name.toLowerCase().includes(q))
    : [];

  const portalTarget: Record<UserRole, AppScreenId> = {
    [UserRole.DOCTOR]: 'DOCTOR_PORTAL',
    [UserRole.HOSPITAL_ADMIN]: 'HOSPITAL_PORTAL',
    [UserRole.PHARMACY_ADMIN]: 'PHARMACY_PORTAL',
    [UserRole.SUPER_ADMIN]: 'ADMIN_PORTAL',
    [UserRole.BLOOD_DONOR]: 'BLOOD_DONOR',
    [UserRole.CAREGIVER]: 'ELDERLY_CARE',
    [UserRole.PATIENT]: 'HOME',
  };

  const roleLabel = isTamil
    ? USER_ROLE_TA[role]?.label || role
    : USER_ROLE_META[role]?.label || 'Patient';

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* 1. Greeting & Quick Controls */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold truncate">
            {isTamil
              ? `வணக்கம், ${profile?.displayName || 'LifeCare'}`
              : `Hello, ${profile?.displayName || 'LifeCare'}`}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <StatusBadge text={roleLabel} tone="TEAL" />
            {lowBandwidth && (
              <StatusBadge text={tr('Low-Bandwidth', 'குறைந்த டேட்டா')} tone="INFO" />
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => setAppLanguage(isTamil ? 'en' : 'ta')}
            aria-label={tr('Switch to Tamil', 'ஆங்கிலத்திற்கு மாற்றவும்')}
            className="h-11 px-3 rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/70 dark:border-[#334155] text-xs font-bold text-[#1677E8] dark:text-[#60A5FA] hover:bg-[#EAF0F8] dark:hover:bg-[#1E2D45]"
          >
            {isTamil ? 'EN' : 'தமிழ்'}
          </button>
          <button
            type="button"
            onClick={() => setShowNotifications(true)}
            aria-label={tr('Notifications', 'அறிவிப்புகள்')}
            className="relative h-11 w-11 rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/70 dark:border-[#334155] flex items-center justify-center hover:bg-[#EAF0F8] dark:hover:bg-[#1E2D45]"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-[#DC3545] text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('PROFILE')}
            aria-label={tr('Profile and portals', 'சுயவிவரம் & போர்ட்டல்கள்')}
            className="h-11 w-11 rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/70 dark:border-[#334155] flex items-center justify-center hover:bg-[#EAF0F8] dark:hover:bg-[#1E2D45]"
          >
            <User className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Role Portal Banner */}
      {role !== UserRole.PATIENT && (
        <LifeCareCard className="bg-[#DCEBFF]/65 dark:bg-[#123769]/65 border-[#1677E8]/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-base">
                {isTamil ? `${roleLabel} போர்ட்டல் செயலில்` : `${roleLabel} Portal Active`}
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {tr(
                  'Open your dedicated management workspace',
                  'உங்கள் பிரத்யேக மேலாண்மை தளத்தைத் திறக்கவும்'
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(portalTarget[role])}
              className="rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white text-sm font-semibold px-4 py-2"
            >
              {tr('Open Portal', 'போர்ட்டலைத் திற')}
            </button>
          </div>
        </LifeCareCard>
      )}

      {/* 2. Hero Illustration (hidden in Low-Bandwidth Mode) */}
      {!lowBandwidth && (
        <button
          type="button"
          onClick={() => onNavigate('AI_ASSISTANT')}
          className="relative w-full h-36 rounded-2xl overflow-hidden text-left group border border-[#CBD5E1]/50 dark:border-[#334155]"
        >
          <img
            src="/images/img_hero_healthcare.jpg"
            alt={tr('LifeCare unified health banner', 'LifeCare ஒருங்கிணைந்த நல மையம்')}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1677E8]/90 via-[#1677E8]/55 to-transparent p-5 flex flex-col justify-center">
            <div className="max-w-sm text-white space-y-1">
              <div className="text-lg sm:text-xl font-bold">
                {tr('Your Complete Care Hub', 'உங்கள் முழு நலத் துணை')}
              </div>
              <div className="text-xs sm:text-sm text-white/90">
                {tr(
                  'Ask AI Health Companion or manage daily care',
                  'AI நல உதவியாளரிடம் கேளுங்கள் அல்லது தினசரி நலனை நிர்வகியுங்கள்'
                )}
              </div>
            </div>
          </div>
        </button>
      )}

      {/* 3. Universal Search */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              'Search doctors, hospitals, pharmacies, medicines...',
              'மருத்துவர்கள், மருத்துவமனைகள், மருந்தகங்கள், மருந்துகளைத் தேடுங்கள்...'
            )}
            className="w-full rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/80 dark:border-[#334155] pl-10 pr-4 py-3 text-sm"
          />
        </div>
        {showSearchResults && (
          <LifeCareCard>
            <div className="text-sm font-bold">{tr('Search Results', 'தேடல் முடிவுகள்')}</div>
            {matchedDocs.length === 0 &&
            matchedHosps.length === 0 &&
            matchedPharms.length === 0 &&
            matchedMeds.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {tr(
                  'No matching doctors, hospitals, pharmacies, or medicines.',
                  'பொருத்தமான மருத்துவர்கள், மருத்துவமனைகள், மருந்தகங்கள் அல்லது மருந்துகள் இல்லை.'
                )}
              </p>
            ) : (
              <div className="flex flex-col items-start gap-1 text-sm">
                {matchedDocs.slice(0, 3).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onNavigate('APPOINTMENTS')}
                    className="text-left text-[#1677E8] dark:text-[#60A5FA] hover:underline py-0.5"
                  >
                    {tr('Doctor:', 'மருத்துவர்:')} {d.name} ({d.specialty})
                  </button>
                ))}
                {matchedHosps.slice(0, 3).map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onNavigate('HOSPITAL_QUEUE')}
                    className="text-left text-[#1677E8] dark:text-[#60A5FA] hover:underline py-0.5"
                  >
                    {tr('Hospital:', 'மருத்துவமனை:')} {h.name} &bull; {h.location}
                  </button>
                ))}
                {matchedPharms.slice(0, 3).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onNavigate('PHARMACY_FINDER')}
                    className="text-left text-[#1677E8] dark:text-[#60A5FA] hover:underline py-0.5"
                  >
                    {tr('Pharmacy:', 'மருந்தகம்:')} {p.name} &bull; {p.location}
                  </button>
                ))}
                {matchedMeds.slice(0, 3).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onNavigate('MEDICINES')}
                    className="text-left text-[#1677E8] dark:text-[#60A5FA] hover:underline py-0.5"
                  >
                    {tr('Medicine:', 'மருந்து:')} {m.name} ({m.dosage})
                  </button>
                ))}
              </div>
            )}
          </LifeCareCard>
        )}
      </div>

      {/* 4. Prominent Emergency SOS Button */}
      <button
        type="button"
        onClick={() => onNavigate('EMERGENCY_SOS')}
        className="w-full rounded-2xl bg-[#DC3545] hover:bg-red-700 text-white px-5 py-3.5 flex items-center gap-3.5 shadow-md shadow-red-600/20 text-left transition-colors"
      >
        <ShieldAlert className="h-7 w-7 shrink-0" />
        <div>
          <div className="font-bold text-base">
            {tr('EMERGENCY SOS', 'அவசர உதவி (SOS)')}
          </div>
          <div className="text-xs text-white/90">
            {tr(
              'One-tap contacts alert, medical ID & nearby hospitals',
              'ஒரு-தட்டு தொடர்பு எச்சரிக்கை, மருத்துவ அடையாளம் & அருகிலுள்ள மருத்துவமனைகள்'
            )}
          </div>
        </div>
      </button>

      {/* 5. Appointments & Vitals Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <LifeCareCard>
          <div className="text-xs font-bold uppercase tracking-wide text-[#1677E8] dark:text-[#60A5FA]">
            {tr('Appointments', 'மருத்துவ சந்திப்புகள்')}
          </div>
          {activeAppointments.length === 0 ? (
            <div className="space-y-2">
              <div className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                {tr('No upcoming visits', 'வரவிருக்கும் சந்திப்புகள் இல்லை')}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('APPOINTMENTS')}
                className="text-sm font-semibold text-[#1677E8] dark:text-[#60A5FA] hover:underline"
              >
                {tr('Book Doctor →', 'மருத்துவரை முன்பதிவு செய் →')}
              </button>
            </div>
          ) : (
            <div>
              <div className="font-bold truncate">{activeAppointments[0].doctorName}</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {activeAppointments[0].slotLabel} &bull;{' '}
                {translateStatus(activeAppointments[0].status, isTamil)}
              </div>
            </div>
          )}
        </LifeCareCard>

        <LifeCareCard>
          <div className="text-xs font-bold uppercase tracking-wide text-[#14B8A6]">
            {tr('Health Vitals', 'உடல்நல அளவீடுகள்')}
          </div>
          {readings.length === 0 ? (
            <div className="space-y-2">
              <div className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                {tr('No readings logged', 'அளவீடுகள் எதுவும் இல்லை')}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('HEALTH_TRACKER')}
                className="text-sm font-semibold text-[#14B8A6] hover:underline"
              >
                {tr('Log Vitals →', 'அளவீடு பதிவு செய் →')}
              </button>
            </div>
          ) : (
            <div>
              <div className="font-bold text-lg tabular-nums">
                {readings[0].valueSecondary != null
                  ? `${Math.round(readings[0].valuePrimary)}/${Math.round(readings[0].valueSecondary)} ${readings[0].unit}`
                  : `${readings[0].valuePrimary} ${readings[0].unit}`}
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {readings[0].metricType.replace(/_/g, ' ')}
              </div>
            </div>
          )}
        </LifeCareCard>
      </div>

      {/* Today's Medicine Reminders */}
      <LifeCareCard>
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base">
            {tr("Today's Medicine Reminders", 'இன்றைய மருந்து நினைவூட்டல்கள்')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('MEDICINES')}
            className="text-sm font-semibold text-[#1677E8] dark:text-[#60A5FA] hover:underline"
          >
            {tr('Manage', 'நிர்வகி')}
          </button>
        </div>
        {medicines.length === 0 ? (
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
            {tr(
              'Add medicines to get daily reminders, adherence tracking & refill alerts.',
              'தினசரி நினைவூட்டல்கள் மற்றும் இருப்பு எச்சரிக்கைகளைப் பெற மருந்துகளைச் சேர்க்கவும்.'
            )}
          </p>
        ) : (
          <div className="divide-y divide-[#EAF0F8] dark:divide-[#1E2D45]">
            {medicines.slice(0, 3).map((med) => (
              <div key={med.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate">
                    {med.name} &bull; {med.dosage}
                  </div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {med.scheduleTime} &bull; {tr('Stock:', 'இருப்பு:')} {med.remainingQuantity}
                  </div>
                </div>
                {med.lastStatus === 'TAKEN' ? (
                  <StatusBadge text={tr('Taken', 'எடுக்கப்பட்டது')} tone="SUCCESS" />
                ) : (
                  <button
                    type="button"
                    onClick={() => onMarkMedicineTaken(med)}
                    className="rounded-xl border border-[#1677E8] text-[#1677E8] dark:text-[#60A5FA] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#1677E8]/10"
                  >
                    {tr('Take', 'எடு')}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </LifeCareCard>

      {/* 6. All 16 Healthcare Modules Grid */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold">
          {tr('All 16 Healthcare Modules', 'அனைத்து 16 நல சேவைகள்')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {ALL_FIFTEEN_MODULES.map((tile) => {
            const Icon = tile.icon;
            const taCopy = MODULE_TILE_TA[tile.id];
            const tileTitle = isTamil && taCopy ? taCopy.title : tile.title;
            const tileSubtitle = isTamil && taCopy ? taCopy.subtitle : tile.subtitle;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className="rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/60 dark:border-[#334155] p-3.5 text-left hover:border-[#1677E8]/60 hover:shadow-sm transition-all space-y-2"
              >
                <div
                  className={`h-10 w-10 rounded-full ${tile.bgClass} ${tile.colorClass} flex items-center justify-center`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold truncate">{tileTitle}</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                    {tileSubtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 7. Nearby Hospitals & Pharmacies */}
      <LifeCareCard>
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base">
            {tr('Nearby Hospitals & Pharmacies', 'அருகிலுள்ள மருத்துவமனைகள் & மருந்தகங்கள்')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('HOSPITAL_QUEUE')}
            className="text-sm font-semibold text-[#1677E8] dark:text-[#60A5FA] hover:underline"
          >
            {tr('Queues', 'வரிசைகள்')}
          </button>
        </div>
        {hospitals.length === 0 && pharmacies.length === 0 ? (
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
            {tr(
              'No registered clinics or pharmacies yet. Providers can register via Portals, or use Dev Demo Seeder in Profile.',
              'பதிவுசெய்யப்பட்ட மருத்துவமனைகள் அல்லது மருந்தகங்கள் இல்லை. சுயவிவரத்தில் உள்ள டெமோ தரவைப் பயன்படுத்தலாம்.'
            )}
          </p>
        ) : (
          <div className="space-y-2">
            {hospitals.slice(0, 2).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onNavigate('HOSPITAL_QUEUE')}
                className="w-full text-left flex items-center justify-between gap-2 py-1.5 hover:bg-[#F5F8FC] dark:hover:bg-[#1E2D45]/40 rounded-xl px-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{h.name}</div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {h.location} &bull; {tr('Est wait', 'காத்திருப்பு')} ~
                    {h.activeQueueCount * h.avgConsultMinutes} {tr('min', 'நிமி')}
                  </div>
                </div>
                <StatusBadge
                  text={h.verified ? tr('Verified', 'சரிபார்க்கப்பட்டது') : tr('Pending', 'நிலுவையில்')}
                  tone={h.verified ? 'SUCCESS' : 'WARNING'}
                  showVerifiedIcon={h.verified}
                />
              </button>
            ))}
            {pharmacies.slice(0, 2).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onNavigate('PHARMACY_FINDER')}
                className="w-full text-left flex items-center justify-between gap-2 py-1.5 hover:bg-[#F5F8FC] dark:hover:bg-[#1E2D45]/40 rounded-xl px-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{p.name}</div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {p.location} &bull; {p.operatingHours}
                  </div>
                </div>
                <StatusBadge
                  text={p.verified ? tr('Verified', 'சரிபார்க்கப்பட்டது') : tr('Pending', 'நிலுவையில்')}
                  tone={p.verified ? 'SUCCESS' : 'WARNING'}
                  showVerifiedIcon={p.verified}
                />
              </button>
            ))}
          </div>
        )}
      </LifeCareCard>

      {/* 8. Recommended Wellness Guides */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold">
          {tr('Recommended Wellness Guides', 'பரிந்துரைக்கப்பட்ட நல வழிகாட்டிகள்')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              title: tr('4-4-4-4 Box Breathing', '4-4-4-4 மூச்சுப் பயிற்சி'),
              desc: tr('Lower acute stress in 2 minutes', '2 நிமிடங்களில் மன அழுத்தத்தைக் குறைக்கவும்'),
              target: 'MENTAL_HEALTH' as AppScreenId,
            },
            {
              title: tr('Rural Telecare (தமிழ்/EN)', 'கிராமப்புற தொலை மருத்துவம் (தமிழ்/EN)'),
              desc: tr('Consult doctors in your language', 'உங்கள் மொழியில் மருத்துவ ஆலோசனை'),
              target: 'RURAL_CARE' as AppScreenId,
            },
            {
              title: tr('Child Immunization Guide', 'குழந்தை தடுப்பூசி வழிகாட்டி'),
              desc: tr('Track milestone vaccines safely', 'தடுப்பூசி அட்டவணையைக் கண்காணிக்கவும்'),
              target: 'CHILD_VACCINATION' as AppScreenId,
            },
          ].map((g) => (
            <button
              key={g.target}
              type="button"
              onClick={() => onNavigate(g.target)}
              className="rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/60 dark:border-[#334155] p-3.5 text-left hover:border-[#1677E8]/50 transition-colors space-y-2"
            >
              {!lowBandwidth && (
                <img
                  src="/images/img_wellness_mind.jpg"
                  alt={g.title}
                  className="w-full h-24 object-cover rounded-xl"
                />
              )}
              <div className="font-semibold text-sm">{g.title}</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{g.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Notifications Modal */}
      <Modal
        open={showNotifications}
        title={tr('Notifications', 'அறிவிப்புகள்')}
        onClose={() => setShowNotifications(false)}
      >
        {notifications.length === 0 ? (
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            {tr('You are all caught up.', 'புதிய அறிவிப்புகள் எதுவும் இல்லை.')}
          </p>
        ) : (
          <div className="space-y-2.5">
            {notifications.slice(0, 10).map((n) => (
              <LifeCareCard key={n.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm">{n.title}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{n.message}</div>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => onMarkNotificationRead(n.id)}
                      className="text-xs font-semibold text-[#1677E8] hover:underline shrink-0"
                    >
                      {tr('Mark read', 'படித்ததாகக் குறி')}
                    </button>
                  )}
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

export function HealthHubScreen({
  medicinesState,
  readingsState,
  isAdminUser,
  onNavigate,
}: {
  medicinesState: LiveDataState<MedicineItem[]>;
  readingsState: LiveDataState<HealthReading[]>;
  isAdminUser: boolean;
  onNavigate: (id: AppScreenId) => void;
}) {
  const { isTamil, tr } = useI18n();

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{tr('LifeCare Health Hub', 'LifeCare நல மையம்')}</h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
          {tr(
            'All 16 clinical, wellness, family & hospital modules in one place',
            'அனைத்து 16 மருத்துவ, நல, குடும்ப & மருத்துவமனை சேவைகள் ஒரே இடத்தில்'
          )}
        </p>
      </div>

      <LifeCareCard className="bg-[#DCEBFF]/50 dark:bg-[#123769]/50">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
              {tr('Active Medicines', 'செயலில் உள்ள மருந்துகள்')}
            </div>
            <div className="text-xl font-bold tabular-nums">
              {medicinesState.data.length} {tr('tracked', 'பதிவானவை')}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
              {tr('Health Vitals Logs', 'உடல் அளவீடு பதிவுகள்')}
            </div>
            <div className="text-xl font-bold tabular-nums">
              {readingsState.data.length} {tr('readings', 'அளவீடுகள்')}
            </div>
          </div>
        </div>
      </LifeCareCard>

      <div className="space-y-3">
        <h2 className="text-lg font-bold">{tr('All 16 Modules', 'அனைத்து 16 சேவைகள்')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {ALL_FIFTEEN_MODULES.map((tile) => {
            const Icon = tile.icon;
            const taCopy = MODULE_TILE_TA[tile.id];
            const tileTitle = isTamil && taCopy ? taCopy.title : tile.title;
            const tileSubtitle = isTamil && taCopy ? taCopy.subtitle : tile.subtitle;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className="rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/60 dark:border-[#334155] p-3.5 text-left hover:border-[#1677E8]/60 transition-all space-y-2"
              >
                <div
                  className={`h-10 w-10 rounded-full ${tile.bgClass} ${tile.colorClass} flex items-center justify-center`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold truncate">{tileTitle}</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                    {tileSubtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5">
        <h2 className="text-lg font-bold">
          {tr('Provider & Management Portals', 'மருத்துவ சேவையாளர் & நிர்வாக போர்ட்டல்கள்')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('DOCTOR_PORTAL')}
            className="rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/60 dark:border-[#334155] p-4 flex items-center gap-3 text-left hover:border-[#1677E8]"
          >
            <Stethoscope className="h-6 w-6 text-[#1677E8] shrink-0" />
            <div>
              <div className="font-bold text-sm">{tr('Doctor Dashboard', 'மருத்துவர் முகப்பு')}</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {tr(
                  'Manage verified profile, availability & Rx notes',
                  'சரிபார்க்கப்பட்ட சுயவிவரம், நேரம் & Rx குறிப்புகளை நிர்வகிக்கவும்'
                )}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('HOSPITAL_PORTAL')}
            className="rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/60 dark:border-[#334155] p-4 flex items-center gap-3 text-left hover:border-[#1677E8]"
          >
            <Building2 className="h-6 w-6 text-[#1677E8] shrink-0" />
            <div>
              <div className="font-bold text-sm">
                {tr('Hospital Dashboard', 'மருத்துவமனை முகப்பு')}
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {tr(
                  'Manage live OPD queue tokens & cost estimates',
                  'நேரடி OPD வரிசை டோக்கன்கள் & கட்டண மதிப்பீடுகளை நிர்வகிக்கவும்'
                )}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('PHARMACY_PORTAL')}
            className="rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/60 dark:border-[#334155] p-4 flex items-center gap-3 text-left hover:border-[#1677E8]"
          >
            <Store className="h-6 w-6 text-[#1677E8] shrink-0" />
            <div>
              <div className="font-bold text-sm">{tr('Pharmacy Dashboard', 'மருந்தக முகப்பு')}</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {tr(
                  'Verify medicine stock inquiries & Rx refills',
                  'மருந்து இருப்பு & மறுநிரப்பல் கோரிக்கைகளை சரிபார்க்கவும்'
                )}
              </div>
            </div>
          </button>

          {isAdminUser && (
            <button
              type="button"
              onClick={() => onNavigate('ADMIN_PORTAL')}
              className="rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/60 dark:border-[#334155] p-4 flex items-center gap-3 text-left hover:border-[#1677E8]"
            >
              <ShieldCheck className="h-6 w-6 text-[#1677E8] shrink-0" />
              <div>
                <div className="font-bold text-sm">
                  {tr('Super Admin Oversight', 'சூப்பர் நிர்வாக மேற்பார்வை')}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {tr(
                    'Approve doctor/hospital/pharmacy credentials & monitor SOS',
                    'மருத்துவர்/மருத்துவமனை/மருந்தகங்களை அங்கீகரிக்க & SOS கண்காணிக்க'
                  )}
                </div>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProfileScreen({
  profile,
  isAdminUser,
  isDarkTheme,
  onToggleDarkTheme,
  onUpdateAccessibility,
  onEditFullProfile,
  onOpenPortal,
  onSeedDemo,
}: {
  profile: UserProfile | null;
  isAdminUser: boolean;
  isDarkTheme: boolean;
  onToggleDarkTheme: (val: boolean) => void;
  onUpdateAccessibility: (params: {
    preferredLanguage?: string;
    lowBandwidthMode?: boolean;
    elderlyMode?: boolean;
    aiTrainingConsent?: boolean;
    role?: UserRole;
  }) => void;
  onEditFullProfile: () => void;
  onOpenPortal: (id: AppScreenId) => void;
  onSeedDemo: () => void;
}) {
  const { isTamil, tr } = useI18n();
  const role = (profile?.role as UserRole) || UserRole.PATIENT;
  const verStatus = (profile?.verificationStatus as VerificationStatus) || VerificationStatus.NONE;
  const selectableRoles: UserRole[] = [
    UserRole.PATIENT,
    UserRole.DOCTOR,
    UserRole.HOSPITAL_ADMIN,
    UserRole.PHARMACY_ADMIN,
    UserRole.BLOOD_DONOR,
    UserRole.CAREGIVER,
  ];

  const verTone =
    verStatus === VerificationStatus.VERIFIED
      ? 'SUCCESS'
      : verStatus === VerificationStatus.PENDING
        ? 'WARNING'
        : verStatus === VerificationStatus.REJECTED
          ? 'EMERGENCY'
          : 'INFO';

  const verLabel = isTamil
    ? VERIFICATION_LABEL_TA[verStatus] || VERIFICATION_LABEL[verStatus]
    : VERIFICATION_LABEL[verStatus] || 'Standard';

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <LifeCareCard>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-13 w-13 rounded-full bg-[#DCEBFF] dark:bg-[#123769] text-[#1677E8] flex items-center justify-center">
              <User className="h-6 w-6" />
            </div>
            <div>
              <div className="text-lg font-bold">
                {profile?.displayName || tr('LifeCare Member', 'LifeCare உறுப்பினர்')}
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{profile?.email}</div>
            </div>
          </div>
          <StatusBadge
            text={verLabel}
            tone={verTone}
            showVerifiedIcon={verStatus === VerificationStatus.VERIFIED}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <StatusBadge
            text={`${tr('Role:', 'பொறுப்பு:')} ${isTamil ? USER_ROLE_TA[role]?.label || role : USER_ROLE_META[role]?.label || role}`}
            tone="TEAL"
          />
          {profile?.bloodGroup && (
            <StatusBadge
              text={`${tr('Blood:', 'ரத்த வகை:')} ${profile.bloodGroup}`}
              tone="EMERGENCY"
            />
          )}
        </div>

        {profile?.allergies && (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {tr('Allergies:', 'ஒவ்வாமைகள்:')} {profile.allergies}
          </p>
        )}

        <button
          type="button"
          onClick={onEditFullProfile}
          className="inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-4 py-2 text-sm font-semibold hover:bg-[#F5F8FC] dark:hover:bg-[#1E2D45]"
        >
          <Edit3 className="h-4 w-4" />
          <span>{tr('Edit Medical ID & Profile', 'மருத்துவ ID & சுயவிவரத்தைத் திருத்து')}</span>
        </button>
      </LifeCareCard>

      <LifeCareCard>
        <div className="flex items-center gap-2 font-bold text-base">
          <BadgeCheck className="h-5 w-5 text-[#1677E8]" />
          <span>{tr('Role Switcher & Workspaces', 'பொறுப்பு மாற்றி & பணியிடங்கள்')}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {selectableRoles.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onUpdateAccessibility({ role: r })}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                role === r
                  ? 'bg-[#1677E8] text-white border-[#1677E8]'
                  : 'border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              {isTamil ? USER_ROLE_TA[r].label : USER_ROLE_META[r].label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onOpenPortal('DOCTOR_PORTAL')}
            className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] py-2 text-xs font-semibold hover:border-[#1677E8]"
          >
            {tr('Doctor', 'மருத்துவர்')}
          </button>
          <button
            type="button"
            onClick={() => onOpenPortal('HOSPITAL_PORTAL')}
            className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] py-2 text-xs font-semibold hover:border-[#1677E8]"
          >
            {tr('Hospital', 'மருத்துவமனை')}
          </button>
          <button
            type="button"
            onClick={() => onOpenPortal('PHARMACY_PORTAL')}
            className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] py-2 text-xs font-semibold hover:border-[#1677E8]"
          >
            {tr('Pharmacy', 'மருந்தகம்')}
          </button>
        </div>
        {isAdminUser && (
          <button
            type="button"
            onClick={() => onOpenPortal('ADMIN_PORTAL')}
            className="w-full rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white py-2.5 text-sm font-semibold flex items-center justify-center gap-2"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{tr('Open Super Admin Portal', 'சூப்பர் நிர்வாக போர்ட்டலைத் திற')}</span>
          </button>
        )}
      </LifeCareCard>

      <LifeCareCard>
        <h2 className="font-bold text-base">
          {tr('Accessibility, Theme & Language', 'அணுகல், தீம் & மொழி')}
        </h2>
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">{tr('Dark Appearance', 'இருண்ட தோற்றம்')}</div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {tr('Low-glare palette for night comfort', 'இரவு பயன்பாட்டிற்கான மென்மையான வண்ணம்')}
            </div>
          </div>
          <input
            type="checkbox"
            checked={isDarkTheme}
            onChange={(e) => onToggleDarkTheme(e.target.checked)}
            className="h-5 w-5 accent-[#1677E8]"
          />
        </label>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">
              {tr('Elderly Easy-Read Mode', 'முதியோர் எளிய வாசிப்பு முறை')}
            </div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {tr(
                'Larger typography & simplified contrast',
                'பெரிய எழுத்துகள் & தெளிவான தோற்றம்'
              )}
            </div>
          </div>
          <input
            type="checkbox"
            checked={profile?.elderlyMode === true}
            onChange={(e) => onUpdateAccessibility({ elderlyMode: e.target.checked })}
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
                'Skip heavy banners for faster loading',
                'வேகமான செயல்பாட்டிற்கு பெரிய படங்களைத் தவிர்க்க'
              )}
            </div>
          </div>
          <input
            type="checkbox"
            checked={profile?.lowBandwidthMode === true}
            onChange={(e) => onUpdateAccessibility({ lowBandwidthMode: e.target.checked })}
            className="h-5 w-5 accent-[#1677E8]"
          />
        </label>

        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-semibold">{tr('Language / மொழி', 'மொழி / Language')}</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onUpdateAccessibility({ preferredLanguage: 'en' })}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                !isTamil
                  ? 'bg-[#1677E8] text-white border-[#1677E8]'
                  : 'border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onUpdateAccessibility({ preferredLanguage: 'ta' })}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                isTamil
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
              {tr('AI Conversation Continuity Consent', 'AI உரையாடல் சேமிப்பு சம்மதம்')}
            </div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {tr(
                'Private health data is never used for training without consent',
                'அனுமதியின்றி தனிப்பட்ட மருத்துவத் தரவு பயிற்சிக்கு பயன்படுத்தப்படாது'
              )}
            </div>
          </div>
          <input
            type="checkbox"
            checked={profile?.aiTrainingConsent === true}
            onChange={(e) => onUpdateAccessibility({ aiTrainingConsent: e.target.checked })}
            className="h-5 w-5 accent-[#1677E8]"
          />
        </label>
      </LifeCareCard>

      <AndroidAppInstallCard />

      {import.meta.env.DEV && (
        <LifeCareCard>
          <h2 className="font-bold text-base">
            {tr('Developer / QA Testing Utilities', 'டெவலப்பர் / சோதனை கருவிகள்')}
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {tr(
              'Populate clearly labeled [DEMO] doctors, hospital, and pharmacy records to test booking, queues, and orders.',
              'முன்பதிவு, வரிசைகள் மற்றும் ஆர்டர்களைச் சோதிக்க [DEMO] மருத்துவர்கள், மருத்துவமனை & மருந்தகத் தரவைச் சேர்க்கவும்.'
            )}
          </p>
          <button
            type="button"
            onClick={onSeedDemo}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] py-2.5 text-sm font-semibold hover:border-[#1677E8]"
          >
            {tr('Seed Labeled [DEMO] Ecosystem Data', '[DEMO] மாதிரித் தரவைச் சேர்க்கவும்')}
          </button>
        </LifeCareCard>
      )}

      <button
        type="button"
        onClick={() => void signOutLifeCare()}
        className="w-full rounded-2xl bg-[#DC3545] hover:bg-red-700 text-white py-3 font-semibold flex items-center justify-center gap-2 transition-colors"
      >
        <LogOut className="h-4 w-4" />
        <span>{tr('Sign Out', 'வெளியேறு')}</span>
      </button>
    </div>
  );
}
