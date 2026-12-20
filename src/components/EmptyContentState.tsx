import { BookOpen } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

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
  const { isRTL } = useLanguage();
  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className={`rounded-2xl border border-dashed border-white/[0.14] bg-[#0F1624]/60 backdrop-blur-md flex flex-col items-center justify-center text-center ${
        compact ? 'px-5 py-8' : 'px-6 py-14'
      }`}
    >
      <div className="w-12 h-12 rounded-2xl bg-[#06B6D4]/10 border border-[#06B6D4]/25 flex items-center justify-center mb-3.5 shadow-inner">
        <BookOpen className="w-5 h-5 text-[#22D3EE]" aria-hidden="true" />
      </div>
      <h3 className={`${compact ? 'text-sm' : 'text-base'} font-bold text-[#F8FAFC]`}>
        {title}
      </h3>
      <p className="text-sm text-[#94A3B8] mt-1.5 max-w-md leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 text-xs font-semibold rounded-xl border border-white/[0.12] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/55 hover:bg-[#141D2F] transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
