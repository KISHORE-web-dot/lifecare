import { type ChangeEvent, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Download,
  FileCheck2,
  FileSearch,
  FileText,
  HelpCircle,
  Loader2,
  Printer,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  type BadgeTone,
  DISCLAIMERS,
  EmptyStateCard,
  LifeCareCard,
  LifeCareModuleTopBar,
  SafetyNoticeBanner,
  StatusBadge,
} from '../CommonComponents';
import {
  analyzeMedicalReportStructured,
  type StructuredReportAnalysis,
  type StructuredReportMarker,
} from '../../services/aiService';
import { useI18n } from '../../LanguageContext';
import { DISCLAIMERS_TA } from '../../i18n/taMeta';

const SAMPLE_LAB_PANEL = `COMPLETE BLOOD COUNT & METABOLIC PANEL
Date: 2026-12-10
- Hemoglobin: 10.8 g/dL (Ref: 12.0 - 15.5 g/dL) [LOW]
- WBC Count: 7,400 /uL (Ref: 4,000 - 11,000 /uL) [NORMAL]
- Platelets: 245,000 /uL (Ref: 150,000 - 450,000 /uL) [NORMAL]
- Fasting Blood Glucose: 138 mg/dL (Ref: 70 - 99 mg/dL) [HIGH]
- HbA1c: 6.9 % (Ref: < 5.7 %) [HIGH]
- LDL Cholesterol: 142 mg/dL (Ref: < 100 mg/dL) [HIGH]
- Serum Creatinine: 0.9 mg/dL (Ref: 0.6 - 1.2 mg/dL) [NORMAL]`;

const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिन्दी' },
] as const;

function getMarkerBadge(
  status: StructuredReportMarker['status'],
  isTamil: boolean
): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case 'NORMAL':
      return { label: isTamil ? 'சாதாரணம்' : 'Normal', tone: 'SUCCESS' };
    case 'HIGH':
      return { label: isTamil ? 'அதிகம்' : 'High', tone: 'WARNING' };
    case 'LOW':
      return { label: isTamil ? 'குறைவு' : 'Low', tone: 'WARNING' };
    case 'NEEDS_REVIEW':
    default:
      return { label: isTamil ? 'ஆய்வு தேவை' : 'Needs Review', tone: 'EMERGENCY' };
  }
}

