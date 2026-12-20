import type { DifficultyLevel } from '../types/curriculum';
import { useLanguage } from '../i18n/LanguageContext';

interface DifficultyBadgeProps {
  difficulty?: DifficultyLevel;
  className?: string;
}

const DIFFICULTY_STYLES: Record<
  DifficultyLevel,
  { emoji: string; badgeClass: string }
> = {
  easy: {
    emoji: '🌱',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
  },
  medium: {
    emoji: '⚡',
    badgeClass: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
  },
  hard: {
    emoji: '🔥',
    badgeClass: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
  },
};

export function DifficultyBadge({ difficulty, className = '' }: DifficultyBadgeProps) {
  const { t } = useLanguage();
  if (!difficulty) return null;

  const config = DIFFICULTY_STYLES[difficulty];
  if (!config) return null;

  const label =
    difficulty === 'easy'
      ? t.quiz.difficultyEasy
      : difficulty === 'medium'
      ? t.quiz.difficultyMedium
      : t.quiz.difficultyHard;

  return (
    <span
      data-difficulty={difficulty}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 leading-tight ${config.badgeClass} ${className}`}
    >
      <span aria-hidden="true" className="text-[10px] leading-none">
        {config.emoji}
      </span>
      <span>{label}</span>
    </span>
  );
}
