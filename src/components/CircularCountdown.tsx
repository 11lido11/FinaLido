import { useId } from 'react';
import { Check } from 'lucide-react';
import type { ExamCountdownState } from '../data/examSchedule';
import { useLanguage } from '../i18n/LanguageContext';

export type CircularCountdownSize = 'lg' | 'md' | 'sm';

interface CircularCountdownProps {
  countdown: ExamCountdownState;
  size?: CircularCountdownSize;
  ariaLabel?: string;
  showTickBoxes?: boolean;
  tickLayout?: 'row' | 'stack';
  className?: string;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

const SIZE_CONFIG: Record<
  CircularCountdownSize,
  { px: number; stroke: number; numberClass: string; captionClass: string; iconClass: string }
> = {
  lg: {
    px: 132,
    stroke: 8,
    numberClass: 'text-4xl font-extrabold font-mono leading-none tracking-tight',
    captionClass: 'text-[10px] font-semibold uppercase tracking-[0.06em] mt-1',
    iconClass: 'w-9 h-9',
  },
  md: {
    px: 88,
    stroke: 6,
    numberClass: 'text-2xl font-extrabold font-mono leading-none tracking-tight',
    captionClass: 'text-[9.5px] font-semibold tracking-[0.02em] mt-0.5',
    iconClass: 'w-6 h-6',
  },
  sm: {
    px: 52,
    stroke: 4,
    numberClass: 'text-sm font-bold font-mono leading-none',
    captionClass: 'text-[8px] font-semibold leading-none mt-0.5',
    iconClass: 'w-4 h-4',
  },
};

export function CircularCountdown({
  countdown,
  size = 'md',
  ariaLabel,
  showTickBoxes = false,
  tickLayout = 'stack',
  className = '',
}: CircularCountdownProps) {
  const { t, lang } = useLanguage();
  const filterId = useId().replace(/:/g, '');
  const cfg = SIZE_CONFIG[size];
  const radius = (cfg.px - cfg.stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (countdown.ringProgress / 100) * circumference;

  const isDone = countdown.status === 'done';
  const isOngoing = countdown.status === 'ongoing';
  const shouldPulse = countdown.urgency === 'critical' && !isDone;

  const centerText = isDone
    ? t.schedule.ringDone
    : isOngoing
    ? t.schedule.ringLive
    : countdown.calendarDaysLeft <= 0
    ? '0'
    : String(countdown.calendarDaysLeft);

  const subText = isDone
    ? t.schedule.ringDone
    : isOngoing
    ? t.schedule.ringInProgress
    : countdown.subLabel;

  const ringEl = (
    <div
      dir="ltr"
      className={`ltr-isolate relative inline-flex items-center justify-center shrink-0 ${
        shouldPulse ? 'exam-ring-pulse' : ''
      }`}
      style={{ width: cfg.px, height: cfg.px }}
      role="img"
      aria-label={ariaLabel ?? countdown.label}
    >
      <svg
        width={cfg.px}
        height={cfg.px}
        viewBox={`0 0 ${cfg.px} ${cfg.px}`}
        className="-rotate-90 overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <filter id={`ring-glow-${filterId}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation={size === 'lg' ? 3 : 2} result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle
          cx={cfg.px / 2}
          cy={cfg.px / 2}
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth={cfg.stroke}
        />
        <circle
          cx={cfg.px / 2}
          cy={cfg.px / 2}
          r={radius}
          fill="none"
          stroke={countdown.accentColor}
          strokeWidth={cfg.stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeOpacity={isDone ? 0.65 : 1}
          filter={isDone ? undefined : `url(#ring-glow-${filterId})`}
          style={{
            transition: 'stroke-dashoffset 720ms cubic-bezier(0.22, 1, 0.36, 1), stroke 300ms ease',
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none px-1">
        {isDone ? (
          <>
            <Check
              className={`${cfg.iconClass} text-[#34D399]/85`}
              strokeWidth={2.5}
              aria-hidden="true"
            />
            {size !== 'sm' && (
              <span className={`${cfg.captionClass} text-[#6EE7B7]/85`}>{t.schedule.ringDone}</span>
            )}
          </>
        ) : size === 'sm' ? (
          <span className={`${cfg.numberClass} text-[#F8FAFC] tabular-nums`}>
            {isOngoing ? '!' : countdown.calendarDaysLeft <= 0 ? (lang === 'ar' ? 'اليوم' : '0d') : `${countdown.calendarDaysLeft}${lang === 'ar' ? 'ي' : 'd'}`}
          </span>
        ) : (
          <>
            <span
              className={`${cfg.numberClass} tabular-nums ${
                isOngoing ? 'text-xl tracking-wider text-[#FB7185]' : 'text-[#F8FAFC]'
              }`}
            >
              {centerText}
            </span>
            <span
              className={`${cfg.captionClass} ${
                isOngoing || countdown.calendarDaysLeft <= 1
                  ? 'text-[#FB7185]'
                  : 'text-[#94A3B8]'
              }`}
            >
              {subText}
            </span>
          </>
        )}
      </div>
    </div>
  );

  if (!showTickBoxes || size !== 'lg' || isDone) {
    return (
      <div dir="ltr" className={`ltr-isolate inline-flex items-center justify-center ${className}`}>
        {ringEl}
      </div>
    );
  }

  const units = [
    { key: t.schedule.unitDays, value: pad2(countdown.days) },
    { key: t.schedule.unitHrs, value: pad2(countdown.hours) },
    { key: t.schedule.unitMin, value: pad2(countdown.minutes) },
    { key: t.schedule.unitSec, value: pad2(countdown.seconds) },
  ];

  return (
    <div
      dir="ltr"
      className={`ltr-isolate inline-flex items-center justify-center gap-4 ${
        tickLayout === 'stack' ? 'flex-col' : 'flex-col sm:flex-row'
      } ${className}`}
    >
      {ringEl}

      <div
        className="flex items-center gap-1.5"
        aria-label={
          isOngoing
            ? t.schedule.liveAria(countdown.hours, countdown.minutes, countdown.seconds)
            : t.schedule.upcomingAria(countdown.days, countdown.hours, countdown.minutes, countdown.seconds)
        }
      >
        {units.map((u, idx) => (
          <div key={idx} className="inline-flex items-center gap-1.5">
            <div className="min-w-[44px] sm:min-w-[48px] px-2 py-1.5 rounded-xl bg-[#070B14]/85 border border-white/[0.09] text-center shadow-inner">
              <div className="font-mono text-base sm:text-lg font-bold text-[#F8FAFC] tabular-nums leading-none">
                {u.value}
              </div>
              <div className="text-[9px] font-semibold tracking-[0.06em] text-[#94A3B8] mt-1 leading-none">
                {u.key}
              </div>
            </div>
            {idx < units.length - 1 && (
              <span
                aria-hidden="true"
                className="font-mono text-xs font-bold text-[#64748B] select-none -mx-0.5"
              >
                :
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
