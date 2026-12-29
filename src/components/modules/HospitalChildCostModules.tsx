import { useMemo, useState } from 'react';
import {
  Baby,
  Building2,
  Download,
  PhoneCall,
  Plus,
  Search,
  Store,
  Wallet,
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
} from '../CommonComponents';
import { type LiveDataState } from '../../services/patientCareService';
import {
  type ChildProfile,
  type HealthcareExpense,
  type HospitalProfile,
  type PharmacyProfile,
  type PharmacyRequest,
  type QueueToken,
} from '../../types/models';

// ---------------------------------------------------------------------------
// Module 12: Hospital Queue Manager
// ---------------------------------------------------------------------------
export function HospitalQueueModuleScreen({
  hospitalsState,
  tokensState,
  onGenerateToken,
  onCancelToken,
  onBack,
}: {
  hospitalsState: LiveDataState<HospitalProfile[]>;
  tokensState: LiveDataState<QueueToken[]>;
  onGenerateToken: (hospital: HospitalProfile, department: string) => Promise<void>;
  onCancelToken: (id: string) => Promise<void>;
  onBack: () => void;
}) {
  const [tokenTarget, setTokenTarget] = useState<HospitalProfile | null>(null);
  const [selectedDept, setSelectedDept] = useState('General Medicine');

  return (
    <div>
      <LifeCareModuleTopBar
        title="Hospital OPD Queue"
        subtitle="Live wait estimates & digital token generation"
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <div className="space-y-2.5">
          <h2 className="text-lg font-bold">Your Queue Tokens</h2>
          {tokensState.status === 'loading' ? (
            <LoadingCard label="Loading queue tokens..." />
          ) : tokensState.data.length === 0 ? (
            <LifeCareCard>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
                No active queue tokens. Select a hospital below to reserve an OPD token.
              </p>
            </LifeCareCard>
          ) : (
            tokensState.data.map((tok) => (
              <LifeCareCard key={tok.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-base">
                      Token #{tok.tokenNumber} &bull; {tok.hospitalName}
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {tok.department} &bull; Est wait ~{tok.estimatedWaitMinutes} mins
                    </div>
                  </div>
                  <StatusBadge
                    text={tok.status}
                    tone={
                      tok.status === 'CANCELLED'
                        ? 'EMERGENCY'
                        : tok.status === 'COMPLETED'
                          ? 'SUCCESS'
                          : 'INFO'
                    }
                  />
                </div>
                {tok.status !== 'CANCELLED' && tok.status !== 'COMPLETED' && (
                  <button
                    type="button"
                    onClick={() => void onCancelToken(tok.id)}
                    className="rounded-xl border border-[#DC3545]/40 text-[#DC3545] px-3 py-1.5 text-xs font-semibold"
                  >
                    Cancel Token
                  </button>
                )}
              </LifeCareCard>
            ))
          )}
        </div>

        <div className="space-y-2.5">
          <h2 className="text-lg font-bold">Registered Hospitals</h2>
          {hospitalsState.status === 'loading' ? (
            <LoadingCard label="Loading hospitals..." />
          ) : hospitalsState.data.length === 0 ? (
            <EmptyStateCard
              icon={Building2}
              title="No Hospitals Registered"
              subtitle="Hospital Admins can register in the Hospital Portal, or seed Demo data from Profile."
            />
          ) : (
            hospitalsState.data.map((h) => (
              <LifeCareCard key={h.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-base">{h.name}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {h.location} &bull; Serving #{h.currentTokenNumber} &bull; Est wait ~
                      {h.activeQueueCount * h.avgConsultMinutes} min
                    </div>
                  </div>
                  <StatusBadge
                    text={h.verified ? 'Verified' : 'Pending'}
                    tone={h.verified ? 'SUCCESS' : 'WARNING'}
                    showVerifiedIcon={h.verified}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Depts: {h.departmentsCsv}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const first = h.departmentsCsv.split(',')[0]?.trim() || 'General Medicine';
                      setSelectedDept(first);
                      setTokenTarget(h);
                    }}
                    className="rounded-xl bg-[#1677E8] text-white px-3.5 py-2 text-xs font-semibold"
                  >
                    Get Queue Token
                  </button>
                </div>
              </LifeCareCard>
            ))
          )}
        </div>
      </div>

      <Modal
        open={Boolean(tokenTarget)}
        title={`Get Queue Token (${tokenTarget?.name || ''})`}
        onClose={() => setTokenTarget(null)}
      >
        {tokenTarget && (
          <div className="space-y-4 text-sm">
            <div>
              <div className="text-xs font-semibold mb-1.5">Select Department</div>
              <div className="flex flex-wrap gap-2">
                {(tokenTarget.departmentsCsv || 'General Medicine,Pediatrics,Cardiology')
                  .split(',')
                  .map((d) => d.trim())
                  .filter(Boolean)
                  .map((dept) => (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => setSelectedDept(dept)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                        selectedDept === dept
                          ? 'bg-[#1677E8] text-white border-[#1677E8]'
                          : 'border-[#CBD5E1] dark:border-[#334155]'
                      }`}
                    >
                      {dept}
                    </button>
                  ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTokenTarget(null)}
                className="px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onGenerateToken(tokenTarget, selectedDept);
                  setTokenTarget(null);
                }}
                className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
              >
                Generate Token
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module 13: Pharmacy & Medicine Availability Finder
// ---------------------------------------------------------------------------
export function PharmacyFinderModuleScreen({
  pharmaciesState,
  requestsState,
  onCreateRequest,
  onBack,
}: {
  pharmaciesState: LiveDataState<PharmacyProfile[]>;
  requestsState: LiveDataState<PharmacyRequest[]>;
  onCreateRequest: (params: {
    pharmacy: PharmacyProfile;
    medicineQuery: string;
    requestType: string;
    prescriptionNote: string;
  }) => Promise<void>;
  onBack: () => void;
}) {
  const [search, setSearch] = useState('');
  const [requestTarget, setRequestTarget] = useState<PharmacyProfile | null>(null);
  const [medicineQuery, setMedicineQuery] = useState('');
  const [requestType, setRequestType] = useState('AVAILABILITY_CHECK');
  const [prescriptionNote, setPrescriptionNote] = useState('');

  const q = search.trim().toLowerCase();
  const filteredPharmacies = pharmaciesState.data.filter(
    (p) =>
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      p.catalogSummary.toLowerCase().includes(q)
  );

  return (
    <div>
      <LifeCareModuleTopBar
        title="Pharmacy & Medicine Finder"
        subtitle="Verify live stock, upload Rx & request refills"
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner text="Medicine stock availability is verified directly by the pharmacy upon your inquiry — LifeCare never displays unverified real-time inventory claims." />

        <div className="relative">
          <Search className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pharmacy name, neighborhood, or medicine category..."
            className="w-full rounded-xl bg-white dark:bg-[#131F33] border border-[#CBD5E1] dark:border-[#334155] pl-10 pr-4 py-2.5 text-sm"
          />
        </div>

        <div className="space-y-2.5">
          <h2 className="text-lg font-bold">Nearby Pharmacies</h2>
          {pharmaciesState.status === 'loading' ? (
            <LoadingCard label="Loading pharmacies..." />
          ) : filteredPharmacies.length === 0 ? (
            <EmptyStateCard
              icon={Store}
              title="No Pharmacies Registered"
              subtitle="Pharmacies can register in Pharmacy Portal, or seed Demo data from Profile."
            />
          ) : (
            filteredPharmacies.map((p) => (
              <LifeCareCard key={p.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-base">{p.name}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {p.location} &bull; {p.operatingHours}
                    </div>
                    {p.catalogSummary && (
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                        {p.catalogSummary}
                      </p>
                    )}
                  </div>
                  <StatusBadge
                    text={p.verified ? 'Verified' : 'Pending'}
                    tone={p.verified ? 'SUCCESS' : 'WARNING'}
                    showVerifiedIcon={p.verified}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {p.phone && (
                    <a
                      href={`tel:${p.phone}`}
                      className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      <span>Call</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setRequestTarget(p)}
                    className="rounded-xl bg-[#1677E8] text-white px-3.5 py-1.5 text-xs font-semibold"
                  >
                    Check Stock / Refill
                  </button>
                </div>
              </LifeCareCard>
            ))
          )}
        </div>

        {requestsState.data.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-lg font-bold">Your Pharmacy Requests</h2>
            {requestsState.data.map((r) => (
              <LifeCareCard key={r.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm">
                      {r.medicineQuery} &bull; {r.pharmacyName}
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Type: {r.requestType}
                    </div>
                  </div>
                  <StatusBadge
                    text={r.status}
                    tone={
                      r.status === 'AVAILABLE_VERIFIED' || r.status === 'FULFILLED'
                        ? 'SUCCESS'
                        : r.status === 'OUT_OF_STOCK'
                          ? 'EMERGENCY'
                          : 'INFO'
                    }
                  />
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(requestTarget)}
        title={`Inquiry: ${requestTarget?.name || ''}`}
        onClose={() => setRequestTarget(null)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!requestTarget || !medicineQuery.trim()) return;
            await onCreateRequest({
              pharmacy: requestTarget,
              medicineQuery: medicineQuery.trim(),
              requestType,
              prescriptionNote: prescriptionNote.trim(),
            });
            setMedicineQuery('');
            setPrescriptionNote('');
            setRequestTarget(null);
          }}
          className="space-y-3 text-sm"
        >
          <select
            value={requestType}
            onChange={(e) => setRequestType(e.target.value)}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          >
            <option value="AVAILABILITY_CHECK">Check Medicine Availability</option>
            <option value="ORDER">Prescription Order</option>
            <option value="REFILL">Chronic Refill Request</option>
          </select>
          <input
            type="text"
            value={medicineQuery}
            onChange={(e) => setMedicineQuery(e.target.value)}
            placeholder="Medicine Name & Strength"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <textarea
            rows={2}
            value={prescriptionNote}
            onChange={(e) => setPrescriptionNote(e.target.value)}
            placeholder="Doctor prescription note or quantity..."
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] p-3"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRequestTarget(null)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Send Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module 14: Child Vaccination & Immunization Tracker
// ---------------------------------------------------------------------------
const STANDARD_IMMUNIZATION_SCHEDULE = [
  'Birth: BCG, OPV-0, Hep-B',
  '6 Weeks: Pentavalent-1, OPV-1, Rotavirus-1',
  '10 Weeks: Pentavalent-2, OPV-2, Rotavirus-2',
  '14 Weeks: Pentavalent-3, OPV-3, IPV-2',
  '9 Months: MR-1, JE-1, Vitamin A',
  '16-24 Months: DPT Booster-1, MR-2',
  '5 Years: DPT Booster-2',
];

export function ChildVaccineModuleScreen({
  childrenState,
  onAddChild,
  onUpdateChildVaccines,
  onBookPediatrician,
  onBack,
}: {
  childrenState: LiveDataState<ChildProfile[]>;
  onAddChild: (c: { childName: string; dateOfBirth: string; countryCode: string }) => Promise<void>;
  onUpdateChildVaccines: (
    childId: string,
    completedCsv: string,
    certNotes: string
  ) => Promise<void>;
  onBookPediatrician: () => void;
  onBack: () => void;
}) {
  const [showAddChild, setShowAddChild] = useState(false);
  const [childName, setChildName] = useState('');
  const [dob, setDob] = useState('2025-01-15');
  const [countryCode, setCountryCode] = useState('IN');
  const [certTarget, setCertTarget] = useState<ChildProfile | null>(null);
  const [certNote, setCertNote] = useState('');

  const toggleVaccine = async (child: ChildProfile, milestone: string) => {
    const existing = child.completedVaccinesCsv
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    const updated = existing.includes(milestone)
      ? existing.filter((x) => x !== milestone)
      : [...existing, milestone];
    await onUpdateChildVaccines(child.id, updated.join(' | '), child.certificateNotes || '');
  };

  return (
    <div>
      <LifeCareModuleTopBar
        title="Child Immunization Tracker"
        subtitle="Milestones, dose check-offs & certificates"
        onBack={onBack}
        actions={
          <button
            type="button"
            onClick={() => setShowAddChild(true)}
            className="rounded-xl bg-[#1677E8] text-white px-3.5 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1"
          >
            <Plus className="h-4 w-4" />
            <span>Add Child</span>
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner text="Schedule follows National Immunization Guidelines (UIP/WHO). Always confirm due dates with your pediatrician." />

        <button
          type="button"
          onClick={onBookPediatrician}
          className="w-full rounded-xl border border-[#14B8A6]/40 bg-[#CCFBF1]/45 dark:bg-[#0E4440]/45 py-2.5 text-xs sm:text-sm font-semibold text-[#08423C] dark:text-[#2DD4BF]"
        >
          Book Pediatrician Visit &rarr;
        </button>

        {childrenState.status === 'loading' ? (
          <LoadingCard label="Loading child immunization profiles..." />
        ) : childrenState.data.length === 0 ? (
          <EmptyStateCard
            icon={Baby}
            title="No Child Profile Added"
            subtitle="Add a child profile to check off milestone vaccines and attach certificate notes."
          />
        ) : (
          <div className="space-y-4">
            {childrenState.data.map((child) => {
              const doneList = child.completedVaccinesCsv
                .split('|')
                .map((s) => s.trim())
                .filter(Boolean);
              return (
                <LifeCareCard key={child.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-base">{child.childName}</div>
                      <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        DOB: {child.dateOfBirth} &bull; Schedule: {child.countryCode}
                      </div>
                    </div>
                    <StatusBadge
                      text={`${doneList.length}/${STANDARD_IMMUNIZATION_SCHEDULE.length} Done`}
                      tone="SUCCESS"
                    />
                  </div>

                  <div className="space-y-1.5">
                    {STANDARD_IMMUNIZATION_SCHEDULE.map((milestone) => {
                      const isDone = doneList.includes(milestone);
                      return (
                        <button
                          key={milestone}
                          type="button"
                          onClick={() => void toggleVaccine(child, milestone)}
                          className={`w-full text-left rounded-xl px-3 py-2 text-xs font-medium border flex items-center justify-between gap-2 ${
                            isDone
                              ? 'bg-[#DCFCE7]/70 dark:bg-emerald-950/50 border-[#16A34A]/40 text-[#15803D] dark:text-emerald-300'
                              : 'border-[#CBD5E1]/70 dark:border-[#334155]'
                          }`}
                        >
                          <span>{milestone}</span>
                          <span className="font-bold">{isDone ? 'Completed' : 'Tap Done'}</span>
                        </button>
                      );
                    })}
                  </div>

                  {child.certificateNotes && (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Certificates: {child.certificateNotes}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setCertNote(child.certificateNotes || '');
                      setCertTarget(child);
                    }}
                    className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-1.5 text-xs font-semibold"
                  >
                    Update Certificate Note
                  </button>
                </LifeCareCard>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={showAddChild} title="Add Child Profile" onClose={() => setShowAddChild(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!childName.trim()) return;
            await onAddChild({
              childName: childName.trim(),
              dateOfBirth: dob,
              countryCode,
            });
            setChildName('');
            setShowAddChild(false);
          }}
          className="space-y-3 text-sm"
        >
          <input
            type="text"
            value={childName}
            onChange={(e) => setChildName(e.target.value)}
            placeholder="Child Full Name"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          >
            <option value="IN">India (UIP / IAP)</option>
            <option value="GLOBAL">WHO Global Schedule</option>
          </select>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddChild(false)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Add Profile
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(certTarget)}
        title={`Certificate Note (${certTarget?.childName || ''})`}
        onClose={() => setCertTarget(null)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!certTarget) return;
            await onUpdateChildVaccines(
              certTarget.id,
              certTarget.completedVaccinesCsv,
              certNote.trim()
            );
            setCertTarget(null);
          }}
          className="space-y-3 text-sm"
        >
          <label className="block rounded-xl border border-dashed border-[#1677E8]/50 p-2.5 text-center text-xs cursor-pointer">
            <span className="font-semibold text-[#1677E8]">Attach Certificate Filename Reference</span>
            <input
              type="file"
              accept="application/pdf,image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setCertNote((prev) => (prev ? `${prev}; ${f.name}` : `File: ${f.name}`));
                }
              }}
              className="hidden"
            />
          </label>
          <textarea
            rows={3}
            value={certNote}
            onChange={(e) => setCertNote(e.target.value)}
            placeholder="Clinic stamp, batch number, or file reference..."
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] p-3"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCertTarget(null)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Save Note
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module 15: Treatment Cost Estimator & Expense Tracker
// ---------------------------------------------------------------------------
export function CostEstimatorModuleScreen({
  hospitalsState,
  expensesState,
  onAddExpense,
  onBack,
}: {
  hospitalsState: LiveDataState<HospitalProfile[]>;
  expensesState: LiveDataState<HealthcareExpense[]>;
  onAddExpense: (exp: {
    title: string;
    category: string;
    estimatedAmount: number;
    actualAmount: number;
    insuranceProvider: string;
    hospitalName: string;
  }) => Promise<void>;
  onBack: () => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState('CONSULTATION');
  const [insuranceInput, setInsuranceInput] = useState('');
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  const [title, setTitle] = useState('');
  const [expCategory, setExpCategory] = useState('CONSULTATION');
  const [estimated, setEstimated] = useState('500');
  const [actual, setActual] = useState('500');
  const [hospitalName, setHospitalName] = useState('');

  const totalActual = useMemo(
    () => expensesState.data.reduce((sum, e) => sum + (e.actualAmount || 0), 0),
    [expensesState.data]
  );

  const exportExpensesTxt = () => {
    const lines = [
      'LifeCare Personal Healthcare Expense Summary',
      DISCLAIMERS.COST_ESTIMATE,
      `Total Logged Actual Spend: ₹${Math.round(totalActual)}`,
      '',
      ...expensesState.data.map(
        (e) =>
          `- ${e.title} (${e.category}) | Est: ₹${e.estimatedAmount} | Actual: ₹${e.actualAmount} | ${e.hospitalName || 'N/A'}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lifecare-expense-summary.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <LifeCareModuleTopBar
        title="Cost Estimator & Expenses"
        subtitle="Indicative hospital comparison & medical budget"
        onBack={onBack}
        actions={
          <button
            type="button"
            onClick={() => setShowExpenseModal(true)}
            className="rounded-xl bg-[#1677E8] text-white px-3.5 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1"
          >
            <Plus className="h-4 w-4" />
            <span>Log</span>
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner text={DISCLAIMERS.COST_ESTIMATE} />

        {/* Indicative Estimator */}
        <LifeCareCard>
          <h2 className="font-bold text-base">Indicative Hospital Estimate Comparison</h2>
          <div className="flex flex-wrap gap-1.5">
            {['CONSULTATION', 'DIAGNOSTIC', 'PROCEDURE'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                  selectedCategory === cat
                    ? 'bg-[#1677E8] text-white border-[#1677E8]'
                    : 'border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={insuranceInput}
            onChange={(e) => setInsuranceInput(e.target.value)}
            placeholder="Insurance Provider Note (optional, e.g., Star Health)"
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2 text-sm"
          />

          {hospitalsState.data.length === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              No registered hospitals to compare yet.
            </p>
          ) : (
            <div className="divide-y divide-[#EAF0F8] dark:divide-[#1E2D45]">
              {hospitalsState.data.map((h) => {
                const est =
                  selectedCategory === 'CONSULTATION'
                    ? h.consultationEstimate
                    : selectedCategory === 'DIAGNOSTIC'
                      ? h.diagnosticEstimate
                      : h.procedureEstimate;
                return (
                  <div key={h.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm">{h.name}</div>
                      <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {h.location}
                        {insuranceInput ? ` • Note: ${insuranceInput}` : ''}
                      </div>
                    </div>
                    <div className="font-bold text-sm text-[#1677E8] tabular-nums">
                      ~₹{Math.round(est)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </LifeCareCard>

        {/* Personal Expenses */}
        <LifeCareCard className="bg-[#DCEBFF]/50 dark:bg-[#123769]/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                Logged Healthcare Spend
              </div>
              <div className="text-2xl font-extrabold tabular-nums">
                ₹{Math.round(totalActual)}
              </div>
            </div>
            <button
              type="button"
              onClick={exportExpensesTxt}
              className="rounded-xl bg-white dark:bg-[#131F33] border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-xs font-semibold inline-flex items-center gap-1"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Summary</span>
            </button>
          </div>
        </LifeCareCard>

        {expensesState.status === 'loading' ? (
          <LoadingCard label="Loading expenses..." />
        ) : expensesState.data.length === 0 ? (
          <EmptyStateCard
            icon={Wallet}
            title="No Expenses Logged"
            subtitle="Track doctor consultations, lab diagnostics, pharmacy bills, and insurance claims."
          />
        ) : (
          <div className="space-y-2.5">
            {expensesState.data.map((exp) => (
              <LifeCareCard key={exp.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm">{exp.title}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {exp.category}
                      {exp.hospitalName ? ` • ${exp.hospitalName}` : ''}
                      {exp.insuranceProvider ? ` • Ins: ${exp.insuranceProvider}` : ''}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-sm tabular-nums">
                      ₹{Math.round(exp.actualAmount)}
                    </div>
                    <div className="text-[11px] text-[#64748B] tabular-nums">
                      Est: ₹{Math.round(exp.estimatedAmount)}
                    </div>
                  </div>
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={showExpenseModal}
        title="Log Healthcare Expense"
        onClose={() => setShowExpenseModal(false)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!title.trim()) return;
            await onAddExpense({
              title: title.trim(),
              category: expCategory,
              estimatedAmount: Number(estimated) || 0,
              actualAmount: Number(actual) || 0,
              insuranceProvider: insuranceInput.trim(),
              hospitalName: hospitalName.trim(),
            });
            setTitle('');
            setHospitalName('');
            setShowExpenseModal(false);
          }}
          className="space-y-3 text-sm"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Expense Title (e.g., Cardiology OPD)"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <select
            value={expCategory}
            onChange={(e) => setExpCategory(e.target.value)}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          >
            <option value="CONSULTATION">Consultation</option>
            <option value="DIAGNOSTIC">Diagnostic / Lab</option>
            <option value="PROCEDURE">Procedure</option>
            <option value="PHARMACY">Pharmacy</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              value={estimated}
              onChange={(e) => setEstimated(e.target.value)}
              placeholder="Estimated ₹"
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <input
              type="number"
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              placeholder="Actual Paid ₹"
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
          </div>
          <input
            type="text"
            value={hospitalName}
            onChange={(e) => setHospitalName(e.target.value)}
            placeholder="Hospital / Clinic / Pharmacy Name"
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowExpenseModal(false)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Save Expense
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
