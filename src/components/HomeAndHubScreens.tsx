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

  const isTamil = profile?.preferredLanguage === 'ta';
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

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* 1. Greeting & Quick Controls */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold truncate">
            {isTamil ? `வணக்கம், ${profile?.displayName || 'LifeCare'}` : `Hello, ${profile?.displayName || 'LifeCare'}`}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <StatusBadge text={USER_ROLE_META[role]?.label || 'Patient'} tone="TEAL" />
            {lowBandwidth && <StatusBadge text="Low-Bandwidth" tone="INFO" />}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowNotifications(true)}
            aria-label="Notifications"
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
            aria-label="Profile and portals"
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
                {USER_ROLE_META[role]?.label} Portal Active
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Open your dedicated management workspace
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(portalTarget[role])}
              className="rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white text-sm font-semibold px-4 py-2"
            >
              Open Portal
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
            alt="LifeCare unified health banner"
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1677E8]/90 via-[#1677E8]/55 to-transparent p-5 flex flex-col justify-center">
            <div className="max-w-sm text-white space-y-1">
              <div className="text-lg sm:text-xl font-bold">
                {isTamil ? 'உங்கள் முழு நலத் துணை' : 'Your Complete Care Hub'}
              </div>
              <div className="text-xs sm:text-sm text-white/90">
                Ask AI Health Companion or manage daily care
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
            placeholder="Search doctors, hospitals, pharmacies, medicines..."
            className="w-full rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/80 dark:border-[#334155] pl-10 pr-4 py-3 text-sm"
          />
        </div>
        {showSearchResults && (
          <LifeCareCard>
            <div className="text-sm font-bold">Search Results</div>
            {matchedDocs.length === 0 &&
            matchedHosps.length === 0 &&
            matchedPharms.length === 0 &&
            matchedMeds.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                No matching doctors, hospitals, pharmacies, or medicines.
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
                    Doctor: {d.name} ({d.specialty})
                  </button>
                ))}
                {matchedHosps.slice(0, 3).map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onNavigate('HOSPITAL_QUEUE')}
                    className="text-left text-[#1677E8] dark:text-[#60A5FA] hover:underline py-0.5"
                  >
                    Hospital: {h.name} &bull; {h.location}
                  </button>
                ))}
                {matchedPharms.slice(0, 3).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onNavigate('PHARMACY_FINDER')}
                    className="text-left text-[#1677E8] dark:text-[#60A5FA] hover:underline py-0.5"
                  >
                    Pharmacy: {p.name} &bull; {p.location}
                  </button>
                ))}
                {matchedMeds.slice(0, 3).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onNavigate('MEDICINES')}
                    className="text-left text-[#1677E8] dark:text-[#60A5FA] hover:underline py-0.5"
                  >
                    Medicine: {m.name} ({m.dosage})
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
            {isTamil ? 'அவசர உதவி (SOS)' : 'EMERGENCY SOS'}
          </div>
          <div className="text-xs text-white/90">
            One-tap contacts alert, medical ID &amp; nearby hospitals
          </div>
        </div>
      </button>

      {/* 5. Appointments & Vitals Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <LifeCareCard>
          <div className="text-xs font-bold uppercase tracking-wide text-[#1677E8] dark:text-[#60A5FA]">
            Appointments
          </div>
          {activeAppointments.length === 0 ? (
            <div className="space-y-2">
              <div className="text-sm text-[#64748B] dark:text-[#94A3B8]">No upcoming visits</div>
              <button
                type="button"
                onClick={() => onNavigate('APPOINTMENTS')}
                className="text-sm font-semibold text-[#1677E8] dark:text-[#60A5FA] hover:underline"
              >
                Book Doctor &rarr;
              </button>
            </div>
          ) : (
            <div>
              <div className="font-bold truncate">{activeAppointments[0].doctorName}</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {activeAppointments[0].slotLabel} &bull; {activeAppointments[0].status}
              </div>
            </div>
          )}
        </LifeCareCard>

        <LifeCareCard>
          <div className="text-xs font-bold uppercase tracking-wide text-[#14B8A6]">
            Health Vitals
          </div>
          {readings.length === 0 ? (
            <div className="space-y-2">
              <div className="text-sm text-[#64748B] dark:text-[#94A3B8]">No readings logged</div>
              <button
                type="button"
                onClick={() => onNavigate('HEALTH_TRACKER')}
                className="text-sm font-semibold text-[#14B8A6] hover:underline"
              >
                Log Vitals &rarr;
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
          <h2 className="font-bold text-base">Today&apos;s Medicine Reminders</h2>
          <button
            type="button"
            onClick={() => onNavigate('MEDICINES')}
            className="text-sm font-semibold text-[#1677E8] dark:text-[#60A5FA] hover:underline"
          >
            Manage
          </button>
        </div>
        {medicines.length === 0 ? (
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
            Add medicines to get daily reminders, adherence tracking &amp; refill alerts.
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
                    {med.scheduleTime} &bull; Stock: {med.remainingQuantity}
                  </div>
                </div>
                {med.lastStatus === 'TAKEN' ? (
                  <StatusBadge text="Taken" tone="SUCCESS" />
                ) : (
                  <button
                    type="button"
                    onClick={() => onMarkMedicineTaken(med)}
                    className="rounded-xl border border-[#1677E8] text-[#1677E8] dark:text-[#60A5FA] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#1677E8]/10"
                  >
                    Take
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </LifeCareCard>

      {/* 6. All 15 Healthcare Modules Grid */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold">All 15 Healthcare Modules</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {ALL_FIFTEEN_MODULES.map((tile) => {
            const Icon = tile.icon;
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
                  <div className="text-sm font-semibold truncate">{tile.title}</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                    {tile.subtitle}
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
          <h2 className="font-bold text-base">Nearby Hospitals &amp; Pharmacies</h2>
          <button
            type="button"
            onClick={() => onNavigate('HOSPITAL_QUEUE')}
            className="text-sm font-semibold text-[#1677E8] dark:text-[#60A5FA] hover:underline"
          >
            Queues
          </button>
        </div>
        {hospitals.length === 0 && pharmacies.length === 0 ? (
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
            No registered clinics or pharmacies yet. Providers can register via Portals, or use Dev
            Demo Seeder in Profile.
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
                    {h.location} &bull; Est wait ~{h.activeQueueCount * h.avgConsultMinutes} min
                  </div>
                </div>
                <StatusBadge
                  text={h.verified ? 'Verified' : 'Pending'}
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
                  text={p.verified ? 'Verified' : 'Pending'}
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
        <h2 className="text-lg font-bold">Recommended Wellness Guides</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              title: '4-4-4-4 Box Breathing',
              desc: 'Lower acute stress in 2 minutes',
              target: 'MENTAL_HEALTH' as AppScreenId,
            },
            {
              title: 'Rural Telecare (தமிழ்/EN)',
              desc: 'Consult doctors in your language',
              target: 'RURAL_CARE' as AppScreenId,
            },
            {
              title: 'Child Immunization Guide',
              desc: 'Track milestone vaccines safely',
              target: 'CHILD_VACCINATION' as AppScreenId,
            },
          ].map((g) => (
            <button
              key={g.title}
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
        title="Notifications"
        onClose={() => setShowNotifications(false)}
      >
        {notifications.length === 0 ? (
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">You are all caught up.</p>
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
                      Mark read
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
  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold">LifeCare Health Hub</h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
          All 15 clinical, wellness, family &amp; hospital modules in one place
        </p>
      </div>

      <LifeCareCard className="bg-[#DCEBFF]/50 dark:bg-[#123769]/50">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
              Active Medicines
            </div>
            <div className="text-xl font-bold tabular-nums">{medicinesState.data.length} tracked</div>
          </div>
          <div className="text-right">
            <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
              Health Vitals Logs
            </div>
            <div className="text-xl font-bold tabular-nums">
              {readingsState.data.length} readings
            </div>
          </div>
        </div>
      </LifeCareCard>

      <div className="space-y-3">
        <h2 className="text-lg font-bold">All 15 Modules</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {ALL_FIFTEEN_MODULES.map((tile) => {
            const Icon = tile.icon;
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
                  <div className="text-sm font-semibold truncate">{tile.title}</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                    {tile.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5">
        <h2 className="text-lg font-bold">Provider &amp; Management Portals</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('DOCTOR_PORTAL')}
            className="rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/60 dark:border-[#334155] p-4 flex items-center gap-3 text-left hover:border-[#1677E8]"
          >
            <Stethoscope className="h-6 w-6 text-[#1677E8] shrink-0" />
            <div>
              <div className="font-bold text-sm">Doctor Dashboard</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Manage verified profile, availability &amp; Rx notes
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
              <div className="font-bold text-sm">Hospital Dashboard</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Manage live OPD queue tokens &amp; cost estimates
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
              <div className="font-bold text-sm">Pharmacy Dashboard</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Verify medicine stock inquiries &amp; Rx refills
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
                <div className="font-bold text-sm">Super Admin Oversight</div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Approve doctor/hospital/pharmacy credentials &amp; monitor SOS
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

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <LifeCareCard>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-13 w-13 rounded-full bg-[#DCEBFF] dark:bg-[#123769] text-[#1677E8] flex items-center justify-center">
              <User className="h-6 w-6" />
            </div>
            <div>
              <div className="text-lg font-bold">{profile?.displayName || 'LifeCare Member'}</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{profile?.email}</div>
            </div>
          </div>
          <StatusBadge
            text={VERIFICATION_LABEL[verStatus] || 'Standard'}
            tone={verTone}
            showVerifiedIcon={verStatus === VerificationStatus.VERIFIED}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <StatusBadge text={`Role: ${USER_ROLE_META[role]?.label || role}`} tone="TEAL" />
          {profile?.bloodGroup && <StatusBadge text={`Blood: ${profile.bloodGroup}`} tone="EMERGENCY" />}
        </div>

        {profile?.allergies && (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Allergies: {profile.allergies}
          </p>
        )}

        <button
          type="button"
          onClick={onEditFullProfile}
          className="inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-4 py-2 text-sm font-semibold hover:bg-[#F5F8FC] dark:hover:bg-[#1E2D45]"
        >
          <Edit3 className="h-4 w-4" />
          <span>Edit Medical ID &amp; Profile</span>
        </button>
      </LifeCareCard>

      <LifeCareCard>
        <div className="flex items-center gap-2 font-bold text-base">
          <BadgeCheck className="h-5 w-5 text-[#1677E8]" />
          <span>Role Switcher &amp; Workspaces</span>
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
              {USER_ROLE_META[r].label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onOpenPortal('DOCTOR_PORTAL')}
            className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] py-2 text-xs font-semibold hover:border-[#1677E8]"
          >
            Doctor
          </button>
          <button
            type="button"
            onClick={() => onOpenPortal('HOSPITAL_PORTAL')}
            className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] py-2 text-xs font-semibold hover:border-[#1677E8]"
          >
            Hospital
          </button>
          <button
            type="button"
            onClick={() => onOpenPortal('PHARMACY_PORTAL')}
            className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] py-2 text-xs font-semibold hover:border-[#1677E8]"
          >
            Pharmacy
          </button>
        </div>
        {isAdminUser && (
          <button
            type="button"
            onClick={() => onOpenPortal('ADMIN_PORTAL')}
            className="w-full rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white py-2.5 text-sm font-semibold flex items-center justify-center gap-2"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Open Super Admin Portal</span>
          </button>
        )}
      </LifeCareCard>

      <LifeCareCard>
        <h2 className="font-bold text-base">Accessibility, Theme &amp; Language</h2>
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Dark Appearance</div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Low-glare palette for night comfort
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
            <div className="text-sm font-semibold">Elderly Easy-Read Mode</div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Larger typography &amp; simplified contrast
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
            <div className="text-sm font-semibold">Rural Low-Bandwidth Mode</div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Skip heavy banners for faster loading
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
          <div className="text-sm font-semibold">Language / மொழி</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onUpdateAccessibility({ preferredLanguage: 'en' })}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                profile?.preferredLanguage !== 'ta'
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
                profile?.preferredLanguage === 'ta'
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
            <div className="text-sm font-semibold">AI Conversation Continuity Consent</div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Private health data is never used for training without consent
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

      {import.meta.env.DEV && (
        <LifeCareCard>
          <h2 className="font-bold text-base">Developer / QA Testing Utilities</h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Populate clearly labeled [DEMO] doctors, hospital, and pharmacy records to test booking,
            queues, and orders.
          </p>
          <button
            type="button"
            onClick={onSeedDemo}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] py-2.5 text-sm font-semibold hover:border-[#1677E8]"
          >
            Seed Labeled [DEMO] Ecosystem Data
          </button>
        </LifeCareCard>
      )}

      <button
        type="button"
        onClick={() => void signOutLifeCare()}
        className="w-full rounded-2xl bg-[#DC3545] hover:bg-red-700 text-white py-3 font-semibold flex items-center justify-center gap-2 transition-colors"
      >
        <LogOut className="h-4 w-4" />
        <span>Sign Out</span>
      </button>
    </div>
  );
}
