import { FileJson2 } from 'lucide-react';

interface EmptyContentStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function EmptyContentState({
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}: EmptyContentStateProps) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-slate-400/25 bg-[#101827]/50 backdrop-blur-sm flex flex-col items-center justify-center text-center ${
        compact ? 'px-5 py-7' : 'px-6 py-14'
      }`}
    >
      <div className="w-11 h-11 rounded-xl bg-[#1E293B] border border-slate-400/15 flex items-center justify-center mb-3.5 shadow-inner">
        <FileJson2
          className={`${compact ? 'w-5 h-5' : 'w-5 h-5'} text-[#94A3B8]`}
          aria-hidden="true"
        />
      </div>
      <h3 className={`${compact ? 'text-sm' : 'text-base'} font-semibold text-[#F8FAFC]`}>
        {title}
      </h3>
      <p className="text-sm text-[#94A3B8] mt-1.5 max-w-md leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-400/20 bg-[#1E293B] text-[#F8FAFC] hover:border-[#3B82F6]/50 hover:bg-[#243247] transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
