import { useCountUp } from '../hooks/useCountUp';

interface ProgressRingProps {
  value: number; // 0..100
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  showValue?: boolean;
  className?: string;
}

export function ProgressRing({
  value,
  size = 48,
  strokeWidth = 4,
  color = '#22C55E',
  trackColor = 'rgba(148,163,184,0.16)',
  label,
  showValue = false,
  className = '',
}: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  const animatedValue = useCountUp(clamped, 620);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ?? `${clamped}% progress`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 680ms cubic-bezier(0.22, 1, 0.36, 1)',
            filter: clamped > 0 ? `drop-shadow(0 0 6px ${color}66)` : undefined,
          }}
        />
      </svg>
      {showValue && (
        <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold font-mono text-[#F8FAFC] tabular-nums">
          {animatedValue}%
        </span>
      )}
    </div>
  );
}
