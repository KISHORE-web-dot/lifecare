import { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Brain,
  Calendar,
  Download,
  HeartPulse,
  PhoneCall,
  Pill,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import {
  DISCLAIMERS,
  EmptyStateCard,
  LifeCareCard,
  LifeCareModuleTopBar,
  LoadingCard,
  Modal,
  SafetyNoticeBanner,
  StatusBadge,
  VitalTrendChart,
} from '../CommonComponents';
import { type LiveDataState } from '../../services/patientCareService';
import {
  type Appointment,
  CONSULTATION_MODE_META,
  ConsultationMode,
  type DoctorProfile,
  HEALTH_METRIC_META,
  HealthMetricType,
  type HealthReading,
  type MedicineItem,
  type MoodLog,
} from '../../types/models';

// ---------------------------------------------------------------------------
// Module 1: Smart Medicine & Care Reminder
// ---------------------------------------------------------------------------
export function MedicineModuleScreen({
  medicinesState,
  onAddMedicine,
  onMarkDose,
  onDeleteMedicine,
  onBack,
}: {
  medicinesState: LiveDataState<MedicineItem[]>;
  onAddMedicine: (med: {
    name: string;
    dosage: string;
    frequency: string;
    scheduleTime: string;
    durationDays: number;
    remainingQuantity: number;
    lowStockThreshold: number;
    sharedWithCaregiver: boolean;
    notes: string;
  }) => Promise<void>;
  onMarkDose: (med: MedicineItem, status: 'TAKEN' | 'SKIPPED' | 'MISSED') => Promise<void>;
  onDeleteMedicine: (id: string) => Promise<void>;
  onBack: () => void;
}) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('DAILY');
  const [scheduleTime, setScheduleTime] = useState('08:00 AM');
  const [durationDays, setDurationDays] = useState('30');
  const [remainingQuantity, setRemainingQuantity] = useState('30');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [sharedWithCaregiver, setSharedWithCaregiver] = useState(true);
  const [notes, setNotes] = useState('');
  const [notifStatus, setNotifStatus] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const medicines = medicinesState.data;
  const takenCount = medicines.filter((m) => m.lastStatus === 'TAKEN').length;
  const adherencePercent =
    medicines.length > 0 ? Math.round((takenCount / medicines.length) * 100) : 0;
  const lowStockMeds = medicines.filter((m) => m.remainingQuantity <= m.lowStockThreshold);

  const handleEnableBrowserReminders = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifStatus('Browser notifications are not supported on this device.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotifStatus(
        perm === 'granted'
          ? 'Browser medicine alerts enabled.'
          : 'Notification permission was not granted.'
      );
    } catch {
      setNotifStatus('Unable to request notification permission in embedded frame.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !dosage.trim()) return;
    setSubmitting(true);
    try {
      await onAddMedicine({
        name: name.trim(),
        dosage: dosage.trim(),
        frequency,
        scheduleTime: scheduleTime.trim() || '08:00 AM',
        durationDays: Math.max(1, Number(durationDays) || 30),
        remainingQuantity: Math.max(0, Number(remainingQuantity) || 0),
        lowStockThreshold: Math.max(0, Number(lowStockThreshold) || 5),
        sharedWithCaregiver,
        notes: notes.trim(),
      });
      setName('');
      setDosage('');
      setNotes('');
      setShowAddModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <LifeCareModuleTopBar
        title="Medicine & Reminders"
        subtitle="Schedules, dose adherence & refill alerts"
        onBack={onBack}
        actions={
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white px-3.5 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-4">
        <LifeCareCard className="bg-[#DCEBFF]/50 dark:bg-[#123769]/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                Daily Adherence Snapshot
              </div>
              <div className="text-2xl font-extrabold tabular-nums">
                {adherencePercent}% ({takenCount}/{medicines.length})
              </div>
            </div>
            <button
              type="button"
              onClick={handleEnableBrowserReminders}
              className="rounded-xl border border-[#1677E8]/40 bg-white dark:bg-[#131F33] px-3 py-2 text-xs font-semibold text-[#1677E8] dark:text-[#60A5FA] inline-flex items-center gap-1.5"
            >
              <BellRing className="h-4 w-4" />
              <span>Enable Alerts</span>
            </button>
          </div>
          {notifStatus && (
            <p className="text-xs text-[#0A2E5C] dark:text-[#DCEBFF]">{notifStatus}</p>
          )}
        </LifeCareCard>

        {lowStockMeds.length > 0 && (
          <SafetyNoticeBanner
            text={`Low stock alert: ${lowStockMeds.map((m) => `${m.name} (${m.remainingQuantity} left)`).join(', ')}`}
            isUrgent
          />
        )}

        {medicinesState.status === 'loading' ? (
          <LoadingCard label="Loading medicines..." />
        ) : medicinesState.status === 'error' ? (
          <SafetyNoticeBanner text={medicinesState.error || 'Error loading medicines'} isUrgent />
        ) : medicines.length === 0 ? (
          <EmptyStateCard
            icon={Pill}
            title="No Medicines Added Yet"
            subtitle="Add your prescriptions or daily supplements to log doses and track stock."
            action={
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="rounded-xl bg-[#1677E8] text-white px-4 py-2 text-sm font-semibold"
              >
                Add First Medicine
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {medicines.map((med) => {
              const tone =
                med.lastStatus === 'TAKEN'
                  ? 'SUCCESS'
                  : med.lastStatus === 'MISSED'
                    ? 'EMERGENCY'
                    : med.lastStatus === 'SKIPPED'
                      ? 'WARNING'
                      : 'INFO';
              return (
                <LifeCareCard key={med.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-base">
                        {med.name} &bull; {med.dosage}
                      </div>
                      <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {med.frequency} at {med.scheduleTime} &bull; Stock: {med.remainingQuantity}{' '}
                        &bull; {med.durationDays}d plan
                      </div>
                      {med.notes && (
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                          Note: {med.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge text={med.lastStatus || 'PENDING'} tone={tone} />
                      <button
                        type="button"
                        onClick={() => void onDeleteMedicine(med.id)}
                        aria-label={`Delete ${med.name}`}
                        className="h-8 w-8 rounded-lg hover:bg-[#FEE2E2] dark:hover:bg-red-950/60 text-[#DC3545] flex items-center justify-center"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void onMarkDose(med, 'TAKEN')}
                      className="rounded-xl bg-[#16A34A] hover:bg-emerald-700 text-white px-3.5 py-1.5 text-xs font-semibold"
                    >
                      Mark Taken
                    </button>
                    <button
                      type="button"
                      onClick={() => void onMarkDose(med, 'SKIPPED')}
                      className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-1.5 text-xs font-semibold"
                    >
                      Skipped
                    </button>
                    <button
                      type="button"
                      onClick={() => void onMarkDose(med, 'MISSED')}
                      className="rounded-xl border border-[#DC3545]/40 text-[#DC3545] px-3.5 py-1.5 text-xs font-semibold"
                    >
                      Missed
                    </button>
                    {med.sharedWithCaregiver && <StatusBadge text="Caregiver Synced" tone="TEAL" />}
                  </div>
                </LifeCareCard>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={showAddModal} title="Add Medicine Schedule" onClose={() => setShowAddModal(false)}>
        <form onSubmit={handleSave} className="space-y-3 text-sm">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Medicine Name (e.g., Metformin)"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="text"
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
            placeholder="Dosage (e.g., 500mg)"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            >
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="CUSTOM">Custom</option>
            </select>
            <input
              type="text"
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              placeholder="Time (e.g., 08:00 AM)"
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-semibold mb-1">Days</label>
              <input
                type="number"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Stock</label>
              <input
                type="number"
                value={remainingQuantity}
                onChange={(e) => setRemainingQuantity(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Low Alert</label>
              <input
                type="number"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
              />
            </div>
          </div>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Instructions (e.g., After breakfast)"
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <label className="flex items-center justify-between cursor-pointer">
            <span>Share adherence with family caregiver</span>
            <input
              type="checkbox"
              checked={sharedWithCaregiver}
              onChange={(e) => setSharedWithCaregiver(e.target.checked)}
              className="h-5 w-5 accent-[#1677E8]"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              {submitting ? 'Saving...' : 'Save Medicine'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module 2 & Module 9: Doctor Appointments + Rural Low-Bandwidth Telecare
// ---------------------------------------------------------------------------
export function AppointmentsModuleScreen({
  isRuralConnectMode = false,
  preferredLanguage,
  lowBandwidthMode,
  doctorsState,
  appointmentsState,
  onBookAppointment,
  onRescheduleOrCancel,
  onToggleLanguage,
  onToggleLowBandwidth,
  onBack,
}: {
  isRuralConnectMode?: boolean;
  preferredLanguage: string;
  lowBandwidthMode: boolean;
  doctorsState: LiveDataState<DoctorProfile[]>;
  appointmentsState: LiveDataState<Appointment[]>;
  onBookAppointment: (
    doctor: DoctorProfile,
    mode: ConsultationMode,
    slot: string
  ) => Promise<void>;
  onRescheduleOrCancel: (
    id: string,
    status: 'RESCHEDULED' | 'CANCELLED',
    slot: string,
    mode: string
  ) => Promise<void>;
  onToggleLanguage: (lang: string) => void;
  onToggleLowBandwidth: (val: boolean) => void;
  onBack: () => void;
}) {
  const [search, setSearch] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [teleOnly, setTeleOnly] = useState(isRuralConnectMode);
  const [bookingDoctor, setBookingDoctor] = useState<DoctorProfile | null>(null);
  const [selectedMode, setSelectedMode] = useState<ConsultationMode>(
    isRuralConnectMode ? ConsultationMode.ONLINE_AUDIO : ConsultationMode.ONLINE_VIDEO
  );
  const [selectedSlot, setSelectedSlot] = useState('');

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctorsState.data.filter((d) => {
      const matchesQ =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.specialty.toLowerCase().includes(q) ||
        d.location.toLowerCase().includes(q);
      const matchesVerified = !verifiedOnly || d.verified;
      const matchesTele = !teleOnly || d.telemedicineReady;
      return matchesQ && matchesVerified && matchesTele;
    });
  }, [doctorsState.data, search, verifiedOnly, teleOnly]);

  const isTamil = preferredLanguage === 'ta';

  return (
    <div>
      <LifeCareModuleTopBar
        title={isRuralConnectMode ? 'Rural Telecare Connect' : 'Doctors & Appointments'}
        subtitle={
          isRuralConnectMode
            ? isTamil
              ? 'கிராமப்புற மருத்துவ ஆலோசனை & குறைந்த இணைய பயன்முறை'
              : 'Multilingual & low-bandwidth audio/text tele-consults'
            : 'Find doctors, book slots & view Rx notes'
        }
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        {isRuralConnectMode && (
          <LifeCareCard className="bg-[#DCFCE7]/60 dark:bg-emerald-950/35 border-[#16A34A]/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm">
                  {isTamil ? 'தமிழ் / English மொழி & குறைந்த டேட்டா' : 'Regional Language & Bandwidth'}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Switch audio/text consultation defaults for 2G/3G networks
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleLanguage(isTamil ? 'en' : 'ta')}
                  className="rounded-xl bg-white dark:bg-[#131F33] border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold"
                >
                  {isTamil ? 'Switch to English' : 'தமிழில் பார்க்க'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLowBandwidth(!lowBandwidthMode)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold border ${
                    lowBandwidthMode
                      ? 'bg-[#16A34A] text-white border-[#16A34A]'
                      : 'border-[#CBD5E1] dark:border-[#334155]'
                  }`}
                >
                  {lowBandwidthMode ? 'Low-Bandwidth ON' : 'Enable Low-Bandwidth'}
                </button>
              </div>
            </div>
          </LifeCareCard>
        )}

        {/* My Appointments */}
        <div className="space-y-2.5">
          <h2 className="text-lg font-bold">
            {isTamil && isRuralConnectMode ? 'என் சந்திப்புகள்' : 'Your Consultations'}
          </h2>
          {appointmentsState.status === 'loading' ? (
            <LoadingCard label="Loading your consultations..." />
          ) : appointmentsState.data.length === 0 ? (
            <LifeCareCard>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
                No consultations booked yet. Select a doctor below to reserve a slot.
              </p>
            </LifeCareCard>
          ) : (
            appointmentsState.data.map((appt) => (
              <LifeCareCard key={appt.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold">{appt.doctorName}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {appt.specialty} &bull; {appt.slotLabel} &bull;{' '}
                      {CONSULTATION_MODE_META[appt.consultationMode as ConsultationMode] ||
                        appt.consultationMode}
                    </div>
                  </div>
                  <StatusBadge
                    text={appt.status}
                    tone={
                      appt.status === 'CONFIRMED' || appt.status === 'COMPLETED'
                        ? 'SUCCESS'
                        : appt.status === 'CANCELLED'
                          ? 'EMERGENCY'
                          : 'INFO'
                    }
                  />
                </div>
                {appt.prescriptionNotes && (
                  <SafetyNoticeBanner text={`Digital Rx: ${appt.prescriptionNotes}`} />
                )}
                {appt.status !== 'CANCELLED' && appt.status !== 'COMPLETED' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void onRescheduleOrCancel(
                          appt.id,
                          'RESCHEDULED',
                          'Tomorrow 10:30 AM',
                          appt.consultationMode
                        )
                      }
                      className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold"
                    >
                      Reschedule Next Day
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void onRescheduleOrCancel(
                          appt.id,
                          'CANCELLED',
                          appt.slotLabel,
                          appt.consultationMode
                        )
                      }
                      className="rounded-xl border border-[#DC3545]/40 text-[#DC3545] px-3 py-1.5 text-xs font-semibold"
                    >
                      Cancel Visit
                    </button>
                  </div>
                )}
              </LifeCareCard>
            ))
          )}
        </div>

        {/* Search & Filters */}
        <div className="space-y-2.5 pt-2">
          <h2 className="text-lg font-bold">
            {isTamil && isRuralConnectMode ? 'மருத்துவர் பட்டியல்' : 'Doctor Directory'}
          </h2>
          <div className="relative">
            <Search className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search specialty, doctor name, or location..."
              className="w-full rounded-xl bg-white dark:bg-[#131F33] border border-[#CBD5E1] dark:border-[#334155] pl-10 pr-4 py-2.5 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setVerifiedOnly(!verifiedOnly)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                verifiedOnly
                  ? 'bg-[#1677E8] text-white border-[#1677E8]'
                  : 'border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              Verified Only
            </button>
            <button
              type="button"
              onClick={() => setTeleOnly(!teleOnly)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                teleOnly
                  ? 'bg-[#14B8A6] text-white border-[#14B8A6]'
                  : 'border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              Telemedicine Ready
            </button>
          </div>
        </div>

        {doctorsState.status === 'loading' ? (
          <LoadingCard label="Loading doctors..." />
        ) : filteredDoctors.length === 0 ? (
          <EmptyStateCard
            icon={Calendar}
            title="No Matching Doctors Found"
            subtitle="Doctors can register via the Doctor Portal, or use the Dev Demo Seeder in Profile."
          />
        ) : (
          <div className="space-y-3">
            {filteredDoctors.map((doc) => (
              <LifeCareCard key={doc.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-base">{doc.name}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {doc.specialty} &bull; {doc.qualification} ({doc.experienceYears} yrs)
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      {doc.location} &bull; Languages: {doc.languagesCsv || 'English'}
                    </div>
                  </div>
                  <StatusBadge
                    text={doc.verified ? 'Verified' : 'Pending Verification'}
                    tone={doc.verified ? 'SUCCESS' : 'WARNING'}
                    showVerifiedIcon={doc.verified}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="text-sm font-bold text-[#1677E8] dark:text-[#60A5FA] tabular-nums">
                    ₹{Math.round(doc.consultationFee)} Consult Fee
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const firstSlot =
                        doc.slotsCsv.split(',')[0]?.trim() || '10:00 AM';
                      setSelectedSlot(firstSlot);
                      setBookingDoctor(doc);
                    }}
                    className="rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white px-4 py-2 text-xs font-semibold"
                  >
                    Book Slot
                  </button>
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(bookingDoctor)}
        title={`Book with ${bookingDoctor?.name || ''}`}
        onClose={() => setBookingDoctor(null)}
      >
        {bookingDoctor && (
          <div className="space-y-4 text-sm">
            <div>
              <div className="text-xs font-semibold mb-1.5">Consultation Mode</div>
              <div className="grid grid-cols-2 gap-2">
                {Object.values(ConsultationMode).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSelectedMode(mode)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
                      selectedMode === mode
                        ? 'bg-[#1677E8] text-white border-[#1677E8]'
                        : 'border-[#CBD5E1] dark:border-[#334155]'
                    }`}
                  >
                    {CONSULTATION_MODE_META[mode]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold mb-1.5">Available Slots</div>
              <div className="flex flex-wrap gap-2">
                {(bookingDoctor.slotsCsv || '10:00 AM,02:30 PM,05:00 PM')
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                        selectedSlot === slot
                          ? 'bg-[#14B8A6] text-white border-[#14B8A6]'
                          : 'border-[#CBD5E1] dark:border-[#334155]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookingDoctor(null)}
                className="px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onBookAppointment(bookingDoctor, selectedMode, selectedSlot || '10:00 AM');
                  setBookingDoctor(null);
                }}
                className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
              >
                Confirm Booking
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module 3: Health Vitals Tracker & BMI + Report Export
// ---------------------------------------------------------------------------
export function HealthTrackerModuleScreen({
  readingsState,
  onAddReading,
  onBack,
}: {
  readingsState: LiveDataState<HealthReading[]>;
  onAddReading: (reading: {
    metricType: string;
    valuePrimary: number;
    valueSecondary: number | null;
    unit: string;
    notes: string;
  }) => Promise<void>;
  onBack: () => void;
}) {
  const [selectedMetric, setSelectedMetric] = useState<HealthMetricType>(
    HealthMetricType.BLOOD_PRESSURE
  );
  const [showLogModal, setShowLogModal] = useState(false);
  const [primaryVal, setPrimaryVal] = useState('');
  const [secondaryVal, setSecondaryVal] = useState('');
  const [notes, setNotes] = useState('');

  // BMI Calculator
  const [heightCm, setHeightCm] = useState('170');
  const [weightKg, setWeightKg] = useState('68');

  const hMeters = (Number(heightCm) || 0) / 100;
  const wNum = Number(weightKg) || 0;
  const bmi = hMeters > 0.4 && wNum > 10 ? wNum / (hMeters * hMeters) : 0;
  const bmiCategory =
    bmi === 0
      ? 'Enter valid height & weight'
      : bmi < 18.5
        ? 'Underweight'
        : bmi < 25
          ? 'Normal range'
          : bmi < 30
            ? 'Overweight'
            : 'Obese range';

  const filteredReadings = readingsState.data.filter((r) => r.metricType === selectedMetric);
  const chartValues = filteredReadings.slice(0, 12).map((r) => r.valuePrimary);

  const exportCsvSummary = () => {
    const header = 'Metric,Primary,Secondary,Unit,Notes\n';
    const rows = readingsState.data
      .map(
        (r) =>
          `"${r.metricType}",${r.valuePrimary},${r.valueSecondary ?? ''},"${r.unit}","${r.notes.replace(/"/g, '""')}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lifecare-vitals-summary.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <LifeCareModuleTopBar
        title="Health Vitals & BMI"
        subtitle="Trends, reference cues & printable summary"
        onBack={onBack}
        actions={
          <button
            type="button"
            onClick={() => setShowLogModal(true)}
            className="rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white px-3.5 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1"
          >
            <Plus className="h-4 w-4" />
            <span>Log</span>
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner text={DISCLAIMERS.VITALS} />

        <div className="flex flex-wrap gap-2">
          {Object.values(HealthMetricType).map((metric) => (
            <button
              key={metric}
              type="button"
              onClick={() => setSelectedMetric(metric)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                selectedMetric === metric
                  ? 'bg-[#1677E8] text-white border-[#1677E8]'
                  : 'border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              {HEALTH_METRIC_META[metric].label}
            </button>
          ))}
        </div>

        <LifeCareCard>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold">{HEALTH_METRIC_META[selectedMetric].label} Trend</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {HEALTH_METRIC_META[selectedMetric].normalHint}
              </div>
            </div>
            <div className="flex gap-2 no-print">
              <button
                type="button"
                onClick={exportCsvSummary}
                className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print PDF</span>
              </button>
            </div>
          </div>
          {chartValues.length > 0 ? (
            <VitalTrendChart values={chartValues} color="#1677E8" />
          ) : (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Log your first {HEALTH_METRIC_META[selectedMetric].label} reading to visualize trends.
            </p>
          )}
        </LifeCareCard>

        {/* Interactive BMI Calculator */}
        <LifeCareCard>
          <h2 className="font-bold text-base">Quick BMI Calculator</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <label className="block text-xs font-semibold mb-1">Height (cm)</label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Weight (kg)</label>
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold tabular-nums">
              BMI: {bmi > 0 ? bmi.toFixed(1) : '--'}
            </span>
            <StatusBadge text={bmiCategory} tone={bmi >= 18.5 && bmi < 25 ? 'SUCCESS' : 'INFO'} />
          </div>
        </LifeCareCard>

        {/* Recent Readings */}
        {readingsState.status === 'loading' ? (
          <LoadingCard label="Loading vital readings..." />
        ) : filteredReadings.length === 0 ? (
          <EmptyStateCard
            icon={HeartPulse}
            title={`No ${HEALTH_METRIC_META[selectedMetric].label} Logs`}
            subtitle="Tap Log above to store a reading and track progress over time."
          />
        ) : (
          <div className="space-y-2.5">
            {filteredReadings.map((r) => (
              <LifeCareCard key={r.id}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-base tabular-nums">
                      {r.valueSecondary != null
                        ? `${Math.round(r.valuePrimary)} / ${Math.round(r.valueSecondary)} ${r.unit}`
                        : `${r.valuePrimary} ${r.unit}`}
                    </div>
                    {r.notes && (
                      <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{r.notes}</div>
                    )}
                  </div>
                  <StatusBadge text={HEALTH_METRIC_META[selectedMetric].label} tone="TEAL" />
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={showLogModal}
        title={`Log ${HEALTH_METRIC_META[selectedMetric].label}`}
        onClose={() => setShowLogModal(false)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const p = Number(primaryVal);
            if (!Number.isFinite(p) || p <= 0) return;
            const s =
              selectedMetric === HealthMetricType.BLOOD_PRESSURE && secondaryVal.trim()
                ? Number(secondaryVal)
                : null;
            await onAddReading({
              metricType: selectedMetric,
              valuePrimary: p,
              valueSecondary: s,
              unit: HEALTH_METRIC_META[selectedMetric].unit,
              notes: notes.trim(),
            });
            setPrimaryVal('');
            setSecondaryVal('');
            setNotes('');
            setShowLogModal(false);
          }}
          className="space-y-3 text-sm"
        >
          <input
            type="number"
            step="0.1"
            value={primaryVal}
            onChange={(e) => setPrimaryVal(e.target.value)}
            placeholder={
              selectedMetric === HealthMetricType.BLOOD_PRESSURE
                ? 'Systolic (mmHg)'
                : `Value (${HEALTH_METRIC_META[selectedMetric].unit})`
            }
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          {selectedMetric === HealthMetricType.BLOOD_PRESSURE && (
            <input
              type="number"
              step="0.1"
              value={secondaryVal}
              onChange={(e) => setSecondaryVal(e.target.value)}
              placeholder="Diastolic (mmHg)"
              className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
          )}
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Context (e.g., Fasting, Post-walk)"
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLogModal(false)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Save Reading
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module 4: Mental Health & Stress Relief (Box Breathing + Mood + Helpline)
// ---------------------------------------------------------------------------
export function MentalHealthModuleScreen({
  moodLogsState,
  lowBandwidthMode,
  onSaveMoodLog,
  onOpenSos,
  onBack,
}: {
  moodLogsState: LiveDataState<MoodLog[]>;
  lowBandwidthMode: boolean;
  onSaveMoodLog: (log: {
    moodScore: number;
    moodLabel: string;
    sleepHours: number;
    stressLevel: number;
    journalEntry: string;
    breathingCompleted: boolean;
  }) => Promise<void>;
  onOpenSos: () => void;
  onBack: () => void;
}) {
  const [breathingActive, setBreathingActive] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [breathingCompleted, setBreathingCompleted] = useState(false);
  const [moodScore, setMoodScore] = useState(4);
  const [sleepHours, setSleepHours] = useState(7);
  const [stressLevel, setStressLevel] = useState(4);
  const [journalEntry, setJournalEntry] = useState('');

  const phases = ['Inhale Slowly (4s)', 'Hold Gently (4s)', 'Exhale Calmly (4s)', 'Rest (4s)'];
  const moodLabels: Record<number, string> = {
    1: 'Overwhelmed',
    2: 'Low',
    3: 'Neutral',
    4: 'Calm',
    5: 'Energized',
  };

  useEffect(() => {
    if (!breathingActive) return;
    const timer = window.setInterval(() => {
      setPhaseIdx((prev) => {
        const next = (prev + 1) % 4;
        if (next === 0) setBreathingCompleted(true);
        return next;
      });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [breathingActive]);

  const moodChart = moodLogsState.data.slice(0, 12).map((m) => m.moodScore);

  return (
    <div>
      <LifeCareModuleTopBar
        title="Mind Care & Stress Relief"
        subtitle="Box breathing, private mood journal & support"
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner text="Your journal entries are private to your account. If you feel unsafe or in crisis, call local crisis helplines immediately." />

        {/* Guided Box Breathing */}
        <LifeCareCard className="overflow-hidden">
          {!lowBandwidthMode && (
            <img
              src="/images/img_wellness_mind.jpg"
              alt="Calm breathing exercise"
              className="w-full h-32 object-cover rounded-xl"
            />
          )}
          <div className="flex flex-col items-center text-center space-y-3 py-2">
            <h2 className="font-bold text-base">4-4-4-4 Box Breathing Exercise</h2>
            <div
              className={`h-28 w-28 rounded-full bg-[#14B8A6]/15 border-2 border-[#14B8A6] flex items-center justify-center text-xs font-bold text-[#08423C] dark:text-[#2DD4BF] px-3 ${
                breathingActive ? 'animate-breathe' : ''
              }`}
            >
              {breathingActive ? phases[phaseIdx] : 'Tap Start'}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setPhaseIdx(0);
                  setBreathingActive((prev) => !prev);
                }}
                className="rounded-xl bg-[#14B8A6] hover:bg-teal-700 text-white px-5 py-2 text-xs font-semibold"
              >
                {breathingActive ? 'Pause Session' : 'Start 4-4-4-4 Session'}
              </button>
              {breathingCompleted && <StatusBadge text="Session Completed" tone="SUCCESS" />}
            </div>
          </div>
        </LifeCareCard>

        {/* Crisis Helpline Card */}
        <LifeCareCard className="border-[#DC3545]/30 bg-[#FEE2E2]/45 dark:bg-red-950/35">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-sm">24x7 Mental Health Support</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Tele-MANAS Helpline: 14416 &bull; Emergency SOS available anytime
              </div>
            </div>
            <div className="flex gap-2">
              <a
                href="tel:14416"
                className="rounded-xl bg-white dark:bg-[#131F33] border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-xs font-semibold inline-flex items-center gap-1"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>Call 14416</span>
              </a>
              <button
                type="button"
                onClick={onOpenSos}
                className="rounded-xl bg-[#DC3545] text-white px-3 py-2 text-xs font-semibold"
              >
                Open SOS
              </button>
            </div>
          </div>
        </LifeCareCard>

        {/* Mood Logger */}
        <LifeCareCard>
          <h2 className="font-bold text-base">Daily Mood &amp; Stress Check-In</h2>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map((score) => (
              <button
                key={score}
                type="button"
                onClick={() => setMoodScore(score)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                  moodScore === score
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                {score} &bull; {moodLabels[score]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold">Sleep Hours: {sleepHours} hrs</span>
              <input
                type="range"
                min={0}
                max={14}
                step={0.5}
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                className="w-full accent-[#14B8A6]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Stress Level: {stressLevel}/10</span>
              <input
                type="range"
                min={1}
                max={10}
                value={stressLevel}
                onChange={(e) => setStressLevel(Number(e.target.value))}
                className="w-full accent-violet-600"
              />
            </label>
          </div>

          <textarea
            rows={3}
            value={journalEntry}
            onChange={(e) => setJournalEntry(e.target.value)}
            placeholder="Private reflection or gratitude note..."
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] p-3 text-sm"
          />
          <button
            type="button"
            onClick={async () => {
              await onSaveMoodLog({
                moodScore,
                moodLabel: moodLabels[moodScore],
                sleepHours,
                stressLevel,
                journalEntry: journalEntry.trim(),
                breathingCompleted,
              });
              setJournalEntry('');
            }}
            className="w-full rounded-xl bg-violet-600 hover:bg-violet-700 text-white py-2.5 text-sm font-semibold"
          >
            Save Mood Check-In
          </button>
        </LifeCareCard>

        {moodChart.length > 0 && (
          <LifeCareCard>
            <h2 className="font-bold text-base">Mood Score Trend (1–5)</h2>
            <VitalTrendChart values={moodChart} color="#7C3AED" />
          </LifeCareCard>
        )}

        {moodLogsState.status === 'loading' ? (
          <LoadingCard label="Loading mood history..." />
        ) : moodLogsState.data.length === 0 ? (
          <EmptyStateCard
            icon={Brain}
            title="No Check-Ins Yet"
            subtitle="Save your first daily mood check-in to start observing stress and sleep patterns."
          />
        ) : (
          <div className="space-y-2.5">
            {moodLogsState.data.map((m) => (
              <LifeCareCard key={m.id}>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm">
                    {m.moodLabel} ({m.moodScore}/5)
                  </div>
                  <div className="flex gap-1.5">
                    <StatusBadge text={`Sleep ${m.sleepHours}h`} tone="TEAL" />
                    <StatusBadge text={`Stress ${m.stressLevel}/10`} tone="INFO" />
                  </div>
                </div>
                {m.journalEntry && (
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{m.journalEntry}</p>
                )}
              </LifeCareCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
