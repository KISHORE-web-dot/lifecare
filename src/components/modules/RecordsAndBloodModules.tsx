import { useMemo, useState } from 'react';
import {
  Droplets,
  FileHeart,
  HeartHandshake,
  PhoneCall,
  Plus,
  Search,
  Share2,
  ShieldAlert,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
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
  type BloodDonor,
  type BloodRequest,
  type CaregiverLink,
  type CycleLog,
  type MedicalRecord,
  RECORD_CATEGORY_META,
  RecordCategory,
  type UserProfile,
} from '../../types/models';

// ---------------------------------------------------------------------------
// Module 7: Digital Medical Records Vault
// ---------------------------------------------------------------------------
export function MedicalRecordsModuleScreen({
  recordsState,
  onAddRecord,
  onUpdateSharing,
  onDeleteRecord,
  onBack,
}: {
  recordsState: LiveDataState<MedicalRecord[]>;
  onAddRecord: (record: {
    title: string;
    category: string;
    fileFormat: string;
    summary: string;
    recordDate: string;
  }) => Promise<void>;
  onUpdateSharing: (id: string, doctorNames: string, incrementAccess: boolean) => Promise<void>;
  onDeleteRecord: (id: string) => Promise<void>;
  onBack: () => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [shareTarget, setShareTarget] = useState<MedicalRecord | null>(null);
  const [doctorShareInput, setDoctorShareInput] = useState('');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RecordCategory>(RecordCategory.LAB_REPORT);
  const [fileFormat, setFileFormat] = useState('PDF');
  const [recordDate, setRecordDate] = useState('2026-12-01');
  const [summary, setSummary] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recordsState.data.filter((r) => {
      const catOk = selectedCategory === 'ALL' || r.category === selectedCategory;
      const qOk =
        !q || r.title.toLowerCase().includes(q) || r.summary.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [recordsState.data, search, selectedCategory]);

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!title.trim()) {
      setTitle(f.name.replace(/\.[^/.]+$/, ''));
    }
    const ext = f.name.split('.').pop()?.toUpperCase() || '';
    if (['PDF', 'JPG', 'JPEG', 'PNG'].includes(ext)) {
      setFileFormat(ext);
    }
  };

  return (
    <div>
      <LifeCareModuleTopBar
        title="Digital Medical Records"
        subtitle="Consent-based doctor sharing & vault"
        onBack={onBack}
        actions={
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="rounded-xl bg-[#1677E8] text-white px-3.5 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1"
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-4">
        <div className="relative">
          <Search className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prescriptions, lab reports, scans..."
            className="w-full rounded-xl bg-white dark:bg-[#131F33] border border-[#CBD5E1] dark:border-[#334155] pl-10 pr-4 py-2.5 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              selectedCategory === 'ALL'
                ? 'bg-[#1677E8] text-white border-[#1677E8]'
                : 'border-[#CBD5E1] dark:border-[#334155]'
            }`}
          >
            All
          </button>
          {Object.values(RecordCategory).map((cat) => (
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
              {RECORD_CATEGORY_META[cat]}
            </button>
          ))}
        </div>

        {recordsState.status === 'loading' ? (
          <LoadingCard label="Loading medical records..." />
        ) : filtered.length === 0 ? (
          <EmptyStateCard
            icon={FileHeart}
            title="Your Medical Vault is Empty"
            subtitle="Store prescriptions, lab reports, scans, or discharge summaries and share selectively with your doctor."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((rec) => (
              <LifeCareCard key={rec.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-base">{rec.title}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {RECORD_CATEGORY_META[rec.category as RecordCategory] || rec.category} &bull;{' '}
                      {rec.fileFormat} &bull; {rec.recordDate}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteRecord(rec.id)}
                    aria-label={`Delete ${rec.title}`}
                    className="h-8 w-8 rounded-lg text-[#DC3545] hover:bg-[#FEE2E2] flex items-center justify-center"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {rec.summary && (
                  <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
                    {rec.summary}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {rec.sharedDoctorNames ? (
                      <StatusBadge text={`Shared: ${rec.sharedDoctorNames}`} tone="TEAL" />
                    ) : (
                      <StatusBadge text="Private Vault" tone="INFO" />
                    )}
                    <StatusBadge text={`${rec.accessCount} share log(s)`} tone="INFO" />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDoctorShareInput(rec.sharedDoctorNames || '');
                        setShareTarget(rec);
                      }}
                      className="rounded-xl bg-[#1677E8] text-white px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>Share</span>
                    </button>
                    {rec.sharedDoctorNames && (
                      <button
                        type="button"
                        onClick={() => void onUpdateSharing(rec.id, '', false)}
                        className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}
      </div>

      <Modal open={showAddModal} title="Add Medical Record" onClose={() => setShowAddModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!title.trim()) return;
            await onAddRecord({
              title: title.trim(),
              category,
              fileFormat,
              summary: summary.trim(),
              recordDate: recordDate.trim() || '2026-12-01',
            });
            setTitle('');
            setSummary('');
            setShowAddModal(false);
          }}
          className="space-y-3 text-sm"
        >
          <label className="block rounded-xl border border-dashed border-[#1677E8]/50 p-3 text-center text-xs cursor-pointer hover:bg-[#DCEBFF]/30">
            <span className="font-semibold text-[#1677E8]">Select PDF / Image File (optional)</span>
            <input
              type="file"
              accept="application/pdf,image/*"
              onChange={handleFilePicked}
              className="hidden"
            />
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document Title (e.g., Complete Blood Count)"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as RecordCategory)}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            >
              {Object.values(RecordCategory).map((c) => (
                <option key={c} value={c}>
                  {RECORD_CATEGORY_META[c]}
                </option>
              ))}
            </select>
            <select
              value={fileFormat}
              onChange={(e) => setFileFormat(e.target.value)}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            >
              <option value="PDF">PDF</option>
              <option value="JPG">JPG</option>
              <option value="PNG">PNG</option>
            </select>
          </div>
          <input
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <textarea
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Key findings or doctor notes..."
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] p-3"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Save Record
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(shareTarget)}
        title={`Share "${shareTarget?.title || ''}"`}
        onClose={() => setShareTarget(null)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!shareTarget || !doctorShareInput.trim()) return;
            await onUpdateSharing(shareTarget.id, doctorShareInput.trim(), true);
            setShareTarget(null);
          }}
          className="space-y-3 text-sm"
        >
          <input
            type="text"
            value={doctorShareInput}
            onChange={(e) => setDoctorShareInput(e.target.value)}
            placeholder="Authorized Doctor Name(s)"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShareTarget(null)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Authorize Sharing
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module 8: Blood Donor & Emergency Request Network
// ---------------------------------------------------------------------------
export function BloodDonorModuleScreen({
  currentUserId,
  profile,
  donorsState,
  requestsState,
  onSaveDonor,
  onCreateRequest,
  onConsentRequest,
  onUpdateRequestStatus,
  onBack,
}: {
  currentUserId: string;
  profile: UserProfile | null;
  donorsState: LiveDataState<BloodDonor[]>;
  requestsState: LiveDataState<BloodRequest[]>;
  onSaveDonor: (
    donor: {
      displayName: string;
      bloodGroup: string;
      city: string;
      available: boolean;
      donationCount: number;
      eligibleConfirmed: boolean;
    },
    existingId?: string
  ) => Promise<void>;
  onCreateRequest: (req: {
    requesterName: string;
    bloodGroup: string;
    city: string;
    hospitalName: string;
    urgency: string;
  }) => Promise<void>;
  onConsentRequest: (id: string, contactNote: string) => Promise<void>;
  onUpdateRequestStatus: (id: string, status: string) => Promise<void>;
  onBack: () => void;
}) {
  const myDonor = donorsState.data.find((d) => d.userId === currentUserId);
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [cityFilter, setCityFilter] = useState('');

  const [showDonorModal, setShowDonorModal] = useState(false);
  const [donorGroup, setDonorGroup] = useState(myDonor?.bloodGroup || profile?.bloodGroup || 'O+');
  const [donorCity, setDonorCity] = useState(myDonor?.city || '');
  const [donorAvail, setDonorAvail] = useState(myDonor?.available ?? true);
  const [donorEligible, setDonorEligible] = useState(myDonor?.eligibleConfirmed ?? true);

  const [showReqModal, setShowReqModal] = useState(false);
  const [reqGroup, setReqGroup] = useState('O+');
  const [reqCity, setReqCity] = useState('');
  const [reqHospital, setReqHospital] = useState('');
  const [reqUrgency, setReqUrgency] = useState('URGENT');

  const [consentTarget, setConsentTarget] = useState<BloodRequest | null>(null);
  const [consentNote, setConsentNote] = useState('');

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const cLower = cityFilter.trim().toLowerCase();

  const filteredRequests = requestsState.data.filter(
    (r) =>
      (groupFilter === 'ALL' || r.bloodGroup === groupFilter) &&
      (!cLower || r.city.toLowerCase().includes(cLower))
  );
  const filteredDonors = donorsState.data.filter(
    (d) =>
      (groupFilter === 'ALL' || d.bloodGroup === groupFilter) &&
      (!cLower || d.city.toLowerCase().includes(cLower))
  );

  return (
    <div>
      <LifeCareModuleTopBar
        title="Blood Donor Network"
        subtitle="Consent-based donor directory & urgent blood alerts"
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner text="Voluntary donors share contact details only upon explicit consent for a request. Confirm medical eligibility & hospital blood bank screening before donating." />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setShowDonorModal(true)}
            className="rounded-xl bg-[#1677E8] text-white py-2.5 px-4 text-xs sm:text-sm font-semibold"
          >
            {myDonor ? 'Update My Donor Status' : 'Register as Blood Donor'}
          </button>
          <button
            type="button"
            onClick={() => setShowReqModal(true)}
            className="rounded-xl bg-[#DC3545] text-white py-2.5 px-4 text-xs sm:text-sm font-semibold"
          >
            Post Urgent Blood Request
          </button>
        </div>

        {/* Filters */}
        <div className="space-y-2">
          <input
            type="search"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            placeholder="Filter by city..."
            className="w-full rounded-xl bg-white dark:bg-[#131F33] border border-[#CBD5E1] dark:border-[#334155] px-3.5 py-2 text-sm"
          />
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setGroupFilter('ALL')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                groupFilter === 'ALL'
                  ? 'bg-[#DC3545] text-white border-[#DC3545]'
                  : 'border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              All
            </button>
            {bloodGroups.map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => setGroupFilter(bg)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                  groupFilter === bg
                    ? 'bg-[#DC3545] text-white border-[#DC3545]'
                    : 'border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        {/* Requests */}
        <div className="space-y-2.5">
          <h2 className="text-lg font-bold">Active Blood Requests</h2>
          {requestsState.status === 'loading' ? (
            <LoadingCard label="Loading blood requests..." />
          ) : filteredRequests.length === 0 ? (
            <EmptyStateCard
              icon={Droplets}
              title="No Active Blood Requests"
              subtitle="Verified community requests appear here in real time."
            />
          ) : (
            filteredRequests.map((req) => (
              <LifeCareCard key={req.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold">
                      {req.bloodGroup} Needed &bull; {req.hospitalName}
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {req.city} &bull; Requested by {req.requesterName} &bull; {req.urgency}
                    </div>
                  </div>
                  <StatusBadge
                    text={req.status}
                    tone={
                      req.status === 'FULFILLED'
                        ? 'SUCCESS'
                        : req.status === 'DONOR_CONSENTED'
                          ? 'TEAL'
                          : 'EMERGENCY'
                    }
                  />
                </div>
                {req.consentedDonorContact && (
                  <SafetyNoticeBanner text={`Consented Donor Contact: ${req.consentedDonorContact}`} />
                )}
                <div className="flex flex-wrap gap-2">
                  {req.status === 'OPEN' && req.requesterId !== currentUserId && (
                    <button
                      type="button"
                      onClick={() => {
                        setConsentNote(profile?.phone || profile?.email || '');
                        setConsentTarget(req);
                      }}
                      className="rounded-xl bg-[#1677E8] text-white px-3.5 py-1.5 text-xs font-semibold"
                    >
                      Consent &amp; Help
                    </button>
                  )}
                  {req.requesterId === currentUserId && req.status !== 'FULFILLED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void onUpdateRequestStatus(req.id, 'FULFILLED')}
                        className="rounded-xl bg-[#16A34A] text-white px-3 py-1.5 text-xs font-semibold"
                      >
                        Mark Fulfilled
                      </button>
                      <button
                        type="button"
                        onClick={() => void onUpdateRequestStatus(req.id, 'CANCELLED')}
                        className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </LifeCareCard>
            ))
          )}
        </div>

        {/* Donors Directory */}
        <div className="space-y-2.5">
          <h2 className="text-lg font-bold">Registered Voluntary Donors ({filteredDonors.length})</h2>
          {filteredDonors.map((d) => (
            <LifeCareCard key={d.id}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm">{d.displayName}</div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {d.city} &bull; Donations: {d.donationCount}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <StatusBadge text={d.bloodGroup} tone="EMERGENCY" />
                  <StatusBadge
                    text={d.available ? 'Available' : 'Paused'}
                    tone={d.available ? 'SUCCESS' : 'INFO'}
                  />
                </div>
              </div>
            </LifeCareCard>
          ))}
        </div>
      </div>

      {/* Donor Profile Modal */}
      <Modal
        open={showDonorModal}
        title="Volunteer Blood Donor Profile"
        onClose={() => setShowDonorModal(false)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!donorCity.trim()) return;
            await onSaveDonor(
              {
                displayName: profile?.displayName || 'Volunteer Donor',
                bloodGroup: donorGroup,
                city: donorCity.trim(),
                available: donorAvail,
                donationCount: myDonor?.donationCount ?? 0,
                eligibleConfirmed: donorEligible,
              },
              myDonor?.id
            );
            setShowDonorModal(false);
          }}
          className="space-y-3 text-sm"
        >
          <select
            value={donorGroup}
            onChange={(e) => setDonorGroup(e.target.value)}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          >
            {bloodGroups.map((bg) => (
              <option key={bg}>{bg}</option>
            ))}
          </select>
          <input
            type="text"
            value={donorCity}
            onChange={(e) => setDonorCity(e.target.value)}
            placeholder="Your City"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <label className="flex items-center justify-between cursor-pointer">
            <span>Available for donation requests</span>
            <input
              type="checkbox"
              checked={donorAvail}
              onChange={(e) => setDonorAvail(e.target.checked)}
              className="h-5 w-5 accent-[#1677E8]"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Confirm medical eligibility guidelines</span>
            <input
              type="checkbox"
              checked={donorEligible}
              onChange={(e) => setDonorEligible(e.target.checked)}
              className="h-5 w-5 accent-[#1677E8]"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDonorModal(false)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Save Donor Profile
            </button>
          </div>
        </form>
      </Modal>

      {/* Request Modal */}
      <Modal
        open={showReqModal}
        title="Post Urgent Blood Request"
        onClose={() => setShowReqModal(false)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!reqCity.trim() || !reqHospital.trim()) return;
            await onCreateRequest({
              requesterName: profile?.displayName || 'Requester',
              bloodGroup: reqGroup,
              city: reqCity.trim(),
              hospitalName: reqHospital.trim(),
              urgency: reqUrgency,
            });
            setReqCity('');
            setReqHospital('');
            setShowReqModal(false);
          }}
          className="space-y-3 text-sm"
        >
          <div className="grid grid-cols-2 gap-2">
            <select
              value={reqGroup}
              onChange={(e) => setReqGroup(e.target.value)}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            >
              {bloodGroups.map((bg) => (
                <option key={bg}>{bg}</option>
              ))}
            </select>
            <select
              value={reqUrgency}
              onChange={(e) => setReqUrgency(e.target.value)}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            >
              <option value="URGENT">Urgent</option>
              <option value="EMERGENCY">Emergency</option>
              <option value="ROUTINE">Routine / Scheduled</option>
            </select>
          </div>
          <input
            type="text"
            value={reqHospital}
            onChange={(e) => setReqHospital(e.target.value)}
            placeholder="Hospital & Blood Bank Name"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="text"
            value={reqCity}
            onChange={(e) => setReqCity(e.target.value)}
            placeholder="City"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowReqModal(false)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#DC3545] text-white px-4 py-2 font-semibold"
            >
              Publish Request
            </button>
          </div>
        </form>
      </Modal>

      {/* Donor Consent Modal */}
      <Modal
        open={Boolean(consentTarget)}
        title="Consent to Share Contact"
        onClose={() => setConsentTarget(null)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!consentTarget || !consentNote.trim()) return;
            await onConsentRequest(consentTarget.id, consentNote.trim());
            setConsentTarget(null);
          }}
          className="space-y-3 text-sm"
        >
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Enter the phone or preferred contact note you consent to share with{' '}
            {consentTarget?.requesterName}.
          </p>
          <input
            type="text"
            value={consentNote}
            onChange={(e) => setConsentNote(e.target.value)}
            placeholder="Phone or contact instruction"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConsentTarget(null)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Confirm Consent
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module 10: Women's Healthcare & Cycle Companion
// ---------------------------------------------------------------------------
export function WomensHealthModuleScreen({
  cycleLogsState,
  onAddCycleLog,
  onBookObgyn,
  onBack,
}: {
  cycleLogsState: LiveDataState<CycleLog[]>;
  onAddCycleLog: (log: {
    startDate: string;
    cycleLengthDays: number;
    periodDays: number;
    symptoms: string;
    pregnancyWeek: number;
    privateNote: string;
  }) => Promise<void>;
  onBookObgyn: () => void;
  onBack: () => void;
}) {
  const [startDate, setStartDate] = useState('2026-12-01');
  const [cycleDays, setCycleDays] = useState('28');
  const [periodDays, setPeriodDays] = useState('5');
  const [pregnancyWeek, setPregnancyWeek] = useState('0');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [privateNote, setPrivateNote] = useState('');

  const symptomChips = ['Cramps', 'Fatigue', 'Headache', 'Mood Shift', 'Bloating', 'Calm'];
  const toggleSymptom = (s: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  return (
    <div>
      <LifeCareModuleTopBar
        title="Women's Health & Maternity"
        subtitle="Private cycle tracking & maternity milestones"
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner text="All cycle, symptom, and pregnancy logs are strictly private to your account and never shared unless you explicitly choose to." />

        <LifeCareCard>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-base">Log Cycle or Pregnancy Milestone</h2>
            <button
              type="button"
              onClick={onBookObgyn}
              className="text-xs font-semibold text-[#1677E8] hover:underline"
            >
              Book OB/GYN &rarr;
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-sm">
            <div>
              <label className="block text-[11px] font-semibold mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Cycle Days</label>
              <input
                type="number"
                value={cycleDays}
                onChange={(e) => setCycleDays(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Period Days</label>
              <input
                type="number"
                value={periodDays}
                onChange={(e) => setPeriodDays(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Pregnancy Wk</label>
              <input
                type="number"
                value={pregnancyWeek}
                onChange={(e) => setPregnancyWeek(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-2.5 py-2"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {symptomChips.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => toggleSymptom(sym)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold border ${
                  selectedSymptoms.includes(sym)
                    ? 'bg-pink-600 text-white border-pink-600'
                    : 'border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                {sym}
              </button>
            ))}
          </div>

          <textarea
            rows={2}
            value={privateNote}
            onChange={(e) => setPrivateNote(e.target.value)}
            placeholder="Private notes or prenatal supplement reminders..."
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] p-3 text-sm"
          />

          <button
            type="button"
            onClick={async () => {
              await onAddCycleLog({
                startDate,
                cycleLengthDays: Number(cycleDays) || 28,
                periodDays: Number(periodDays) || 5,
                symptoms: selectedSymptoms.join(', '),
                pregnancyWeek: Number(pregnancyWeek) || 0,
                privateNote: privateNote.trim(),
              });
              setPrivateNote('');
            }}
            className="w-full rounded-xl bg-pink-600 hover:bg-pink-700 text-white py-2.5 text-sm font-semibold"
          >
            Save Private Log
          </button>
        </LifeCareCard>

        {cycleLogsState.status === 'loading' ? (
          <LoadingCard label="Loading private cycle logs..." />
        ) : cycleLogsState.data.length === 0 ? (
          <EmptyStateCard
            icon={HeartHandshake}
            title="No Cycle Logs Yet"
            subtitle="Save your cycle or prenatal week above to track patterns privately."
          />
        ) : (
          <div className="space-y-2.5">
            {cycleLogsState.data.map((c) => (
              <LifeCareCard key={c.id}>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm">Start: {c.startDate}</div>
                  <div className="flex gap-1.5">
                    <StatusBadge text={`${c.cycleLengthDays}d cycle`} tone="TEAL" />
                    {c.pregnancyWeek > 0 && (
                      <StatusBadge text={`Week ${c.pregnancyWeek}`} tone="INFO" />
                    )}
                  </div>
                </div>
                {c.symptoms && (
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Symptoms: {c.symptoms}
                  </p>
                )}
                {c.privateNote && (
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{c.privateNote}</p>
                )}
              </LifeCareCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module 11: Elderly Care & Caregiver Support
// ---------------------------------------------------------------------------
export function ElderlyCareModuleScreen({
  elderlyMode,
  caregiverLinksState,
  onToggleElderlyMode,
  onAddCaregiverLink,
  onUpdateWellness,
  onOpenMedicines,
  onOpenSos,
  onBack,
}: {
  elderlyMode: boolean;
  caregiverLinksState: LiveDataState<CaregiverLink[]>;
  onToggleElderlyMode: (val: boolean) => void;
  onAddCaregiverLink: (link: {
    elderlyName: string;
    caregiverName: string;
    caregiverEmail: string;
    relationship: string;
  }) => Promise<void>;
  onUpdateWellness: (id: string, status: string) => Promise<void>;
  onOpenMedicines: () => void;
  onOpenSos: () => void;
  onBack: () => void;
}) {
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [elderlyName, setElderlyName] = useState('');
  const [caregiverName, setCaregiverName] = useState('');
  const [caregiverEmail, setCaregiverEmail] = useState('');
  const [relationship, setRelationship] = useState('Family Caregiver');

  return (
    <div>
      <LifeCareModuleTopBar
        title="Elderly & Caregiver Support"
        subtitle="Easy-read accessibility, daily check-ins & SOS alerts"
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <LifeCareCard>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="font-bold text-base">Elderly Easy-Read Mode</div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Enlarge buttons, labels, and contrast across LifeCare
              </div>
            </div>
            <input
              type="checkbox"
              checked={elderlyMode}
              onChange={(e) => onToggleElderlyMode(e.target.checked)}
              className="h-6 w-6 accent-[#1677E8]"
            />
          </label>
        </LifeCareCard>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenMedicines}
            className="rounded-2xl bg-[#1677E8] hover:bg-[#0E56B3] text-white p-4 font-bold text-base text-left"
          >
            Open Daily Medicines
          </button>
          <button
            type="button"
            onClick={onOpenSos}
            className="rounded-2xl bg-[#DC3545] hover:bg-red-700 text-white p-4 font-bold text-base text-left flex items-center gap-2"
          >
            <ShieldAlert className="h-5 w-5" />
            <span>Emergency SOS</span>
          </button>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Family Caregiver Check-Ins</h2>
          <button
            type="button"
            onClick={() => setShowLinkModal(true)}
            className="rounded-xl bg-[#1677E8] text-white px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="h-4 w-4" />
            <span>Link Caregiver</span>
          </button>
        </div>

        {caregiverLinksState.status === 'loading' ? (
          <LoadingCard label="Loading caregiver links..." />
        ) : caregiverLinksState.data.length === 0 ? (
          <EmptyStateCard
            icon={UserCheck}
            title="No Caregiver Linked Yet"
            subtitle="Link a trusted family member to share daily wellness check-ins and SOS updates."
          />
        ) : (
          <div className="space-y-3">
            {caregiverLinksState.data.map((link) => (
              <LifeCareCard key={link.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold">
                      {link.elderlyName} &harr; {link.caregiverName}
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {link.relationship}
                      {link.caregiverEmail ? ` • ${link.caregiverEmail}` : ''}
                    </div>
                  </div>
                  <StatusBadge
                    text={link.wellnessStatus}
                    tone={
                      link.wellnessStatus === 'GOOD'
                        ? 'SUCCESS'
                        : link.wellnessStatus === 'NEEDS_ATTENTION'
                          ? 'EMERGENCY'
                          : 'INFO'
                    }
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void onUpdateWellness(link.id, 'GOOD')}
                    className="rounded-xl bg-[#16A34A] text-white px-4 py-2 text-xs font-semibold"
                  >
                    I&apos;m Good Today
                  </button>
                  <button
                    type="button"
                    onClick={() => void onUpdateWellness(link.id, 'NEEDS_ATTENTION')}
                    className="rounded-xl bg-[#DC3545] text-white px-4 py-2 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>Need Help</span>
                  </button>
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={showLinkModal}
        title="Link Family Caregiver"
        onClose={() => setShowLinkModal(false)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!elderlyName.trim() || !caregiverName.trim()) return;
            await onAddCaregiverLink({
              elderlyName: elderlyName.trim(),
              caregiverName: caregiverName.trim(),
              caregiverEmail: caregiverEmail.trim(),
              relationship: relationship.trim() || 'Family',
            });
            setElderlyName('');
            setCaregiverName('');
            setCaregiverEmail('');
            setShowLinkModal(false);
          }}
          className="space-y-3 text-sm"
        >
          <input
            type="text"
            value={elderlyName}
            onChange={(e) => setElderlyName(e.target.value)}
            placeholder="Senior Family Member Name"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="text"
            value={caregiverName}
            onChange={(e) => setCaregiverName(e.target.value)}
            placeholder="Caregiver Name"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="email"
            value={caregiverEmail}
            onChange={(e) => setCaregiverEmail(e.target.value)}
            placeholder="Caregiver Email (optional)"
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="text"
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            placeholder="Relationship"
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLinkModal(false)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Link Caregiver
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
