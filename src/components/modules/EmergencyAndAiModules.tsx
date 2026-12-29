import { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  FileImage,
  Loader2,
  MapPin,
  PhoneCall,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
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
} from '../CommonComponents';
import { explainMedicalReportImage, streamHealthGuidance } from '../../services/aiService';
import { type LiveDataState } from '../../services/patientCareService';
import {
  type AiMessage,
  type EmergencyContact,
  type EmergencyRequest,
  type HospitalProfile,
  type UserProfile,
} from '../../types/models';

// ---------------------------------------------------------------------------
// Module 5: Emergency SOS & Safety Support
// ---------------------------------------------------------------------------
export function EmergencySosModuleScreen({
  profile,
  contactsState,
  sosRequestsState,
  hospitalsState,
  onAddContact,
  onDeleteContact,
  onTriggerSos,
  onResolveSos,
  onBack,
}: {
  profile: UserProfile | null;
  contactsState: LiveDataState<EmergencyContact[]>;
  sosRequestsState: LiveDataState<EmergencyRequest[]>;
  hospitalsState: LiveDataState<HospitalProfile[]>;
  onAddContact: (c: { name: string; relation: string; phone: string }) => Promise<void>;
  onDeleteContact: (id: string) => Promise<void>;
  onTriggerSos: (locationLabel: string, contactsCount: number) => Promise<void>;
  onResolveSos: (sosId: string) => Promise<void>;
  onBack: () => void;
}) {
  const [locationLabel, setLocationLabel] = useState('Location ready when shared');
  const [locating, setLocating] = useState(false);
  const [confirmSosOpen, setConfirmSosOpen] = useState(false);
  const [showAddContact, setShowAddContact] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactRelation, setContactRelation] = useState('Family');
  const [contactPhone, setContactPhone] = useState('');

  const handleCaptureLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocationLabel('Geolocation unavailable on this browser');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationLabel(
          `GPS ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`
        );
        setLocating(false);
      },
      () => {
        setLocationLabel('Location permission denied — manual address shared');
        setLocating(false);
      },
      { timeout: 8000 }
    );
  };

  return (
    <div>
      <LifeCareModuleTopBar
        title="Emergency SOS & Medical ID"
        subtitle="Authorized alerts, medical ID & nearby emergency desks"
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner text={DISCLAIMERS.EMERGENCY_SOS} isUrgent />

        {/* Big SOS Trigger Card */}
        <LifeCareCard className="border-[#DC3545]/40 bg-[#FEE2E2]/45 dark:bg-red-950/40">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-base text-[#991B1B] dark:text-red-200">
                One-Tap Emergency Alert
              </div>
              <StatusBadge text={`${contactsState.data.length} Contacts`} tone="EMERGENCY" />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <MapPin className="h-4 w-4 text-[#DC3545] shrink-0" />
              <span>{locationLabel}</span>
              <button
                type="button"
                onClick={handleCaptureLocation}
                disabled={locating}
                className="underline font-semibold text-[#1677E8] dark:text-[#60A5FA]"
              >
                {locating ? 'Locating...' : 'Capture GPS'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmSosOpen(true)}
                className="rounded-2xl bg-[#DC3545] hover:bg-red-700 text-white py-3.5 px-4 font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-red-600/20"
              >
                <ShieldAlert className="h-5 w-5" />
                <span>Send Emergency SOS</span>
              </button>
              <a
                href="tel:112"
                className="rounded-2xl bg-white dark:bg-[#131F33] border border-[#DC3545]/50 text-[#DC3545] py-3.5 px-4 font-bold text-sm flex items-center justify-center gap-2"
              >
                <PhoneCall className="h-5 w-5" />
                <span>Dial 112 Emergency</span>
              </a>
            </div>
          </div>
        </LifeCareCard>

        {/* Medical ID Snapshot */}
        <LifeCareCard>
          <h2 className="font-bold text-base">Emergency Medical ID</h2>
          <div className="flex flex-wrap gap-2">
            <StatusBadge text={`Blood: ${profile?.bloodGroup || 'Not Set'}`} tone="EMERGENCY" />
            <StatusBadge text={`Language: ${profile?.preferredLanguage || 'en'}`} tone="INFO" />
          </div>
          <p className="text-xs sm:text-sm">
            <span className="font-semibold">Allergies:</span>{' '}
            {profile?.allergies || 'None recorded'}
          </p>
          {profile?.emergencyNotes && (
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
              <span className="font-semibold">Medical Notes:</span> {profile.emergencyNotes}
            </p>
          )}
        </LifeCareCard>

        {/* Emergency Contacts */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Authorized SOS Contacts</h2>
            <button
              type="button"
              onClick={() => setShowAddContact(true)}
              className="rounded-xl bg-[#1677E8] text-white px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="h-4 w-4" />
              <span>Add Contact</span>
            </button>
          </div>
          {contactsState.status === 'loading' ? (
            <LoadingCard label="Loading emergency contacts..." />
          ) : contactsState.data.length === 0 ? (
            <EmptyStateCard
              icon={PhoneCall}
              title="No Emergency Contacts Yet"
              subtitle="Add trusted family members or caregivers who should receive your SOS alerts."
            />
          ) : (
            contactsState.data.map((c) => (
              <LifeCareCard key={c.id}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm">{c.name}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {c.relation} &bull; {c.phone}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${c.phone}`}
                      className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      <span>Call</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void onDeleteContact(c.id)}
                      aria-label={`Remove ${c.name}`}
                      className="h-8 w-8 rounded-lg text-[#DC3545] hover:bg-[#FEE2E2] flex items-center justify-center"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </LifeCareCard>
            ))
          )}
        </div>

        {/* Nearby Hospitals */}
        {hospitalsState.data.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-lg font-bold">Nearby Hospital Emergency Desks</h2>
            {hospitalsState.data.slice(0, 3).map((h) => (
              <LifeCareCard key={h.id}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm">{h.name}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{h.location}</div>
                  </div>
                  <a
                    href={`tel:${h.emergencyPhone || '108'}`}
                    className="rounded-xl bg-[#DC3545] text-white px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>{h.emergencyPhone || '108'}</span>
                  </a>
                </div>
              </LifeCareCard>
            ))}
          </div>
        )}

        {/* Recent SOS Logs */}
        {sosRequestsState.data.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-lg font-bold">Your SOS Activity Log</h2>
            {sosRequestsState.data.map((sos) => (
              <LifeCareCard key={sos.id}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm">{sos.locationLabel}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Notified contacts: {sos.notifiedContactsCount}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      text={sos.status}
                      tone={sos.status === 'ACTIVE' ? 'EMERGENCY' : 'SUCCESS'}
                    />
                    {sos.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => void onResolveSos(sos.id)}
                        className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] px-3 py-1 text-xs font-semibold"
                      >
                        Mark Safe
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
        open={confirmSosOpen}
        title="Confirm Emergency SOS Dispatch"
        onClose={() => setConfirmSosOpen(false)}
      >
        <div className="space-y-3 text-sm">
          <p>
            This records an active SOS alert with your location (<strong>{locationLabel}</strong>),
            blood group, and allergies for your {contactsState.data.length} authorized contact(s).
          </p>
          <SafetyNoticeBanner text={DISCLAIMERS.EMERGENCY_SOS} isUrgent />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmSosOpen(false)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                await onTriggerSos(locationLabel, contactsState.data.length);
                setConfirmSosOpen(false);
              }}
              className="rounded-xl bg-[#DC3545] text-white px-4 py-2 font-semibold"
            >
              Dispatch SOS Now
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={showAddContact}
        title="Add Authorized SOS Contact"
        onClose={() => setShowAddContact(false)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!contactName.trim() || contactPhone.trim().length < 3) return;
            await onAddContact({
              name: contactName.trim(),
              relation: contactRelation.trim() || 'Family',
              phone: contactPhone.trim(),
            });
            setContactName('');
            setContactPhone('');
            setShowAddContact(false);
          }}
          className="space-y-3 text-sm"
        >
          <input
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Contact Name"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="text"
            value={contactRelation}
            onChange={(e) => setContactRelation(e.target.value)}
            placeholder="Relationship (e.g., Spouse, Parent)"
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <input
            type="tel"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="Phone Number"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddContact(false)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Save Contact
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module 6: AI Health Companion (Streaming Chat + Symptom Questionnaire + Report Image)
// ---------------------------------------------------------------------------
export function AiAssistantModuleScreen({
  messagesState,
  lowBandwidthMode,
  preferredLanguage,
  saveHistoryConsent,
  onToggleSaveHistory,
  onSaveAiPair,
  onOpenSos,
  onBack,
}: {
  messagesState: LiveDataState<AiMessage[]>;
  lowBandwidthMode: boolean;
  preferredLanguage: string;
  saveHistoryConsent: boolean;
  onToggleSaveHistory: (val: boolean) => void;
  onSaveAiPair: (
    userText: string,
    assistantText: string,
    languageCode: string,
    flaggedUrgent: boolean
  ) => Promise<void>;
  onOpenSos: () => void;
  onBack: () => void;
}) {
  const [lang, setLang] = useState(preferredLanguage || 'en');
  const [input, setInput] = useState('');
  const [streamingText, setStreamingText] = useState<string | null>(null);
  const [pendingUserPrompt, setPendingUserPrompt] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [sessionLocalMessages, setSessionLocalMessages] = useState<
    Array<{ id: string; sender: 'USER' | 'ASSISTANT'; text: string; flaggedUrgent: boolean }>
  >([]);

  // Symptom Questionnaire Modal
  const [showSymptomModal, setShowSymptomModal] = useState(false);
  const [symAgeGroup, setSymAgeGroup] = useState('Adult (18-59)');
  const [symMain, setSymMain] = useState('');
  const [symDuration, setSymDuration] = useState('2 days');
  const [symSeverity, setSymSeverity] = useState('Moderate');

  const combinedMessages = saveHistoryConsent
    ? messagesState.data.map((m) => ({
        id: m.id,
        sender: m.sender,
        text: m.text,
        flaggedUrgent: m.flaggedUrgent,
      }))
    : sessionLocalMessages;

  const isUrgentResponse = (txt: string) =>
    txt.toUpperCase().includes('[URGENT WARNING]') ||
    txt.toUpperCase().includes('URGENT') ||
    txt.toUpperCase().includes('EMERGENCY');

  const handleSendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || sending) return;
    setAiError(null);
    setSending(true);
    setPendingUserPrompt(clean);
    setStreamingText('');

    try {
      const historyPairs = combinedMessages.slice(-8).map((m) => ({
        sender: m.sender,
        text: m.text,
      }));
      const fullReply = await streamHealthGuidance(clean, lang, historyPairs, (acc) => {
        setStreamingText(acc);
      });
      const urgent = isUrgentResponse(fullReply);
      if (saveHistoryConsent) {
        await onSaveAiPair(clean, fullReply, lang, urgent);
      } else {
        setSessionLocalMessages((prev) => [
          ...prev,
          { id: `${Date.now()}_u`, sender: 'USER', text: clean, flaggedUrgent: false },
          { id: `${Date.now()}_a`, sender: 'ASSISTANT', text: fullReply, flaggedUrgent: urgent },
        ]);
      }
      setInput('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI Health Companion.');
    } finally {
      setPendingUserPrompt(null);
      setStreamingText(null);
      setSending(false);
    }
  };

  const handleReportImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAiError(null);
    setSending(true);
    const labelPrompt = `Explain uploaded medical report image (${file.name})`;
    setPendingUserPrompt(labelPrompt);
    setStreamingText('Analyzing uploaded report image...');
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          const commaIdx = result.indexOf(',');
          resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
        };
        reader.onerror = () => reject(new Error('Failed to read selected image file.'));
        reader.readAsDataURL(file);
      });
      const analysis = await explainMedicalReportImage(
        base64,
        file.type || 'image/jpeg',
        'Please explain the key findings, values, and recommended questions to ask my doctor.',
        lang
      );
      const urgent = isUrgentResponse(analysis);
      if (saveHistoryConsent) {
        await onSaveAiPair(labelPrompt, analysis, lang, urgent);
      } else {
        setSessionLocalMessages((prev) => [
          ...prev,
          { id: `${Date.now()}_u`, sender: 'USER', text: labelPrompt, flaggedUrgent: false },
          { id: `${Date.now()}_a`, sender: 'ASSISTANT', text: analysis, flaggedUrgent: urgent },
        ]);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not analyze medical report.');
    } finally {
      setPendingUserPrompt(null);
      setStreamingText(null);
      setSending(false);
      e.target.value = '';
    }
  };

  return (
    <div>
      <LifeCareModuleTopBar
        title="AI Health Companion"
        subtitle="Educational symptom guide & report explainer"
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner text={DISCLAIMERS.AI_SAFETY} />

        {!lowBandwidthMode && (
          <div className="rounded-2xl overflow-hidden border border-[#CBD5E1]/60 dark:border-[#334155]">
            <img
              src="/images/img_ai_assistant_banner.jpg"
              alt="AI Health Companion"
              className="w-full h-28 object-cover"
            />
          </div>
        )}

        {/* Controls */}
        <LifeCareCard>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {[
                ['en', 'English'],
                ['ta', 'தமிழ்'],
                ['hi', 'हिन्दी'],
              ].map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    lang === code
                      ? 'bg-[#1677E8] text-white border-[#1677E8]'
                      : 'border-[#CBD5E1] dark:border-[#334155]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={saveHistoryConsent}
                onChange={(e) => onToggleSaveHistory(e.target.checked)}
                className="h-4 w-4 accent-[#1677E8]"
              />
              <span>Save Chat History</span>
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowSymptomModal(true)}
              className="rounded-xl border border-[#1677E8]/40 bg-[#DCEBFF]/50 dark:bg-[#123769]/50 px-3 py-2 text-xs font-semibold text-[#0A2E5C] dark:text-[#60A5FA] inline-flex items-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Symptom Questionnaire</span>
            </button>

            <label className="rounded-xl border border-[#14B8A6]/40 bg-[#CCFBF1]/50 dark:bg-[#0E4440]/50 px-3 py-2 text-xs font-semibold text-[#08423C] dark:text-[#2DD4BF] inline-flex items-center gap-1.5 cursor-pointer">
              <FileImage className="h-3.5 w-3.5" />
              <span>Explain Report Image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleReportImageUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              'Questions to ask my doctor about elevated blood pressure',
              'Simple hydration tips during mild viral fever',
              'Explain common CBC lab report terms',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => void handleSendPrompt(sample)}
                className="rounded-xl bg-[#EAF0F8] dark:bg-[#1E2D45] px-2.5 py-1 text-[11px] font-medium hover:bg-[#DCEBFF] dark:hover:bg-[#123769]"
              >
                {sample}
              </button>
            ))}
          </div>
        </LifeCareCard>

        {aiError && <SafetyNoticeBanner text={aiError} isUrgent />}

        {/* Conversation Feed */}
        <div className="space-y-3">
          {combinedMessages.length === 0 && !pendingUserPrompt ? (
            <EmptyStateCard
              icon={Bot}
              title="Ask LifeCare Health Companion"
              subtitle="Use the symptom questionnaire, upload a lab report photo, or type a question below."
            />
          ) : (
            combinedMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl p-4 text-sm space-y-2 ${
                  msg.sender === 'USER'
                    ? 'bg-[#1677E8] text-white ml-6'
                    : msg.flaggedUrgent
                      ? 'bg-[#FEE2E2] text-[#991B1B] dark:bg-red-950/70 dark:text-red-100 border border-[#DC3545]/40 mr-6'
                      : 'bg-white dark:bg-[#131F33] border border-[#CBD5E1]/60 dark:border-[#334155] mr-6'
                }`}
              >
                <div className="text-[11px] font-bold uppercase opacity-75">
                  {msg.sender === 'USER' ? 'You' : 'LifeCare AI Guidance'}
                </div>
                <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>
                {msg.flaggedUrgent && msg.sender === 'ASSISTANT' && (
                  <button
                    type="button"
                    onClick={onOpenSos}
                    className="rounded-xl bg-[#DC3545] text-white px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    <span>Open Emergency SOS</span>
                  </button>
                )}
              </div>
            ))
          )}

          {pendingUserPrompt && (
            <div className="rounded-2xl bg-[#1677E8] text-white ml-6 p-4 text-sm">
              <div className="text-[11px] font-bold uppercase opacity-75">You</div>
              <div>{pendingUserPrompt}</div>
            </div>
          )}

          {streamingText !== null && (
            <div className="rounded-2xl bg-white dark:bg-[#131F33] border border-[#1677E8]/40 mr-6 p-4 text-sm space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1677E8]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Generating safe guidance...</span>
              </div>
              <div className="whitespace-pre-wrap leading-relaxed">
                {streamingText || '...'}
              </div>
            </div>
          )}
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSendPrompt(input);
          }}
          className="flex gap-2 sticky bottom-20 md:bottom-4 bg-[#F5F8FC]/95 dark:bg-[#0B1320]/95 py-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a general health or medication question..."
            disabled={sending}
            className="flex-1 rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1] dark:border-[#334155] px-4 py-3 text-sm"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="rounded-2xl bg-[#1677E8] hover:bg-[#0E56B3] disabled:opacity-50 text-white px-4 py-3 font-semibold inline-flex items-center gap-1.5"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </form>
      </div>

      <Modal
        open={showSymptomModal}
        title="Structured Symptom Check-In"
        onClose={() => setShowSymptomModal(false)}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!symMain.trim()) return;
            const structuredPrompt = `Age Group: ${symAgeGroup}\nMain Symptoms: ${symMain.trim()}\nDuration: ${symDuration}\nSeverity: ${symSeverity}\nPlease provide safe educational guidance, red-flag warning signs, and questions to ask a doctor.`;
            setShowSymptomModal(false);
            setSymMain('');
            await handleSendPrompt(structuredPrompt);
          }}
          className="space-y-3 text-sm"
        >
          <select
            value={symAgeGroup}
            onChange={(e) => setSymAgeGroup(e.target.value)}
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          >
            <option>Child (0-12)</option>
            <option>Teen (13-17)</option>
            <option>Adult (18-59)</option>
            <option>Senior (60+)</option>
          </select>
          <input
            type="text"
            value={symMain}
            onChange={(e) => setSymMain(e.target.value)}
            placeholder="Main symptoms (e.g., headache, mild fever)"
            required
            className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={symDuration}
              onChange={(e) => setSymDuration(e.target.value)}
              placeholder="Duration"
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            />
            <select
              value={symSeverity}
              onChange={(e) => setSymSeverity(e.target.value)}
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3 py-2"
            >
              <option>Mild</option>
              <option>Moderate</option>
              <option>Severe / Sudden</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowSymptomModal(false)}
              className="px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1677E8] text-white px-4 py-2 font-semibold"
            >
              Get Guidance
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
