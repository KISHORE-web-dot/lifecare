import React, { Component, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Baby,
  Building2,
  Calendar,
  Droplets,
  FileHeart,
  FileSearch,
  HeartPulse,
  Info,
  Loader2,
  Pill,
  ShieldAlert,
  Sparkles,
  Store,
  UserCheck,
  Video,
  Wallet,
  Brain,
  HeartHandshake,
  X,
  type LucideIcon,
} from 'lucide-react';
import { type AppScreenId } from '../types/models';
import { formatReadableError } from '../firebase';
import { useI18n } from '../LanguageContext';

export const DISCLAIMERS = {
  EMERGENCY_SOS:
    'LifeCare SOS alerts your authorized contacts and shows nearby hospitals. It does not replace local emergency services (112 / 911 / 108).',
  AI_SAFETY:
    'AI Health Assistant offers general educational guidance only. It does not diagnose conditions, prescribe medicines, or replace a licensed doctor.',
  COST_ESTIMATE:
    'All healthcare cost figures are indicative estimates for comparison and not guaranteed final hospital quotations.',
  VITALS:
    'Health readings are tracked for personal monitoring and doctor sharing. LifeCare does not automatically diagnose diseases.',
};

export interface HealthModuleTile {
  id: AppScreenId;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  colorClass: string;
  bgClass: string;
}

export const ALL_FIFTEEN_MODULES: HealthModuleTile[] = [
  {
    id: 'MEDICINES',
    title: 'Medicine',
    subtitle: 'Reminders & stock',
    icon: Pill,
    colorClass: 'text-[#1677E8]',
    bgClass: 'bg-[#1677E8]/12',
  },
  {
    id: 'APPOINTMENTS',
    title: 'Doctors',
    subtitle: 'Book & consult',
    icon: Calendar,
    colorClass: 'text-[#14B8A6]',
    bgClass: 'bg-[#14B8A6]/12',
  },
  {
    id: 'HEALTH_TRACKER',
    title: 'Vitals',
    subtitle: 'BP, glucose & PDF',
    icon: HeartPulse,
    colorClass: 'text-[#DC3545]',
    bgClass: 'bg-[#DC3545]/12',
  },
  {
    id: 'MENTAL_HEALTH',
    title: 'Mind Care',
    subtitle: 'Mood & breathing',
    icon: Brain,
    colorClass: 'text-violet-600 dark:text-violet-400',
    bgClass: 'bg-violet-500/12',
  },
  {
    id: 'EMERGENCY_SOS',
    title: 'SOS Help',
    subtitle: 'Emergency & ID',
    icon: ShieldAlert,
    colorClass: 'text-[#DC3545]',
    bgClass: 'bg-[#DC3545]/14',
  },
  {
    id: 'AI_ASSISTANT',
    title: 'AI Health',
    subtitle: 'Symptom & reports',
    icon: Sparkles,
    colorClass: 'text-[#1677E8]',
    bgClass: 'bg-[#1677E8]/12',
  },
  {
    id: 'MEDICAL_RECORDS',
    title: 'Records',
    subtitle: 'Vault & sharing',
    icon: FileHeart,
    colorClass: 'text-[#14B8A6]',
    bgClass: 'bg-[#14B8A6]/12',
  },
  {
    id: 'BLOOD_DONOR',
    title: 'Blood Bank',
    subtitle: 'Donors & requests',
    icon: Droplets,
    colorClass: 'text-rose-700 dark:text-rose-400',
    bgClass: 'bg-rose-600/12',
  },
  {
    id: 'RURAL_CARE',
    title: 'Rural Care',
    subtitle: 'Tamil/EN telecare',
    icon: Video,
    colorClass: 'text-[#16A34A]',
    bgClass: 'bg-[#16A34A]/12',
  },
  {
    id: 'WOMENS_HEALTH',
    title: 'Women Care',
    subtitle: 'Cycle & maternity',
    icon: HeartHandshake,
    colorClass: 'text-pink-600 dark:text-pink-400',
    bgClass: 'bg-pink-500/12',
  },
  {
    id: 'ELDERLY_CARE',
    title: 'Elderly',
    subtitle: 'Large UI & alerts',
    icon: UserCheck,
    colorClass: 'text-[#D97706]',
    bgClass: 'bg-[#D97706]/12',
  },
  {
    id: 'HOSPITAL_QUEUE',
    title: 'Queues',
    subtitle: 'Hospital tokens',
    icon: Building2,
    colorClass: 'text-[#1677E8]',
    bgClass: 'bg-[#1677E8]/12',
  },
  {
    id: 'PHARMACY_FINDER',
    title: 'Pharmacy',
    subtitle: 'Rx & stock check',
    icon: Store,
    colorClass: 'text-[#16A34A]',
    bgClass: 'bg-[#16A34A]/12',
  },
  {
    id: 'CHILD_VACCINATION',
    title: 'Child Vax',
    subtitle: 'Immunizations',
    icon: Baby,
    colorClass: 'text-[#14B8A6]',
    bgClass: 'bg-[#14B8A6]/12',
  },
  {
    id: 'COST_ESTIMATOR',
    title: 'Cost Guide',
    subtitle: 'Indicative compare',
    icon: Wallet,
    colorClass: 'text-slate-600 dark:text-slate-300',
    bgClass: 'bg-slate-500/12',
  },
  {
    id: 'REPORT_ANALYZER',
    title: 'Report Lab',
    subtitle: 'AI lab & Rx scan',
    icon: FileSearch,
    colorClass: 'text-[#1677E8]',
    bgClass: 'bg-[#1677E8]/12',
  },
];