export function ReportAnalyzerModuleScreen({
  preferredLanguage,
  onOpenSos,
  onOpenAppointments,
  onSaveToRecords,
  onBack,
}: {
  preferredLanguage: string;
  onOpenSos: () => void;
  onOpenAppointments: () => void;
  onSaveToRecords: (record: {
    title: string;
    category: string;
    fileFormat: string;
    summary: string;
    recordDate: string;
  }) => Promise<void>;
  onBack: () => void;
}) {
  const { isTamil, tr } = useI18n();
  const [language, setLanguage] = useState(
    ['en', 'ta', 'hi'].includes(preferredLanguage) ? preferredLanguage : isTamil ? 'ta' : 'en'
  );
  const [reportType, setReportType] = useState<string>('AUTO');
  const [reportText, setReportText] = useState('');
  const [userQuestion, setUserQuestion] = useState('');
  const [selectedFileName, setSelectedFileName] = useState('');
  const [selectedMimeType, setSelectedMimeType] = useState('');
  const [fileBase64, setFileBase64] = useState('');
  const [previewDataUrl, setPreviewDataUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [savingRecord, setSavingRecord] = useState(false);
  const [savedToVault, setSavedToVault] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<StructuredReportAnalysis | null>(null);

  const reportTypeOptions = [
    { id: 'AUTO', label: tr('Auto Detect', 'தானியங்கி') },
    { id: 'LAB_REPORT', label: tr('Lab Report', 'ஆய்வக அறிக்கை') },
    { id: 'PRESCRIPTION', label: tr('Prescription', 'மருந்துச்சீட்டு') },
    { id: 'XRAY_SCAN', label: tr('Scan / X-Ray', 'ஸ்கேன் / எக்ஸ்-ரே') },
    { id: 'DISCHARGE_SUMMARY', label: tr('Discharge Summary', 'வெளியேற்ற அறிக்கை') },
  ];

  const categoryLabels: Record<StructuredReportAnalysis['reportCategory'], string> = {
    LAB_REPORT: tr('Lab Report', 'ஆய்வக அறிக்கை'),
    PRESCRIPTION: tr('Prescription', 'மருந்துச்சீட்டு'),
    XRAY_SCAN: tr('Scan / Imaging', 'ஸ்கேன் / படம்'),
    DISCHARGE_SUMMARY: tr('Discharge Summary', 'வெளியேற்ற அறிக்கை'),
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isImage && !isPdf) {
      setErrorMsg(
        tr(
          'Please upload an image (JPG/PNG/WEBP) or a PDF medical report.',
          'படம் (JPG/PNG/WEBP) அல்லது PDF மருத்துவ அறிக்கையைப் பதிவேற்றவும்.'
        )
      );
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg(tr('File size must be under 10 MB.', 'கோப்பு அளவு 10 MB-க்கு குறைவாக இருக்க வேண்டும்.'));
      return;
    }

    const mime = isPdf ? 'application/pdf' : file.type || 'image/jpeg';
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64Part = result.includes(',') ? result.split(',')[1] : result;
      setSelectedFileName(file.name);
      setSelectedMimeType(mime);
      setFileBase64(base64Part);
      setPreviewDataUrl(isImage ? result : '');
      setSavedToVault(false);
      setErrorMsg(null);
    };
    reader.onerror = () => {
      setErrorMsg(tr('Could not read the selected file.', 'தேர்ந்தெடுத்த கோப்பைப் படிக்க முடியவில்லை.'));
    };
    reader.readAsDataURL(file);
  };

  const handleClearFile = () => {
    setSelectedFileName('');
    setSelectedMimeType('');
    setFileBase64('');
    setPreviewDataUrl('');
  };

  const handleAnalyze = async () => {
    if (!fileBase64 && !reportText.trim()) {
      setErrorMsg(
        tr(
          'Upload a report file (image or PDF) or paste report text to analyze.',
          'ஆய்வு செய்ய ஒரு அறிக்கை கோப்பை (படம் அல்லது PDF) பதிவேற்றவும் அல்லது உரையை ஒட்டவும்.'
        )
      );
      return;
    }

    setAnalyzing(true);
    setErrorMsg(null);
    setSavedToVault(false);

    try {
      const result = await analyzeMedicalReportStructured({
        fileBase64: fileBase64 || undefined,
        mimeType: selectedMimeType || undefined,
        reportText: reportText.trim() || undefined,
        reportType: reportType === 'AUTO' ? undefined : reportType,
        userQuestion: userQuestion.trim() || undefined,
        languageCode: language,
      });
      setAnalysis(result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : tr('Unable to analyze medical report.', 'மருத்துவ அறிக்கையை ஆய்வு செய்ய முடியவில்லை.')
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveToVault = async () => {
    if (!analysis || savedToVault || savingRecord) return;
    setSavingRecord(true);
    setErrorMsg(null);
    try {
      let fileFormat = 'PDF';
      if (selectedMimeType.includes('png')) fileFormat = 'PNG';
      else if (selectedMimeType.includes('jpeg') || selectedMimeType.includes('jpg'))
        fileFormat = 'JPG';

      const markerDigest = analysis.markers
        .slice(0, 5)
        .map((m) => `${m.name}: ${m.observedValue} (${m.status})`)
        .join('; ');
      const combinedSummary = markerDigest
        ? `${analysis.plainLanguageSummary} Key findings: ${markerDigest}`
        : analysis.plainLanguageSummary;

      await onSaveToRecords({
        title: analysis.reportTitle.slice(0, 120) || 'Analyzed Medical Report',
        category: analysis.reportCategory,
        fileFormat,
        summary: combinedSummary.slice(0, 1000),
        recordDate: new Date().toISOString().slice(0, 10),
      });
      setSavedToVault(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : tr('Could not save report to vault.', 'அறிக்கையைப் பெட்டகத்தில் சேமிக்க முடியவில்லை.')
      );
    } finally {
      setSavingRecord(false);
    }
  };

  const handleDownloadSummary = () => {
    if (!analysis) return;
    const lines = [
      `LIFECARE MEDICAL REPORT SUMMARY`,
      `Title: ${analysis.reportTitle}`,
      `Category: ${categoryLabels[analysis.reportCategory]}`,
      `Generated: ${new Date().toLocaleString()}`,
      '',
      'PLAIN-LANGUAGE SUMMARY:',
      analysis.plainLanguageSummary,
      '',
    ];

    if (analysis.urgentWarning && analysis.urgentNotice) {
      lines.push('URGENT NOTICE:', analysis.urgentNotice, '');
    }

    if (analysis.markers.length > 0) {
      lines.push('KEY BIOMARKERS / FINDINGS:');
      for (const marker of analysis.markers) {
        lines.push(
          `- ${marker.name}: ${marker.observedValue} [Ref: ${marker.referenceRange}] (${marker.status}) — ${marker.explanation}`
        );
      }
      lines.push('');
    }

    if (analysis.questionsForDoctor.length > 0) {
      lines.push('QUESTIONS FOR YOUR DOCTOR:');
      analysis.questionsForDoctor.forEach((q, idx) => lines.push(`${idx + 1}. ${q}`));
      lines.push('');
    }

    if (analysis.nextSteps.length > 0) {
      lines.push('SUGGESTED NEXT STEPS:');
      analysis.nextSteps.forEach((s, idx) => lines.push(`${idx + 1}. ${s}`));
      lines.push('');
    }

    lines.push(`Disclaimer: ${isTamil ? DISCLAIMERS_TA.AI_SAFETY : DISCLAIMERS.AI_SAFETY}`);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(analysis.reportTitle || 'medical-report')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 48)}-summary.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const normalCount = analysis?.markers.filter((m) => m.status === 'NORMAL').length ?? 0;
  const flaggedCount =
    analysis?.markers.filter((m) => m.status === 'HIGH' || m.status === 'LOW').length ?? 0;
  const reviewCount = analysis?.markers.filter((m) => m.status === 'NEEDS_REVIEW').length ?? 0;

  return (
    <div>
      <LifeCareModuleTopBar
        title={tr('Medical Report Analyzer', 'மருத்துவ அறிக்கை ஆய்வாளர்')}
        subtitle={tr(
          'Structured lab & prescription breakdown',
          'ஆய்வக & மருந்துச்சீட்டு எளிய விளக்கம்'
        )}
        onBack={onBack}
      />

      <div className="p-4 sm:p-6 space-y-4">
        <SafetyNoticeBanner text={isTamil ? DISCLAIMERS_TA.AI_SAFETY : DISCLAIMERS.AI_SAFETY} />

        {/* Input Card */}
        <LifeCareCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileSearch className="h-5 w-5 text-[#1677E8] dark:text-[#60A5FA]" />
              <h2 className="font-bold text-base">
                {tr('Upload or Paste Medical Report', 'மருத்துவ அறிக்கையைப் பதிவேற்றவும் அல்லது ஒட்டவும்')}
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {LANGUAGE_OPTIONS.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                    language === lang.code
                      ? 'bg-[#1677E8] text-white border-[#1677E8]'
                      : 'border-[#CBD5E1] dark:border-[#334155] hover:bg-[#EAF0F8] dark:hover:bg-[#1E2D45]'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          {/* Report Category Chips */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
              {tr('Report Type', 'அறிக்கை வகை')}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {reportTypeOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReportType(opt.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors ${
                    reportType === opt.id
                      ? 'bg-[#14B8A6]/15 text-[#08423C] dark:text-[#2DD4BF] border-[#14B8A6]'
                      : 'border-[#CBD5E1]/80 dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8] hover:border-[#1677E8]/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* File Upload Dropzone */}
          <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320]/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-xl bg-[#DCEBFF] dark:bg-[#123769] text-[#1677E8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                  <Upload className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {selectedFileName ||
                      tr('Upload Lab PDF or Report Photo', 'ஆய்வக PDF அல்லது அறிக்கை படத்தைப் பதிவேற்று')}
                  </div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {tr(
                      'Supports JPG, PNG, WEBP, or PDF up to 10 MB',
                      '10 MB வரை JPG, PNG, WEBP அல்லது PDF ஆதரவு'
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label className="cursor-pointer rounded-xl bg-white dark:bg-[#131F33] border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-xs font-semibold hover:border-[#1677E8] transition-colors">
                  {selectedFileName
                    ? tr('Replace File', 'கோப்பை மாற்று')
                    : tr('Choose File', 'கோப்பைத் தேர்ந்தெடு')}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {selectedFileName && (
                  <button
                    type="button"
                    onClick={handleClearFile}
                    aria-label={tr('Clear uploaded file', 'பதிவேற்றிய கோப்பை நீக்கு')}
                    className="h-9 w-9 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#131F33] flex items-center justify-center text-[#DC3545] hover:bg-[#FEE2E2]/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {previewDataUrl && (
              <div className="pt-1">
                <img
                  src={previewDataUrl}
                  alt={tr('Uploaded medical report preview', 'பதிவேற்றிய அறிக்கை முன்னோட்டம்')}
                  className="max-h-48 rounded-xl border border-[#CBD5E1]/70 dark:border-[#334155] object-contain bg-white dark:bg-[#131F33]"
                />
              </div>
            )}

            {selectedFileName && !previewDataUrl && (
              <div className="inline-flex items-center gap-2 rounded-lg bg-white dark:bg-[#131F33] border border-[#CBD5E1]/70 dark:border-[#334155] px-3 py-1.5 text-xs font-medium">
                <FileText className="h-4 w-4 text-[#14B8A6]" />
                <span>
                  {tr('PDF attached for multimodal analysis', 'ஆய்வுக்கு PDF இணைக்கப்பட்டது')}
                </span>
              </div>
            )}
          </div>

          {/* Text Paste & Sample */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="report-text-input"
                className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]"
              >
                {tr(
                  'Or Paste Lab Values / Prescription Text',
                  'அல்லது ஆய்வக மதிப்புகள் / மருந்துச்சீட்டு உரையை ஒட்டவும்'
                )}
              </label>
              <button
                type="button"
                onClick={() => {
                  setReportText(SAMPLE_LAB_PANEL);
                  setErrorMsg(null);
                }}
                className="text-xs font-semibold text-[#1677E8] dark:text-[#60A5FA] hover:underline"
              >
                {tr('Load Sample Lab Panel', 'மாதிரி ஆய்வக அறிக்கையை ஏற்று')}
              </button>
            </div>
            <textarea
              id="report-text-input"
              rows={5}
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              placeholder={tr(
                'Paste lab test rows (e.g., Hemoglobin 10.8 g/dL, HbA1c 6.9%), discharge notes, or prescription lines...',
                'ஆய்வக பரிசோதனை வரிகள் (எ.கா., Hemoglobin 10.8 g/dL, HbA1c 6.9%) அல்லது மருந்துச்சீட்டு குறிப்புகளை ஒட்டவும்...'
              )}
              className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1677E8]"
            />
          </div>

          {/* Optional Focus Question */}
          <div className="space-y-1.5">
            <label
              htmlFor="report-question-input"
              className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]"
            >
              {tr(
                'Optional Question (e.g., "Are any values out of range?")',
                'விருப்பக் கேள்வி (எ.கா., "எந்த அளவுகளாவது அதிகமாக உள்ளதா?")'
              )}
            </label>
            <input
              id="report-question-input"
              type="text"
              value={userQuestion}
              onChange={(e) => setUserQuestion(e.target.value)}
              placeholder={tr(
                'Focus on anything specific you want explained...',
                'குறிப்பாக விளக்க வேண்டிய பகுதியைக் குறிப்பிடவும்...'
              )}
              className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F5F8FC] dark:bg-[#0B1320] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1677E8]"
            />
          </div>

          {errorMsg && <SafetyNoticeBanner text={errorMsg} isUrgent />}

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing || (!fileBase64 && !reportText.trim())}
            className="w-full rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] disabled:opacity-50 text-white font-semibold py-3 px-4 flex items-center justify-center gap-2 transition-colors"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>{tr('Analyzing Medical Report...', 'மருத்துவ அறிக்கையை ஆய்வு செய்கிறது...')}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                <span>{tr('Analyze Report', 'அறிக்கையை ஆய்வு செய்')}</span>
              </>
            )}
          </button>
        </LifeCareCard>

        {/* Empty State before first analysis */}
        {!analysis && !analyzing && (
          <EmptyStateCard
            icon={FileCheck2}
            title={tr('Ready to Decode Your Report', 'உங்கள் அறிக்கையை விளக்கத் தயார்')}
            subtitle={tr(
              'Upload a blood test PDF, prescription photo, or load the sample lab panel above to see a clear breakdown of markers, plain-English explanations, and doctor questions.',
              'ரத்தப் பரிசோதனை PDF, மருந்துச்சீட்டு படம் அல்லது மேலே உள்ள மாதிரி அறிக்கையைப் பயன்படுத்தி எளிய விளக்கம் மற்றும் மருத்துவருக்கான கேள்விகளைப் பெறுங்கள்.'
            )}
          />
        )}

        {/* Structured Analysis Results */}
        {analysis && (
          <div className="space-y-4">
            {analysis.urgentWarning && analysis.urgentNotice && (
              <div className="rounded-2xl bg-[#FEE2E2] dark:bg-red-950/60 border border-[#DC3545]/40 p-4 space-y-3">
                <div className="flex items-start gap-2.5 text-[#991B1B] dark:text-red-200">
                  <AlertTriangle className="h-5 w-5 text-[#DC3545] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-bold text-sm">
                      {tr('Urgent Medical Attention Recommended', 'உடனடி மருத்துவ கவனிப்பு பரிந்துரைக்கப்படுகிறது')}
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed">{analysis.urgentNotice}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenSos}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#DC3545] hover:bg-red-700 text-white text-xs font-semibold px-4 py-2 transition-colors"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>{tr('Open Emergency SOS', 'அவசர SOS திற')}</span>
                </button>
              </div>
            )}

            {/* Plain-Language Summary Card */}
            <LifeCareCard className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <StatusBadge text={categoryLabels[analysis.reportCategory]} tone="TEAL" />
                  <h3 className="text-lg font-bold pt-1">{analysis.reportTitle}</h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {normalCount > 0 && (
                    <StatusBadge
                      text={`${normalCount} ${tr('Normal', 'சாதாரணம்')}`}
                      tone="SUCCESS"
                    />
                  )}
                  {flaggedCount > 0 && (
                    <StatusBadge
                      text={`${flaggedCount} ${tr('Out of Range', 'வரம்புக்கு வெளியே')}`}
                      tone="WARNING"
                    />
                  )}
                  {reviewCount > 0 && (
                    <StatusBadge
                      text={`${reviewCount} ${tr('Review', 'ஆய்வு')}`}
                      tone="EMERGENCY"
                    />
                  )}
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#334155] dark:text-[#E2E8F0]">
                {analysis.plainLanguageSummary}
              </p>

              {/* Export & Save Actions */}
              <div className="pt-2 border-t border-[#CBD5E1]/50 dark:border-[#334155] flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveToVault}
                  disabled={savingRecord || savedToVault}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    savedToVault
                      ? 'bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-950/70 dark:text-emerald-300'
                      : 'bg-[#1677E8] hover:bg-[#0E56B3] text-white disabled:opacity-60'
                  }`}
                >
                  {savingRecord ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : savedToVault ? (
                    <BookmarkCheck className="h-4 w-4" />
                  ) : (
                    <BookmarkPlus className="h-4 w-4" />
                  )}
                  <span>
                    {savedToVault
                      ? tr('Saved to Records Vault', 'பதிவுப் பெட்டகத்தில் சேமிக்கப்பட்டது')
                      : tr('Save to Records Vault', 'பதிவுப் பெட்டகத்தில் சேமி')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadSummary}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#131F33] hover:bg-[#EAF0F8] dark:hover:bg-[#1E2D45] px-3.5 py-2 text-xs font-semibold transition-colors"
                >
                  <Download className="h-4 w-4" />
                  <span>{tr('Download Summary (.txt)', 'சுருக்கத்தைப் பதிவிறக்கு (.txt)')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#131F33] hover:bg-[#EAF0F8] dark:hover:bg-[#1E2D45] px-3.5 py-2 text-xs font-semibold transition-colors"
                >
                  <Printer className="h-4 w-4" />
                  <span>{tr('Print', 'அச்சிடு')}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenAppointments}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#14B8A6] text-[#08423C] dark:text-[#2DD4BF] hover:bg-[#14B8A6]/10 px-3.5 py-2 text-xs font-semibold transition-colors"
                >
                  <Calendar className="h-4 w-4" />
                  <span>{tr('Book Doctor', 'மருத்துவர் முன்பதிவு')}</span>
                </button>
              </div>
            </LifeCareCard>

            {/* Biomarker Breakdown */}
            {analysis.markers.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-base font-bold flex items-center gap-2">
                  <ClipboardList className="h-5 w-5 text-[#1677E8]" />
                  <span>
                    {tr('Key Markers & Findings', 'முக்கிய அளவீடுகள் & முடிவுகள்')} (
                    {analysis.markers.length})
                  </span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {analysis.markers.map((marker, idx) => {
                    const badge = getMarkerBadge(marker.status, isTamil);
                    return (
                      <LifeCareCard key={`${marker.name}-${idx}`} className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-sm">{marker.name}</div>
                          <StatusBadge text={badge.label} tone={badge.tone} />
                        </div>
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
                          <span className="font-semibold text-base tabular-nums">
                            {marker.observedValue}
                          </span>
                          <span className="text-[#64748B] dark:text-[#94A3B8]">
                            {tr('Ref:', 'சாதாரணம்:')} {marker.referenceRange}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                          {marker.explanation}
                        </p>
                      </LifeCareCard>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Doctor Questions & Next Steps */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analysis.questionsForDoctor.length > 0 && (
                <LifeCareCard className="space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <HelpCircle className="h-4 w-4 text-[#1677E8]" />
                    <span>{tr('Questions to Ask Your Doctor', 'மருத்துவரிடம் கேட்க வேண்டிய கேள்விகள்')}</span>
                  </div>
                  <ul className="space-y-2">
                    {analysis.questionsForDoctor.map((q, i) => (
                      <li
                        key={i}
                        className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] flex items-start gap-2"
                      >
                        <span className="font-bold text-[#1677E8] shrink-0">{i + 1}.</span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </LifeCareCard>
              )}

              {analysis.nextSteps.length > 0 && (
                <LifeCareCard className="space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    <span>{tr('Suggested Next Steps', 'பரிந்துரைக்கப்பட்ட அடுத்த படிகள்')}</span>
                  </div>
                  <ul className="space-y-2">
                    {analysis.nextSteps.map((step, i) => (
                      <li
                        key={i}
                        className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] flex items-start gap-2"
                      >
                        <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </LifeCareCard>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
