import { useState } from 'react';
import { Building2, ShieldCheck, Stethoscope, Store } from 'lucide-react';
import {
  EmptyStateCard,
  LifeCareCard,
  LifeCareModuleTopBar,
  LoadingCard,
  Modal,
  SafetyNoticeBanner,
  StatusBadge,
} from './CommonComponents';
import { type LiveDataState } from '../services/patientCareService';
import {
  type Appointment,
  type DoctorProfile,
  type EmergencyRequest,
  type HospitalProfile,
  type PharmacyProfile,
  type PharmacyRequest,
  type QueueToken,
  type UserProfile,
  VerificationStatus,
} from '../types/models';
import { useI18n } from '../LanguageContext';
import { translateStatus } from '../i18n/taMeta';

export function DoctorPortalScreen({
  currentUserId,
  defaultName,
  doctorsState,
  doctorAppointmentsState,
  onSaveDoctorProfile,
  onUpdateAppointment,
  onBack,
}: {
  currentUserId: string;
  defaultName: string;
  doctorsState: LiveDataState<DoctorProfile[]>;
  doctorAppointmentsState: LiveDataState<Appointment[]>;
  onSaveDoctorProfile: (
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
  ) => void;
  onUpdateAppointment: (
    id: string,
    status: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED',
    notes: string
  ) => void;
  onBack: () => void;
}) {
  const { isTamil, tr } = useI18n();
  const myDoctor = doctorsState.data.find((d) => d.ownerId === currentUserId);
  const [draft, setDraft] = useState<{
    name?: string;
    specialty?: string;
    location?: string;
    qualification?: string;
    expYears?: string;
    fee?: string;
    languages?: string;
    slots?: string;
    teleReady?: boolean;
  }>({});
  const name = draft.name ?? myDoctor?.name ?? defaultName;
  const specialty = draft.specialty ?? myDoctor?.specialty ?? 'General Medicine';
  const location = draft.location ?? myDoctor?.location ?? '';
  const qualification = draft.qualification ?? myDoctor?.qualification ?? 'MBBS';
  const expYears = draft.expYears ?? String(myDoctor?.experienceYears ?? 5);
  const fee = draft.fee ?? String(Math.round(myDoctor?.consultationFee ?? 400));
  const languages = draft.languages ?? myDoctor?.languagesCsv ?? 'English, Tamil';
  const slots = draft.slots ?? myDoctor?.slotsCsv ?? '09:30 AM,11:30 AM,04:30 PM';
  const teleReady = draft.teleReady ?? myDoctor?.telemedicineReady ?? true;
  const [rxTargetAppt, setRxTargetAppt] = useState<Appointment | null>(null);
  const [rxText, setRxText] = useState('');

  return (
    <div>
      <LifeCareModuleTopBar
        title={tr('Doctor Portal', 'மருத்துவர் போர்ட்டல்')}
        subtitle={tr(
          'Credentials, availability slots & patient consultations',
          'தகுதிகள், நேர அட்டவணை & நோயாளர் ஆலோசனைகள்'
        )}
        onBack={onBack}
      />
      <div className="p-4 sm:p-6 space-y-5">
        <LifeCareCard>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-base">
              {tr('Doctor Practice Profile', 'மருத்துவர் பணி சுயவிவரம்')}
            </h2>
            <StatusBadge
              text={
                myDoctor?.verified
                  ? tr('Verified', 'சரிபார்க்கப்பட்டது')
                  : tr('Pending Admin Review', 'நிர்வாக சரிபார்ப்பு நிலுவையில்')
              }
              tone={myDoctor?.verified ? 'SUCCESS' : 'WARNING'}
              showVerifiedIcon={Boolean(myDoctor?.verified)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <input
              type="text"
              value={name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              placeholder={tr('Doctor Name', 'மருத்துவர் பெயர்')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="text"
              value={specialty}
              onChange={(e) => setDraft((d) => ({ ...d, specialty: e.target.value }))}
              placeholder={tr('Specialty', 'மருத்துவத் துறை')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="text"
              value={qualification}
              onChange={(e) => setDraft((d) => ({ ...d, qualification: e.target.value }))}
              placeholder={tr('Qualifications', 'கல்வித் தகுதி')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
              placeholder={tr('Clinic / City', 'மருத்துவமனை / நகரம்')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="number"
              value={expYears}
              onChange={(e) => setDraft((d) => ({ ...d, expYears: e.target.value }))}
              placeholder={tr('Experience (years)', 'அனுபவம் (ஆண்டுகள்)')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="number"
              value={fee}
              onChange={(e) => setDraft((d) => ({ ...d, fee: e.target.value }))}
              placeholder={tr('Fee (₹)', 'கட்டணம் (₹)')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="text"
              value={languages}
              onChange={(e) => setDraft((d) => ({ ...d, languages: e.target.value }))}
              placeholder={tr('Languages (CSV)', 'மொழிகள் (CSV)')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2 sm:col-span-2"
            />
            <input
              type="text"
              value={slots}
              onChange={(e) => setDraft((d) => ({ ...d, slots: e.target.value }))}
              placeholder={tr('Available Slots (CSV)', 'கிடைக்கும் நேரங்கள் (CSV)')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2 sm:col-span-2"
            />
          </div>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>{tr('Telemedicine Consultations Ready', 'தொலை மருத்துவ ஆலோசனைக்குத் தயார்')}</span>
            <input
              type="checkbox"
              checked={teleReady}
              onChange={(e) => setDraft((d) => ({ ...d, teleReady: e.target.checked }))}
              className="h-5 w-5 accent-[#1677E8]"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              if (!name.trim() || !specialty.trim()) return;
              onSaveDoctorProfile(
                {
                  name: name.trim(),
                  specialty: specialty.trim(),
                  location: location.trim() || 'Telemedicine',
                  qualification: qualification.trim() || 'MBBS',
                  experienceYears: Number(expYears) || 0,
                  consultationFee: Number(fee) || 0,
                  languagesCsv: languages.trim(),
                  slotsCsv: slots.trim(),
                  telemedicineReady: teleReady,
                },
                myDoctor?.id
              );
            }}
            className="w-full rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white py-2.5 text-sm font-semibold"
          >
            {myDoctor
              ? tr('Update Practice Profile', 'பணி சுயவிவரத்தைப் புதுப்பி')
              : tr('Register Doctor Profile', 'மருத்துவர் சுயவிவரத்தைப் பதிவு செய்')}
          </button>
        </LifeCareCard>

        <div className="space-y-3">
          <h2 className="text-lg font-bold">
            {tr('Patient Consultation Queue', 'நோயாளர் ஆலோசனை வரிசை')}
          </h2>
          {doctorAppointmentsState.status === 'loading' ? (
            <LoadingCard
              label={tr(
                'Loading patient consultations...',
                'நோயாளர் ஆலோசனைகள் ஏற்றப்படுகின்றன...'
              )}
            />
          ) : doctorAppointmentsState.status === 'error' ? (
            <SafetyNoticeBanner
              text={
                doctorAppointmentsState.error ||
                tr('Error loading consultations', 'ஆலோசனைகளை ஏற்றுவதில் பிழை')
              }
              isUrgent
            />
          ) : doctorAppointmentsState.data.length === 0 ? (
            <EmptyStateCard
              icon={Stethoscope}
              title={tr('No Patient Appointments Yet', 'நோயாளர் சந்திப்புகள் எதுவும் இல்லை')}
              subtitle={tr(
                'Booked patient consultations assigned to your doctor profile appear here.',
                'உங்களுக்காக முன்பதிவு செய்யப்பட்ட நோயாளர் ஆலோசனைகள் இங்கே தோன்றும்.'
              )}
            />
          ) : (
            doctorAppointmentsState.data.map((appt) => (
              <LifeCareCard key={appt.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold">{appt.patientName}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {appt.consultationMode} &bull; {appt.slotLabel}
                    </div>
                  </div>
                  <StatusBadge
                    text={translateStatus(appt.status, isTamil)}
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
                  <p className="text-xs">
                    {tr('Rx Notes:', 'மருந்துச்சீட்டு குறிப்பு:')} {appt.prescriptionNotes}
                  </p>
                )}
                {appt.status !== 'COMPLETED' && appt.status !== 'CANCELLED' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAppointment(appt.id, 'CONFIRMED', appt.prescriptionNotes || '')
                      }
                      className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-1.5 text-xs font-semibold"
                    >
                      {tr('Confirm', 'உறுதி செய்')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRxText(appt.prescriptionNotes || '');
                        setRxTargetAppt(appt);
                      }}
                      className="rounded-xl bg-[#1677E8] text-white px-3.5 py-1.5 text-xs font-semibold"
                    >
                      {tr('Complete & Write Rx', 'முடித்து மருந்துச்சீட்டு எழுது')}
                    </button>
                  </div>
                )}
              </LifeCareCard>
            ))
          )}
        </div>
      </div>

      <Modal
        open={Boolean(rxTargetAppt)}
        title={`${tr('Consultation Notes', 'ஆலோசனைக் குறிப்புகள்')} (${rxTargetAppt?.patientName || ''})`}
        onClose={() => setRxTargetAppt(null)}
      >
        <div className="space-y-3">
          <textarea
            rows={4}
            value={rxText}
            onChange={(e) => setRxText(e.target.value)}
            placeholder={tr(
              'Clinical Summary & Prescription Notes',
              'மருத்துவ சுருக்கம் & மருந்துச்சீட்டு குறிப்புகள்'
            )}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] p-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRxTargetAppt(null)}
              className="px-4 py-2 text-sm font-semibold"
            >
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!rxTargetAppt) return;
                onUpdateAppointment(rxTargetAppt.id, 'COMPLETED', rxText.trim());
                setRxTargetAppt(null);
              }}
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 text-sm font-semibold"
            >
              {tr('Complete Visit', 'ஆலோசனையை முடி')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function HospitalPortalScreen({
  currentUserId,
  hospitalsState,
  hospitalTokensState,
  onSaveHospital,
  onUpdateToken,
  onBack,
}: {
  currentUserId: string;
  hospitalsState: LiveDataState<HospitalProfile[]>;
  hospitalTokensState: LiveDataState<QueueToken[]>;
  onSaveHospital: (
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
  ) => void;
  onUpdateToken: (id: string, status: string, waitMins: number) => void;
  onBack: () => void;
}) {
  const { isTamil, tr } = useI18n();
  const myHospital = hospitalsState.data.find((h) => h.ownerId === currentUserId);
  const [draft, setDraft] = useState<{
    name?: string;
    location?: string;
    departments?: string;
    currentToken?: string;
    activeCount?: string;
    avgMins?: string;
    consultEst?: string;
    diagEst?: string;
    procEst?: string;
    emergencyPhone?: string;
  }>({});
  const name = draft.name ?? myHospital?.name ?? '';
  const location = draft.location ?? myHospital?.location ?? '';
  const departments =
    draft.departments ??
    myHospital?.departmentsCsv ??
    'General Medicine,Cardiology,Pediatrics,Emergency';
  const currentToken = draft.currentToken ?? String(myHospital?.currentTokenNumber ?? 1);
  const activeCount = draft.activeCount ?? String(myHospital?.activeQueueCount ?? 0);
  const avgMins = draft.avgMins ?? String(myHospital?.avgConsultMinutes ?? 10);
  const consultEst = draft.consultEst ?? String(Math.round(myHospital?.consultationEstimate ?? 500));
  const diagEst = draft.diagEst ?? String(Math.round(myHospital?.diagnosticEstimate ?? 1200));
  const procEst = draft.procEst ?? String(Math.round(myHospital?.procedureEstimate ?? 15000));
  const emergencyPhone = draft.emergencyPhone ?? myHospital?.emergencyPhone ?? '108';

  return (
    <div>
      <LifeCareModuleTopBar
        title={tr('Hospital Admin Portal', 'மருத்துவமனை நிர்வாக போர்ட்டல்')}
        subtitle={tr(
          'Live OPD queues, departments & cost estimates',
          'நேரடி OPD வரிசைகள், துறைகள் & கட்டண மதிப்பீடுகள்'
        )}
        onBack={onBack}
      />
      <div className="p-4 sm:p-6 space-y-5">
        <LifeCareCard>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-base">
              {tr('Hospital Configuration', 'மருத்துவமனை அமைப்புகள்')}
            </h2>
            <StatusBadge
              text={
                myHospital?.verified
                  ? tr('Verified', 'சரிபார்க்கப்பட்டது')
                  : tr('Pending Review', 'சரிபார்ப்பு நிலுவையில்')
              }
              tone={myHospital?.verified ? 'SUCCESS' : 'WARNING'}
              showVerifiedIcon={Boolean(myHospital?.verified)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <input
              type="text"
              value={name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              placeholder={tr('Hospital Name', 'மருத்துவமனை பெயர்')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
              placeholder={tr('Address / City', 'முகவரி / நகரம்')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="text"
              value={departments}
              onChange={(e) => setDraft((d) => ({ ...d, departments: e.target.value }))}
              placeholder={tr('Departments (CSV)', 'துறைகள் (CSV)')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2 sm:col-span-2"
            />
          </div>
          <div className="grid grid-cols-3 gap-2.5 text-sm">
            <input
              type="number"
              value={currentToken}
              onChange={(e) => setDraft((d) => ({ ...d, currentToken: e.target.value }))}
              placeholder={tr('Serving #', 'நடப்பு #')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="number"
              value={activeCount}
              onChange={(e) => setDraft((d) => ({ ...d, activeCount: e.target.value }))}
              placeholder={tr('Waiting', 'காத்திருப்பு')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="number"
              value={avgMins}
              onChange={(e) => setDraft((d) => ({ ...d, avgMins: e.target.value }))}
              placeholder={tr('Avg Min', 'சராசரி நிமி')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="number"
              value={consultEst}
              onChange={(e) => setDraft((d) => ({ ...d, consultEst: e.target.value }))}
              placeholder={tr('Consult ₹', 'ஆலோசனை ₹')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="number"
              value={diagEst}
              onChange={(e) => setDraft((d) => ({ ...d, diagEst: e.target.value }))}
              placeholder={tr('Diag ₹', 'பரிசோதனை ₹')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="number"
              value={procEst}
              onChange={(e) => setDraft((d) => ({ ...d, procEst: e.target.value }))}
              placeholder={tr('Proc ₹', 'சிகிச்சை ₹')}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
          </div>
          <input
            type="text"
            value={emergencyPhone}
            onChange={(e) => setDraft((d) => ({ ...d, emergencyPhone: e.target.value }))}
            placeholder={tr('Emergency Desk Phone', 'அவசரப் பிரிவு தொலைபேசி')}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => {
              if (!name.trim() || !location.trim()) return;
              onSaveHospital(
                {
                  name: name.trim(),
                  location: location.trim(),
                  departmentsCsv: departments.trim(),
                  currentTokenNumber: Number(currentToken) || 0,
                  activeQueueCount: Number(activeCount) || 0,
                  avgConsultMinutes: Math.max(1, Number(avgMins) || 10),
                  consultationEstimate: Number(consultEst) || 500,
                  diagnosticEstimate: Number(diagEst) || 1200,
                  procedureEstimate: Number(procEst) || 15000,
                  emergencyPhone: emergencyPhone.trim(),
                },
                myHospital?.id
              );
            }}
            className="w-full rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white py-2.5 text-sm font-semibold"
          >
            {myHospital
              ? tr('Update Hospital Settings', 'மருத்துவமனை அமைப்புகளைப் புதுப்பி')
              : tr('Register Hospital', 'மருத்துவமனையைப் பதிவு செய்')}
          </button>
        </LifeCareCard>

        <div className="space-y-3">
          <h2 className="text-lg font-bold">
            {tr('Live Patient Queue Tokens', 'நேரடி நோயாளர் வரிசை டோக்கன்கள்')}
          </h2>
          {hospitalTokensState.status === 'loading' ? (
            <LoadingCard label={tr('Loading hospital tokens...', 'டோக்கன்கள் ஏற்றப்படுகின்றன...')} />
          ) : hospitalTokensState.status === 'error' ? (
            <SafetyNoticeBanner
              text={
                hospitalTokensState.error ||
                tr('Error loading hospital tokens', 'டோக்கன்களை ஏற்றுவதில் பிழை')
              }
              isUrgent
            />
          ) : hospitalTokensState.data.length === 0 ? (
            <EmptyStateCard
              icon={Building2}
              title={tr('No Active Queue Tokens', 'செயலில் டோக்கன்கள் இல்லை')}
              subtitle={tr(
                'Patient tokens generated for your hospital appear here in token order.',
                'உங்கள் மருத்துவமனைக்காக நோயாளர்கள் உருவாக்கும் டோக்கன்கள் இங்கே வரிசையாகத் தோன்றும்.'
              )}
            />
          ) : (
            hospitalTokensState.data.map((tok) => (
              <LifeCareCard key={tok.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold">
                      {tr('Token', 'டோக்கன்')} #{tok.tokenNumber} &bull; {tok.patientName}
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {tok.department} &bull; {tr('Wait', 'காத்திருப்பு')} ~{tok.estimatedWaitMinutes}m
                    </div>
                  </div>
                  <StatusBadge text={translateStatus(tok.status, isTamil)} tone="INFO" />
                </div>
                {tok.status !== 'COMPLETED' && tok.status !== 'CANCELLED' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateToken(tok.id, 'IN_CONSULTATION', 0)}
                      className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-1.5 text-xs font-semibold"
                    >
                      {tr('Call Next', 'அடுத்தவரை அழை')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateToken(tok.id, 'COMPLETED', 0)}
                      className="rounded-xl bg-[#1677E8] text-white px-3.5 py-1.5 text-xs font-semibold"
                    >
                      {tr('Complete', 'முடிந்தது')}
                    </button>
                  </div>
                )}
              </LifeCareCard>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function PharmacyPortalScreen({
  currentUserId,
  pharmaciesState,
  pharmacyRequestsState,
  onSavePharmacy,
  onUpdateRequestStatus,
  onBack,
}: {
  currentUserId: string;
  pharmaciesState: LiveDataState<PharmacyProfile[]>;
  pharmacyRequestsState: LiveDataState<PharmacyRequest[]>;
  onSavePharmacy: (
    pharmacy: {
      name: string;
      location: string;
      operatingHours: string;
      phone: string;
      catalogSummary: string;
    },
    existingId?: string
  ) => void;
  onUpdateRequestStatus: (id: string, status: string) => void;
  onBack: () => void;
}) {
  const { isTamil, tr } = useI18n();
  const myPharmacy = pharmaciesState.data.find((p) => p.ownerId === currentUserId);
  const [draft, setDraft] = useState<{
    name?: string;
    location?: string;
    hours?: string;
    phone?: string;
    catalog?: string;
  }>({});
  const name = draft.name ?? myPharmacy?.name ?? '';
  const location = draft.location ?? myPharmacy?.location ?? '';
  const hours = draft.hours ?? myPharmacy?.operatingHours ?? '8:00 AM - 10:00 PM';
  const phone = draft.phone ?? myPharmacy?.phone ?? '';
  const catalog = draft.catalog ?? myPharmacy?.catalogSummary ?? '';

  return (
    <div>
      <LifeCareModuleTopBar
        title={tr('Pharmacy Admin Portal', 'மருந்தக நிர்வாக போர்ட்டல்')}
        subtitle={tr(
          'Operating hours, availability verification & Rx orders',
          'வேலை நேரம், இருப்பு சரிபார்ப்பு & Rx ஆர்டர்கள்'
        )}
        onBack={onBack}
      />
      <div className="p-4 sm:p-6 space-y-5">
        <LifeCareCard>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-base">{tr('Pharmacy Profile', 'மருந்தக சுயவிவரம்')}</h2>
            <StatusBadge
              text={
                myPharmacy?.verified
                  ? tr('Verified', 'சரிபார்க்கப்பட்டது')
                  : tr('Pending Review', 'சரிபார்ப்பு நிலுவையில்')
              }
              tone={myPharmacy?.verified ? 'SUCCESS' : 'WARNING'}
              showVerifiedIcon={Boolean(myPharmacy?.verified)}
            />
          </div>
          <div className="space-y-3 text-sm">
            <input
              type="text"
              value={name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              placeholder={tr('Pharmacy Name', 'மருந்தகப் பெயர்')}
              className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
              placeholder={tr('Location / Neighborhood', 'இடம் / பகுதி')}
              className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="text"
              value={hours}
              onChange={(e) => setDraft((d) => ({ ...d, hours: e.target.value }))}
              placeholder={tr('Operating Hours', 'திறந்திருக்கும் நேரம்')}
              className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
              placeholder={tr('Contact Phone', 'தொடர்பு தொலைபேசி')}
              className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="text"
              value={catalog}
              onChange={(e) => setDraft((d) => ({ ...d, catalog: e.target.value }))}
              placeholder={tr('Available Medicine Categories', 'கிடைக்கும் மருந்து வகைகள்')}
              className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!name.trim() || !location.trim()) return;
              onSavePharmacy(
                {
                  name: name.trim(),
                  location: location.trim(),
                  operatingHours: hours.trim() || '8:00 AM - 10:00 PM',
                  phone: phone.trim(),
                  catalogSummary: catalog.trim(),
                },
                myPharmacy?.id
              );
            }}
            className="w-full rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white py-2.5 text-sm font-semibold"
          >
            {myPharmacy
              ? tr('Update Pharmacy Profile', 'மருந்தக சுயவிவரத்தைப் புதுப்பி')
              : tr('Register Pharmacy', 'மருந்தகத்தைப் பதிவு செய்')}
          </button>
        </LifeCareCard>

        <div className="space-y-3">
          <h2 className="text-lg font-bold">
            {tr('Incoming Patient Inquiries & Orders', 'வரும் நோயாளர் விசாரணைகள் & ஆர்டர்கள்')}
          </h2>
          {pharmacyRequestsState.status === 'loading' ? (
            <LoadingCard label={tr('Loading pharmacy orders...', 'ஆர்டர்கள் ஏற்றப்படுகின்றன...')} />
          ) : pharmacyRequestsState.status === 'error' ? (
            <SafetyNoticeBanner
              text={
                pharmacyRequestsState.error ||
                tr('Error loading pharmacy requests', 'கோரிக்கைகளை ஏற்றுவதில் பிழை')
              }
              isUrgent
            />
          ) : pharmacyRequestsState.data.length === 0 ? (
            <EmptyStateCard
              icon={Store}
              title={tr('No Incoming Orders Yet', 'வரும் ஆர்டர்கள் எதுவும் இல்லை')}
              subtitle={tr(
                'Patient availability checks, prescription orders, and refill requests appear here.',
                'நோயாளர்களின் மருந்து இருப்பு சரிபார்ப்புகள், ஆர்டர்கள் மற்றும் மறுநிரப்பல் கோரிக்கைகள் இங்கே தோன்றும்.'
              )}
            />
          ) : (
            pharmacyRequestsState.data.map((req) => (
              <LifeCareCard key={req.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold">
                      {req.medicineQuery} &bull; {req.patientName}
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {tr('Type:', 'வகை:')} {req.requestType}
                    </div>
                    {req.prescriptionNote && (
                      <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {tr('Note:', 'குறிப்பு:')} {req.prescriptionNote}
                      </div>
                    )}
                  </div>
                  <StatusBadge text={translateStatus(req.status, isTamil)} tone="INFO" />
                </div>
                {req.status !== 'FULFILLED' && req.status !== 'CANCELLED' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateRequestStatus(req.id, 'AVAILABLE_VERIFIED')}
                      className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold"
                    >
                      {tr('In Stock', 'கையிருப்பில் உள்ளது')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateRequestStatus(req.id, 'OUT_OF_STOCK')}
                      className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold"
                    >
                      {tr('Out of Stock', 'கையிருப்பு இல்லை')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateRequestStatus(req.id, 'FULFILLED')}
                      className="rounded-xl bg-[#1677E8] text-white px-3 py-1.5 text-xs font-semibold"
                    >
                      {tr('Fulfilled', 'நிறைவேற்றப்பட்டது')}
                    </button>
                  </div>
                )}
              </LifeCareCard>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminPortalScreen({
  isAdminUser,
  doctorsState,
  hospitalsState,
  pharmaciesState,
  adminUsersState,
  adminSosState,
  onVerifyDoctor,
  onVerifyHospital,
  onVerifyPharmacy,
  onVerifyUser,
  onSeedDemo,
  onBack,
}: {
  isAdminUser: boolean;
  doctorsState: LiveDataState<DoctorProfile[]>;
  hospitalsState: LiveDataState<HospitalProfile[]>;
  pharmaciesState: LiveDataState<PharmacyProfile[]>;
  adminUsersState: LiveDataState<UserProfile[]> | null;
  adminSosState: LiveDataState<EmergencyRequest[]> | null;
  onVerifyDoctor: (id: string, verified: boolean) => void;
  onVerifyHospital: (id: string, verified: boolean) => void;
  onVerifyPharmacy: (id: string, verified: boolean) => void;
  onVerifyUser: (id: string, status: VerificationStatus) => void;
  onSeedDemo: () => void;
  onBack: () => void;
}) {
  const { isTamil, tr } = useI18n();
  const [activeTab, setActiveTab] = useState<'PROVIDERS' | 'USERS' | 'SOS'>('PROVIDERS');

  if (!isAdminUser) {
    return (
      <div>
        <LifeCareModuleTopBar
          title={tr('Super Admin Oversight', 'சூப்பர் நிர்வாக மேற்பார்வை')}
          subtitle={tr(
            'Verify doctors, hospitals, pharmacies & monitor SOS',
            'மருத்துவர்கள், மருத்துவமனைகள், மருந்தகங்களை சரிபார்க்க & SOS கண்காணிக்க'
          )}
          onBack={onBack}
        />
        <div className="p-4 sm:p-6">
          <EmptyStateCard
            icon={ShieldCheck}
            title={tr('Super Admin Access Required', 'சூப்பர் நிர்வாகி அனுமதி தேவை')}
            subtitle={tr(
              'Only verified platform administrators can approve credentials or inspect platform-wide SOS monitoring.',
              'சரிபார்க்கப்பட்ட நிர்வாகிகள் மட்டுமே தகுதிகளை அங்கீகரிக்கவோ SOS கண்காணிப்பைப் பார்க்கவோ முடியும்.'
            )}
          />
        </div>
      </div>
    );
  }

  const doctors = doctorsState.data;
  const hospitals = hospitalsState.data;
  const pharmacies = pharmaciesState.data;
  const users = adminUsersState?.data || [];
  const sosLogs = adminSosState?.data || [];

  return (
    <div>
      <LifeCareModuleTopBar
        title={tr('Super Admin Oversight', 'சூப்பர் நிர்வாக மேற்பார்வை')}
        subtitle={tr(
          'Verify doctors, hospitals, pharmacies & monitor SOS',
          'மருத்துவர்கள், மருத்துவமனைகள், மருந்தகங்களை சரிபார்க்க & SOS கண்காணிக்க'
        )}
        onBack={onBack}
      />
      <div className="p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            ['PROVIDERS', tr('Providers', 'சேவையாளர்கள்')],
            ['USERS', `${tr('Users', 'பயனர்கள்')} (${users.length})`],
            ['SOS', `${tr('SOS Monitor', 'SOS கண்காணிப்பு')} (${sosLogs.length})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key as 'PROVIDERS' | 'USERS' | 'SOS')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border ${
                activeTab === key
                  ? 'bg-[#1677E8] text-white border-[#1677E8]'
                  : 'border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {import.meta.env.DEV && (
          <button
            type="button"
            onClick={onSeedDemo}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] py-2 text-xs font-semibold hover:border-[#1677E8]"
          >
            {tr(
              '[DEBUG] Seed Labeled [DEMO] Ecosystem Records',
              '[DEBUG] [DEMO] மாதிரித் தரவுகளைச் சேர்'
            )}
          </button>
        )}

        {activeTab === 'PROVIDERS' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">
              {tr('Doctors', 'மருத்துவர்கள்')} ({doctors.length})
            </h2>
            {doctors.map((doc) => (
              <LifeCareCard key={doc.id}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{doc.name}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {doc.specialty} &bull; {doc.qualification}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onVerifyDoctor(doc.id, !doc.verified)}
                    className="rounded-xl bg-[#1677E8] text-white px-3.5 py-1.5 text-xs font-semibold"
                  >
                    {doc.verified ? tr('Revoke', 'நீக்கு') : tr('Verify', 'சரிபார்')}
                  </button>
                </div>
              </LifeCareCard>
            ))}

            <h2 className="text-lg font-bold">
              {tr('Hospitals', 'மருத்துவமனைகள்')} ({hospitals.length})
            </h2>
            {hospitals.map((h) => (
              <LifeCareCard key={h.id}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{h.name}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{h.location}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onVerifyHospital(h.id, !h.verified)}
                    className="rounded-xl bg-[#1677E8] text-white px-3.5 py-1.5 text-xs font-semibold"
                  >
                    {h.verified ? tr('Revoke', 'நீக்கு') : tr('Verify', 'சரிபார்')}
                  </button>
                </div>
              </LifeCareCard>
            ))}

            <h2 className="text-lg font-bold">
              {tr('Pharmacies', 'மருந்தகங்கள்')} ({pharmacies.length})
            </h2>
            {pharmacies.map((p) => (
              <LifeCareCard key={p.id}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{p.name}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{p.location}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onVerifyPharmacy(p.id, !p.verified)}
                    className="rounded-xl bg-[#1677E8] text-white px-3.5 py-1.5 text-xs font-semibold"
                  >
                    {p.verified ? tr('Revoke', 'நீக்கு') : tr('Verify', 'சரிபார்')}
                  </button>
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}

        {activeTab === 'USERS' && (
          <div className="space-y-3">
            {users.map((u) => (
              <LifeCareCard key={u.id}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-bold">{u.displayName}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {u.email} &bull; {u.role}
                    </div>
                    <div className="mt-1">
                      <StatusBadge text={translateStatus(u.verificationStatus, isTamil)} tone="INFO" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onVerifyUser(u.id, VerificationStatus.VERIFIED)}
                      className="rounded-xl bg-[#1677E8] text-white px-3 py-1.5 text-xs font-semibold"
                    >
                      {tr('Verify', 'சரிபார்')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onVerifyUser(u.id, VerificationStatus.REJECTED)}
                      className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold"
                    >
                      {tr('Reject', 'நிராகரி')}
                    </button>
                  </div>
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}

        {activeTab === 'SOS' && (
          <div className="space-y-3">
            {sosLogs.map((sos) => (
              <LifeCareCard key={sos.id}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{sos.userName}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {sos.locationLabel} &bull; {tr('Blood:', 'ரத்த வகை:')}{' '}
                      {sos.bloodGroup || 'N/A'}
                    </div>
                  </div>
                  <StatusBadge
                    text={translateStatus(sos.status, isTamil)}
                    tone={sos.status === 'ACTIVE' ? 'EMERGENCY' : 'SUCCESS'}
                  />
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