export type BadgeTone = 'INFO' | 'TEAL' | 'SUCCESS' | 'WARNING' | 'EMERGENCY';

export function StatusBadge({
  text,
  tone = 'INFO',
  showVerifiedIcon = false,
}: {
  text: string;
  tone?: BadgeTone;
  showVerifiedIcon?: boolean;
}) {
  const styles: Record<BadgeTone, string> = {
    INFO: 'bg-[#DCEBFF] text-[#0A2E5C] dark:bg-[#123769] dark:text-[#60A5FA]',
    TEAL: 'bg-[#CCFBF1] text-[#08423C] dark:bg-[#0E4440] dark:text-[#2DD4BF]',
    SUCCESS: 'bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-950/70 dark:text-emerald-300',
    WARNING: 'bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/70 dark:text-amber-300',
    EMERGENCY: 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-red-950/70 dark:text-red-300',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[tone]}`}
    >
      {showVerifiedIcon && <BadgeCheck className="h-3.5 w-3.5 shrink-0" />}
      <span>{text}</span>
    </span>
  );
}

export function LifeCareCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/60 dark:border-[#334155] shadow-xs p-4 sm:p-5 space-y-3 ${className}`}
    >
      {children}
    </div>
  );
}

export function SafetyNoticeBanner({
  text,
  isUrgent = false,
  className = '',
}: {
  text: string;
  isUrgent?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl px-3.5 py-3 flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed ${
        isUrgent
          ? 'bg-[#FEE2E2] text-[#991B1B] dark:bg-red-950/60 dark:text-red-200 border border-[#DC3545]/25'
          : 'bg-[#DCEBFF]/75 text-[#0A2E5C] dark:bg-[#123769]/70 dark:text-[#DCEBFF] border border-[#1677E8]/20'
      } ${className}`}
    >
      {isUrgent ? (
        <AlertTriangle className="h-4 w-4 text-[#DC3545] shrink-0 mt-0.5" />
      ) : (
        <Info className="h-4 w-4 text-[#1677E8] dark:text-[#60A5FA] shrink-0 mt-0.5" />
      )}
      <span>{text}</span>
    </div>
  );
}

export function LifeCareModuleTopBar({
  title,
  subtitle,
  onBack,
  actions,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actions?: ReactNode;
}) {
  const { tr } = useI18n();
  return (
    <header className="sticky top-0 z-20 bg-[#F5F8FC]/95 dark:bg-[#0B1320]/95 backdrop-blur border-b border-[#CBD5E1]/50 dark:border-[#334155]/70 px-4 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label={tr('Navigate back', 'பின்செல்')}
            className="h-10 w-10 rounded-xl border border-[#CBD5E1]/70 dark:border-[#334155] bg-white dark:bg-[#131F33] flex items-center justify-center hover:bg-[#EAF0F8] dark:hover:bg-[#1E2D45] transition-colors shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold truncate">{title}</h1>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8] truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </header>
  );
}

export function LoadingCard({ label }: { label?: string }) {
  const { tr } = useI18n();
  return (
    <LifeCareCard>
      <div className="flex items-center gap-3 text-sm text-[#64748B] dark:text-[#94A3B8]">
        <Loader2 className="h-5 w-5 animate-spin text-[#1677E8]" />
        <span>{label || tr('Syncing securely with LifeCare...', 'LifeCare உடன் பாதுகாப்பாக ஒத்திசைக்கிறது...')}</span>
      </div>
    </LifeCareCard>
  );
}

export function EmptyStateCard({
  icon: Icon,
  title,
  subtitle,
  action,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <LifeCareCard>
      <div className="py-5 flex flex-col items-center text-center space-y-2.5">
        <div className="h-14 w-14 rounded-full bg-[#DCEBFF] dark:bg-[#123769] text-[#1677E8] dark:text-[#60A5FA] flex items-center justify-center">
          <Icon className="h-7 w-7" />
        </div>
        <div className="text-base font-semibold">{title}</div>
        <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8] max-w-md">{subtitle}</p>
        {action && <div className="pt-1">{action}</div>}
      </div>
    </LifeCareCard>
  );
}

export function VitalTrendChart({
  values,
  color = '#1677E8',
}: {
  values: number[];
  color?: string;
}) {
  if (values.length === 0) return null;
  const ordered = [...values].reverse();
  const minVal = Math.min(...ordered);
  const maxVal = Math.max(...ordered);
  const span = maxVal - minVal > 0.01 ? maxVal - minVal : 1;
  const w = 420;
  const h = 120;
  const padY = 14;
  const padX = 16;

  const points = ordered.map((v, idx) => {
    const x =
      ordered.length === 1
        ? w / 2
        : padX + (idx / (ordered.length - 1)) * (w - padX * 2);
    const norm = (v - minVal) / span;
    const y = h - padY - norm * (h - padY * 2);
    return { x, y, val: v };
  });

  const polylineStr = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    points.length >= 2
      ? `M ${points[0].x},${h} L ${points.map((p) => `${p.x},${p.y}`).join(' L ')} L ${points[points.length - 1].x},${h} Z`
      : '';

  return (
    <div className="rounded-xl bg-[#EAF0F8]/70 dark:bg-[#1E2D45]/70 p-3">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-32 overflow-visible">
        {[0.2, 0.5, 0.8].map((ratio) => (
          <line
            key={ratio}
            x1={0}
            y1={h * ratio}
            x2={w}
            y2={h * ratio}
            stroke={color}
            strokeOpacity={0.14}
            strokeWidth={1}
          />
        ))}
        {areaPath && <path d={areaPath} fill={color} fillOpacity={0.14} />}
        {points.length >= 2 && (
          <polyline
            fill="none"
            stroke={color}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylineStr}
          />
        )}
        {points.map((pt, i) => (
          <g key={i}>
            <circle cx={pt.x} cy={pt.y} r={5} fill="#FFFFFF" />
            <circle cx={pt.x} cy={pt.y} r={3.5} fill={color} />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { tr } = useI18n();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#131F33] border border-[#CBD5E1]/70 dark:border-[#334155] shadow-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Close dialog', 'உரையாடலை மூடு')}
            className="h-9 w-9 rounded-xl hover:bg-[#EAF0F8] dark:hover:bg-[#1E2D45] flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown) {
    return { hasError: true, message: formatReadableError(error) };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F8FC] dark:bg-[#0B1320] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#131F33] border border-[#DC3545]/30 p-6 space-y-4 shadow-md">
            <SafetyNoticeBanner text={this.state.message} isUrgent />
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full rounded-xl bg-[#1677E8] text-white font-semibold py-2.5 px-4 hover:bg-[#0E56B3]"
            >
              Reload LifeCare
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
