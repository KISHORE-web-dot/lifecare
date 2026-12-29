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
import { useI18n } from '../../LanguageContext';
import { RECORD_CATEGORY_TA, translateStatus } from '../../i18n/taMeta';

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
  const { isTamil, tr } = useI18n();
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

  const catLabel = (c: RecordCategory) =>
    isTamil ? RECORD_CATEGORY_TA[c] : RECORD_CATEGORY_META[c];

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
        title={tr('Digital Medical Records', 'டிஜிட்டல் மருத்துவப் பதிவுகள்')}
        subtitle={tr(
          'Consent-based doctor sharing & vault',
          'சம்மத அடிப்படையிலான மருத்துவர் பகிர்வு & பாதுகாப்புப் பெட்டகம்'
        )}
        onBack={onBack}
        actions={
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="rounded-xl bg-[#1677E8] text-white px-3.5 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-1"
          >
            <Plus className="h-4 w-4" />
            <span>{tr('Add', 'சேர்')}</span>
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
            placeholder={tr(
              'Search prescriptions, lab reports, scans...',
              'மருந்துச்சீட்டுகள், ஆய்வக அறிக்கைகள், ஸ்கேன்களைத் தேடு...'
            )}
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
            {tr('All', 'அனைத்தும்')}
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
              {catLabel(cat)}
            </button>
          ))}
        </div>

        {recordsState.status === 'loading' ? (
          <LoadingCard
            label={tr('Loading medical records...', 'மருத்துவப் பதிவுகள் ஏற்றப்படுகின்றன...')}
          />
        ) : filtered.length === 0 ? (
          <EmptyStateCard
            icon={FileHeart}
            title={tr('Your Medical Vault is Empty', 'உங்கள் மருத்துவப் பெட்டகம் காலியாக உள்ளது')}
            subtitle={tr(
              'Store prescriptions, lab reports, scans, or discharge summaries and share selectively with your doctor.',
              'மருந்துச்சீட்டுகள், ஆய்வக அறிக்கைகள் அல்லது ஸ்கேன்களைச் சேமித்து தேவையான மருத்துவருடன் பகிரவும்.'
            )}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((rec) => (
              <LifeCareCard key={rec.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-base">{rec.title}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {(isTamil
                        ? RECORD_CATEGORY_TA[rec.category as RecordCategory]
                        : RECORD_CATEGORY_META[rec.category as RecordCategory]) || rec.category}{' '}
                      &bull; {rec.fileFormat} &bull; {rec.recordDate}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteRecord(rec.id)}
                    aria-label={`${tr('Delete', 'நீக்கு')} ${rec.title}`}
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
                      <StatusBadge
                        text={`${tr('Shared:', 'பகிரப்பட்டது:')} ${rec.sharedDoctorNames}`}
                        tone="TEAL"
                      />
                    ) : (
                      <StatusBadge text={tr('Private Vault', 'தனிப்பட்ட பெட்டகம்')} tone="INFO" />
                    )}
                    <StatusBadge
                      text={`${rec.accessCount} ${tr('share log(s)', 'பகிர்வு பதிவுகள்')}`}
                      tone="INFO"
                    />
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
                      <span>{tr('Share', 'பகிர்')}</span>
                    </button>
                    {rec.sharedDoctorNames && (
                      <button
                        type="button"
                        onClick={() => void onUpdateSharing(rec.id, '', false)}
                        className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold"
                      >
                        {tr('Revoke', 'ரத்து செய்')}
                      </button>
                    )}
                  </div>
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={showAddModal}
        title={tr('Add Medical Record', 'மருத்துவப் பதிவைச் சேர்')}
        onClose={() => setShowAddModal(false)}
      >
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
            <span className="font-semibold text-[#1677E8]">
              {tr('Select PDF / Image File (optional)', 'PDF / படக் கோப்பைத் தேர்ந்தெடு (விருப்பம்)')}
            </span>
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
            placeholder={tr(
              'Document Title (e.g., Complete Blood Count)',
              'ஆவணத் தலைப்பு (எ.கா., முழு ரத்தப் பரிசோதனை)'
            )}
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
                  {catLabel(c)}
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
            placeholder={tr('Key findings or doctor notes...', 'முக்கிய முடிவுகள் அல்லது மருத்துவர் குறிப்புகள்...')}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] p-3"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 font-semibold"
            >
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              {tr('Save Record', 'பதிவைச் சேமி')}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(shareTarget)}
        title={`${tr('Share', 'பகிர்')} "${shareTarget?.title || ''}"`}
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
            placeholder={tr('Authorized Doctor Name(s)', 'அங்கீகரிக்கப்பட்ட மருத்துவர் பெயர்(கள்)')}
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShareTarget(null)}
              className="px-4 py-2 font-semibold"
            >
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              {tr('Authorize Sharing', 'பகிர்வை அங்கீகரி')}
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
  const { isTamil, tr } = useI18n();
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
        title={tr('Blood Donor Network', 'ரத்த தான நெட்வொர்க்')}
        subtitle={tr(
          'Consent-based donor directory & urgent blood alerts',
          'சம்மத அடிப்படையிலான தானம் செய்பவர் பட்டியல் & அவசர ரத்தத் தேவைகள்'
        )}
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner
          text={tr(
            'Voluntary donors share contact details only upon explicit consent for a request. Confirm medical eligibility & hospital blood bank screening before donating.',
            'தன்னார்வ தானம் செய்பவர்கள் சம்மதிக்கும்போது மட்டுமே தொடர்பு விவரங்கள் பகிரப்படும். தானம் செய்வதற்கு முன் மருத்துவ தகுதியை உறுதிப்படுத்தவும்.'
          )}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setShowDonorModal(true)}
            className="rounded-xl bg-[#1677E8] text-white py-2.5 px-4 text-xs sm:text-sm font-semibold"
          >
            {myDonor
              ? tr('Update My Donor Status', 'என் தான நிலையைப் புதுப்பி')
              : tr('Register as Blood Donor', 'ரத்த தானம் செய்பவராகப் பதிவு செய்')}
          </button>
          <button
            type="button"
            onClick={() => setShowReqModal(true)}
            className="rounded-xl bg-[#DC3545] text-white py-2.5 px-4 text-xs sm:text-sm font-semibold"
          >
            {tr('Post Urgent Blood Request', 'அவசர ரத்தத் தேவையைப் பதிவிடு')}
          </button>
        </div>

        {/* Filters */}
        <div className="space-y-2">
          <input
            type="search"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            placeholder={tr('Filter by city...', 'நகரத்தின் அடிப்படையில் வடிகட்டு...')}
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
              {tr('All', 'அனைத்தும்')}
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
          <h2 className="text-lg font-bold">{tr('Active Blood Requests', 'செயலில் உள்ள ரத்தத் தேவைகள்')}</h2>
          {requestsState.status === 'loading' ? (
            <LoadingCard label={tr('Loading blood requests...', 'ரத்தத் தேவைகள் ஏற்றப்படுகின்றன...')} />
          ) : filteredRequests.length === 0 ? (
            <EmptyStateCard
              icon={Droplets}
              title={tr('No Active Blood Requests', 'செயலில் ரத்தத் தேவைகள் இல்லை')}
              subtitle={tr(
                'Verified community requests appear here in real time.',
                'சரிபார்க்கப்பட்ட சமூக ரத்தத் தேவைகள் இங்கே உடனுக்குடன் தோன்றும்.'
              )}
            />
          ) : (
            filteredRequests.map((req) => (
              <LifeCareCard key={req.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold">
                      {req.bloodGroup} {tr('Needed', 'தேவை')} &bull; {req.hospitalName}
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {req.city} &bull; {tr('Requested by', 'கோரியவர்')} {req.requesterName} &bull;{' '}
                      {translateStatus(req.urgency, isTamil)}
                    </div>
                  </div>
                  <StatusBadge
                    text={translateStatus(req.status, isTamil)}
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
                  <SafetyNoticeBanner
                    text={`${tr('Consented Donor Contact:', 'சம்மதித்த தானம் செய்பவர் தொடர்பு:')} ${req.consentedDonorContact}`}
                  />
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
                      {tr('Consent & Help', 'சம்மதித்து உதவு')}
                    </button>
                  )}
                  {req.requesterId === currentUserId && req.status !== 'FULFILLED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void onUpdateRequestStatus(req.id, 'FULFILLED')}
                        className="rounded-xl bg-[#16A34A] text-white px-3 py-1.5 text-xs font-semibold"
                      >
                        {tr('Mark Fulfilled', 'நிறைவேறியதாகக் குறி')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void onUpdateRequestStatus(req.id, 'CANCELLED')}
                        className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold"
                      >
                        {tr('Cancel', 'ரத்து')}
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
          <h2 className="text-lg font-bold">
            {tr('Registered Voluntary Donors', 'பதிவுசெய்யப்பட்ட தன்னார்வ தானம் செய்பவர்கள்')} (
            {filteredDonors.length})
          </h2>
          {filteredDonors.map((d) => (
            <LifeCareCard key={d.id}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm">{d.displayName}</div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {d.city} &bull; {tr('Donations:', 'தானங்கள்:')} {d.donationCount}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <StatusBadge text={d.bloodGroup} tone="EMERGENCY" />
                  <StatusBadge
                    text={d.available ? tr('Available', 'தயார்') : tr('Paused', 'நிறுத்தம்')}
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
        title={tr('Volunteer Blood Donor Profile', 'தன்னார்வ ரத்த தானம் சுயவிவரம்')}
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
            placeholder={tr('Your City', 'உங்கள் நகரம்')}
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <label className="flex items-center justify-between cursor-pointer">
            <span>{tr('Available for donation requests', 'ரத்த தானத்திற்குத் தயாராக உள்ளேன்')}</span>
            <input
              type="checkbox"
              checked={donorAvail}
              onChange={(e) => setDonorAvail(e.target.checked)}
              className="h-5 w-5 accent-[#1677E8]"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>
              {tr('Confirm medical eligibility guidelines', 'மருத்துவ தகுதி விதிகளை உறுதி செய்கிறேன்')}
            </span>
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
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              {tr('Save Donor Profile', 'சுயவிவரத்தைச் சேமி')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Request Modal */}
      <Modal
        open={showReqModal}
        title={tr('Post Urgent Blood Request', 'அவசர ரத்தத் தேவையைப் பதிவிடு')}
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
              <option value="URGENT">{tr('Urgent', 'அவசரம்')}</option>
              <option value="EMERGENCY">{tr('Emergency', 'மிக அவசரம்')}</option>
              <option value="ROUTINE">{tr('Routine / Scheduled', 'வழக்கமானது')}</option>
            </select>
          </div>
          <input
            type="text"
            value={reqHospital}
            onChange={(e) => setReqHospital(e.target.value)}
            placeholder={tr('Hospital & Blood Bank Name', 'மருத்துவமனை & ரத்த வங்கி பெயர்')}
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="text"
            value={reqCity}
            onChange={(e) => setReqCity(e.target.value)}
            placeholder={tr('City', 'நகரம்')}
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowReqModal(false)}
              className="px-4 py-2 font-semibold"
            >
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#DC3545] text-white px-4 py-2 font-semibold"
            >
              {tr('Publish Request', 'தேவையை வெளியிடு')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Donor Consent Modal */}
      <Modal
        open={Boolean(consentTarget)}
        title={tr('Consent to Share Contact', 'தொடர்பைப் பகிர சம்மதம்')}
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
            {tr(
              `Enter the phone or preferred contact note you consent to share with ${consentTarget?.requesterName || ''}.`,
              `${consentTarget?.requesterName || ''} உடன் பகிர விரும்பும் தொலைபேசி எண் அல்லது தொடர்பு குறிப்பை உள்ளிடவும்.`
            )}
          </p>
          <input
            type="text"
            value={consentNote}
            onChange={(e) => setConsentNote(e.target.value)}
            placeholder={tr('Phone or contact instruction', 'தொலைபேசி எண் அல்லது தொடர்பு குறிப்பு')}
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConsentTarget(null)}
              className="px-4 py-2 font-semibold"
            >
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              {tr('Confirm Consent', 'சம்மதத்தை உறுதி செய்')}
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
  const { tr } = useI18n();
  const [startDate, setStartDate] = useState('2026-12-01');
  const [cycleDays, setCycleDays] = useState('28');
  const [periodDays, setPeriodDays] = useState('5');
  const [pregnancyWeek, setPregnancyWeek] = useState('0');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [privateNote, setPrivateNote] = useState('');

  const symptomOptions = [
    { key: 'Cramps', label: tr('Cramps', 'வயிற்று வலி') },
    { key: 'Fatigue', label: tr('Fatigue', 'சோர்வு') },
    { key: 'Headache', label: tr('Headache', 'தலைவலி') },
    { key: 'Mood Shift', label: tr('Mood Shift', 'மனநிலை மாற்றம்') },
    { key: 'Bloating', label: tr('Bloating', 'வயிறு உப்புசம்') },
    { key: 'Calm', label: tr('Calm', 'அமைதி') },
  ];
  const toggleSymptom = (s: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  return (
    <div>
      <LifeCareModuleTopBar
        title={tr("Women's Health & Maternity", 'பெண்கள் நலம் & மகப்பேறு')}
        subtitle={tr(
          'Private cycle tracking & maternity milestones',
          'தனிப்பட்ட மாதவிடாய் சுழற்சி & மகப்பேறு கண்காணிப்பு'
        )}
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner
          text={tr(
            'All cycle, symptom, and pregnancy logs are strictly private to your account and never shared unless you explicitly choose to.',
            'அனைத்து சுழற்சி, அறிகுறி மற்றும் கர்ப்பப் பதிவுகளும் உங்கள் கணக்கில் மட்டுமே தனிப்பட்டதாக இருக்கும்.'
          )}
        />

        <LifeCareCard>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-base">
              {tr('Log Cycle or Pregnancy Milestone', 'சுழற்சி அல்லது கர்ப்ப வாரத்தைப் பதிவு செய்')}
            </h2>
            <button
              type="button"
              onClick={onBookObgyn}
              className="text-xs font-semibold text-[#1677E8] hover:underline"
            >
              {tr('Book OB/GYN →', 'மகப்பேறு மருத்துவரை முன்பதிவு செய் →')}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-sm">
            <div>
              <label className="block text-[11px] font-semibold mb-1">
                {tr('Start Date', 'தொடக்கத் தேதி')}
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">
                {tr('Cycle Days', 'சுழற்சி நாட்கள்')}
              </label>
              <input
                type="number"
                value={cycleDays}
                onChange={(e) => setCycleDays(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">
                {tr('Period Days', 'மாதவிடாய் நாட்கள்')}
              </label>
              <input
                type="number"
                value={periodDays}
                onChange={(e) => setPeriodDays(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">
                {tr('Pregnancy Wk', 'கர்ப்ப வாரம்')}
              </label>
              <input
                type="number"
                value={pregnancyWeek}
                onChange={(e) => setPregnancyWeek(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-2.5 py-2"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {symptomOptions.map((sym) => (
              <button
                key={sym.key}
                type="button"
                onClick={() => toggleSymptom(sym.key)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold border ${
                  selectedSymptoms.includes(sym.key)
                    ? 'bg-pink-600 text-white border-pink-600'
                    : 'border-[#CBD5E1] dark:border-[#334155]'
                }`}
              >
                {sym.label}
              </button>
            ))}
          </div>

          <textarea
            rows={2}
            value={privateNote}
            onChange={(e) => setPrivateNote(e.target.value)}
            placeholder={tr(
              'Private notes or prenatal supplement reminders...',
              'தனிப்பட்ட குறிப்புகள் அல்லது ஊட்டச்சத்து நினைவூட்டல்கள்...'
            )}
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
            {tr('Save Private Log', 'தனிப்பட்ட பதிவைச் சேமி')}
          </button>
        </LifeCareCard>

        {cycleLogsState.status === 'loading' ? (
          <LoadingCard
            label={tr('Loading private cycle logs...', 'தனிப்பட்ட பதிவுகள் ஏற்றப்படுகின்றன...')}
          />
        ) : cycleLogsState.data.length === 0 ? (
          <EmptyStateCard
            icon={HeartHandshake}
            title={tr('No Cycle Logs Yet', 'சுழற்சி பதிவுகள் இல்லை')}
            subtitle={tr(
              'Save your cycle or prenatal week above to track patterns privately.',
              'தனிப்பட்ட முறையில் கண்காணிக்க மேலே உங்கள் சுழற்சி அல்லது கர்ப்ப வாரத்தைச் சேமிக்கவும்.'
            )}
          />
        ) : (
          <div className="space-y-2.5">
            {cycleLogsState.data.map((c) => (
              <LifeCareCard key={c.id}>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm">
                    {tr('Start:', 'தொடக்கம்:')} {c.startDate}
                  </div>
                  <div className="flex gap-1.5">
                    <StatusBadge
                      text={`${c.cycleLengthDays}${tr('d cycle', 'நாள் சுழற்சி')}`}
                      tone="TEAL"
                    />
                    {c.pregnancyWeek > 0 && (
                      <StatusBadge
                        text={`${tr('Week', 'வாரம்')} ${c.pregnancyWeek}`}
                        tone="INFO"
                      />
                    )}
                  </div>
                </div>
                {c.symptoms && (
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {tr('Symptoms:', 'அறிகுறிகள்:')} {c.symptoms}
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
  const { isTamil, tr } = useI18n();
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [elderlyName, setElderlyName] = useState('');
  const [caregiverName, setCaregiverName] = useState('');
  const [caregiverEmail, setCaregiverEmail] = useState('');
  const [relationship, setRelationship] = useState('Family Caregiver');

  return (
    <div>
      <LifeCareModuleTopBar
        title={tr('Elderly & Caregiver Support', 'முதியோர் & பராமரிப்பாளர் உதவி')}
        subtitle={tr(
          'Easy-read accessibility, daily check-ins & SOS alerts',
          'எளிய வாசிப்பு முறை, தினசரி நல விசாரிப்பு & SOS எச்சரிக்கைகள்'
        )}
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <LifeCareCard>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="font-bold text-base">
                {tr('Elderly Easy-Read Mode', 'முதியோர் எளிய வாசிப்பு முறை')}
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {tr(
                  'Enlarge buttons, labels, and contrast across LifeCare',
                  'LifeCare முழுவதும் பெரிய பொத்தான்கள் மற்றும் தெளிவான எழுத்துகளைப் பயன்படுத்தவும்'
                )}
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
            {tr('Open Daily Medicines', 'தினசரி மருந்துகளைத் திற')}
          </button>
          <button
            type="button"
            onClick={onOpenSos}
            className="rounded-2xl bg-[#DC3545] hover:bg-red-700 text-white p-4 font-bold text-base text-left flex items-center gap-2"
          >
            <ShieldAlert className="h-5 w-5" />
            <span>{tr('Emergency SOS', 'அவசர SOS')}</span>
          </button>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {tr('Family Caregiver Check-Ins', 'குடும்ப பராமரிப்பாளர் நல நிலை')}
          </h2>
          <button
            type="button"
            onClick={() => setShowLinkModal(true)}
            className="rounded-xl bg-[#1677E8] text-white px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="h-4 w-4" />
            <span>{tr('Link Caregiver', 'பராமரிப்பாளரை இணை')}</span>
          </button>
        </div>

        {caregiverLinksState.status === 'loading' ? (
          <LoadingCard
            label={tr('Loading caregiver links...', 'பராமரிப்பாளர் இணைப்புகள் ஏற்றப்படுகின்றன...')}
          />
        ) : caregiverLinksState.data.length === 0 ? (
          <EmptyStateCard
            icon={UserCheck}
            title={tr('No Caregiver Linked Yet', 'பராமரிப்பாளர் யாரும் இணைக்கப்படவில்லை')}
            subtitle={tr(
              'Link a trusted family member to share daily wellness check-ins and SOS updates.',
              'தினசரி நல நிலை மற்றும் SOS தகவல்களைப் பகிர நம்பகமான குடும்ப உறுப்பினரை இணைக்கவும்.'
            )}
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
                    text={translateStatus(link.wellnessStatus, isTamil)}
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
                    {tr("I'm Good Today", 'இன்று நலமாக உள்ளேன்')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void onUpdateWellness(link.id, 'NEEDS_ATTENTION')}
                    className="rounded-xl bg-[#DC3545] text-white px-4 py-2 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>{tr('Need Help', 'உதவி தேவை')}</span>
                  </button>
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={showLinkModal}
        title={tr('Link Family Caregiver', 'குடும்ப பராமரிப்பாளரை இணை')}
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
            placeholder={tr('Senior Family Member Name', 'முதிய குடும்ப உறுப்பினர் பெயர்')}
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="text"
            value={caregiverName}
            onChange={(e) => setCaregiverName(e.target.value)}
            placeholder={tr('Caregiver Name', 'பராமரிப்பாளர் பெயர்')}
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="email"
            value={caregiverEmail}
            onChange={(e) => setCaregiverEmail(e.target.value)}
            placeholder={tr('Caregiver Email (optional)', 'பராமரிப்பாளர் மின்னஞ்சல் (விருப்பம்)')}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="text"
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            placeholder={tr('Relationship', 'உறவு')}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLinkModal(false)}
              className="px-4 py-2 font-semibold"
            >
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              {tr('Link Caregiver', 'பராமரிப்பாளரை இணை')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
