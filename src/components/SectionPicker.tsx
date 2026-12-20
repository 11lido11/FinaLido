import { ALL_SECTIONS, type SectionOption } from '../engine/assessmentEngine';
import { useLanguage } from '../i18n/LanguageContext';

interface SectionPickerProps {
  /** Unique sections for the current selection, with how many questions each has right now. */
  options: readonly SectionOption[];
  /** Question count behind the "All" chip. */
  totalCount: number;
  /** Selected section id (`ALL_SECTIONS` for everything). */
  value: string;
  onChange: (sectionId: string) => void;
  /** Optional heading prefix such as "5." to match the numbered setup steps. */
  numbering?: string;
  className?: string;
}

/**
 * Chip picker for `question.section`, shared by the quiz and exam setup screens.
 * Chips with 0 questions stay visible (so the count is explicit) but are disabled.
 */
export function SectionPicker({
  options,
  totalCount,
  value,
  onChange,
  numbering,
  className = '',
}: SectionPickerProps) {
  const { t } = useLanguage();

  if (options.length === 0) return null;

  const chips: { id: string; label: string; count: number }[] = [
    { id: ALL_SECTIONS, label: t.section.all, count: totalCount },
    ...options.map((o) => ({ id: o.id, label: t.section.names[o.id] ?? o.id, count: o.count })),
  ];

  return (
    <div className={`space-y-2 ${className}`} role="group" aria-label={t.section.label}>
      <span className="block text-sm font-semibold text-[#F8FAFC]">
        {numbering ? `${numbering} ` : ''}
        {t.section.label}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {chips.map((chip) => {
          const active = value === chip.id;
          const empty = chip.id !== ALL_SECTIONS && chip.count === 0;
          return (
            <button
              key={chip.id}
              type="button"
              disabled={empty}
              aria-pressed={active}
              onClick={() => onChange(chip.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors tabular-nums ${
                active
                  ? 'btn-primary-tech'
                  : 'border-white/[0.08] bg-[#070B14]/75 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.18]'
              } ${empty ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer active:scale-[0.97]'}`}
            >
              <span dir="auto">{chip.label}</span>
              <span className="font-mono ltr-isolate opacity-80">{chip.count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
