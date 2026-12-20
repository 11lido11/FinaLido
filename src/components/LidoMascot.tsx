import { useEffect, useState } from 'react';
import { BookOpen, Flame, Sparkles, X } from 'lucide-react';
import { MASCOT_IMAGES, type MascotMode, useMascot } from '../context/MascotContext';
import { useLanguage } from '../i18n/LanguageContext';

interface LidoMascotProps {
  onReviewConcept?: (skillId: string) => void;
}

const MODE_RING_CLASS: Record<MascotMode, string> = {
  sleep: 'border-white/[0.12] shadow-[0_8px_24px_-10px_rgba(0,0,0,0.75)]',
  notice: 'border-[#06B6D4]/55 shadow-[0_0_24px_-6px_rgba(6,182,212,0.55)]',
  clap: 'border-[#10B981]/60 shadow-[0_0_26px_-6px_rgba(16,185,129,0.55)]',
  wow: 'border-[#F59E0B]/65 shadow-[0_0_28px_-6px_rgba(245,158,11,0.6)]',
  alert: 'border-[#F59E0B]/70 shadow-[0_0_28px_-6px_rgba(239,68,68,0.5)]',
};

const BUBBLE_ACCENT_CLASS: Record<MascotMode, string> = {
  sleep: 'border-white/[0.12] bg-[#0F1624]/95',
  notice: 'border-[#06B6D4]/45 bg-[#0F1624]/96',
  clap: 'border-[#10B981]/45 bg-[#0F1624]/96',
  wow: 'border-[#F59E0B]/50 bg-[#0F1624]/96',
  alert: 'border-[#EF4444]/50 bg-[#0F1624]/96',
};

const MODE_EMOJI_FALLBACK: Record<MascotMode, string> = {
  sleep: '😴',
  notice: '👀',
  clap: '👏',
  wow: '🤩',
  alert: '🚨',
};

export function LidoMascot({ onReviewConcept }: LidoMascotProps) {
  const {
    mode,
    streak,
    activeSkillId,
    message,
    reactionTick,
    isSessionActive,
    dismissBubble,
  } = useMascot();
  const { lang, isRTL } = useLanguage();
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  const imageSrc = MASCOT_IMAGES[mode];
  const imageFailed = Boolean(failedSrcs[imageSrc]);

  useEffect(() => {
    // Keep failedSrcs clean if assets change across hot reloads
    if (!isSessionActive) return;
  }, [isSessionActive]);

  if (!isSessionActive) return null;

  const isAlert = mode === 'alert' && Boolean(activeSkillId);
  const showBubble = Boolean(message) && mode !== 'sleep';
  const showStreakBadge = streak >= 2 && mode !== 'alert';
  const reviewBtnLabel = lang === 'ar' ? 'راجع الشرح المبسّط' : 'Review Concept';
  const dismissAria = lang === 'ar' ? 'إغلاق رسالة ليدو' : 'Dismiss Lido message';
  const avatarAlt = lang === 'ar' ? 'ليدو مساعد المذاكرة' : 'Lido study mascot';

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      data-testid="lido-mascot"
      data-mascot-mode={mode}
      data-reaction-tick={reactionTick}
      className={`print-hide fixed bottom-[4.25rem] md:bottom-5 z-30 flex flex-row items-end gap-2.5 sm:gap-3 pointer-events-none ${
        isRTL ? 'left-3 sm:left-5' : 'right-3 sm:right-5'
      }`}
    >
      {/* Speech Bubble keyed by reactionTick so consecutive wow streaks visibly pop/refresh */}
      {showBubble && (
        <div
          key={`bubble-${reactionTick}`}
          role={isAlert ? 'alert' : 'status'}
          aria-live="polite"
          className={`pointer-events-auto animate-mascot-bubble relative max-w-[235px] sm:max-w-[280px] rounded-2xl border px-3.5 py-2.5 backdrop-blur-xl shadow-[0_14px_32px_-12px_rgba(0,0,0,0.85)] ${BUBBLE_ACCENT_CLASS[mode]}`}
        >
          <button
            type="button"
            onClick={dismissBubble}
            aria-label={dismissAria}
            className={`absolute top-1.5 ${
              isRTL ? 'left-1.5' : 'right-1.5'
            } w-5 h-5 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.08] transition-colors cursor-pointer`}
          >
            <X className="w-3 h-3" aria-hidden="true" />
          </button>

          <div className={`${isRTL ? 'pl-6' : 'pr-6'} space-y-2`}>
            <p className="text-xs sm:text-[13px] font-semibold text-[#F8FAFC] leading-snug">
              {message}
            </p>

            {showStreakBadge && (
              <div className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-2 py-0.5 text-[10px] font-bold text-[#FBBF24] tabular-nums">
                {mode === 'wow' ? (
                  <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                ) : (
                  <Flame className="w-2.5 h-2.5" aria-hidden="true" />
                )}
                <span>
                  {lang === 'ar' ? `سلسلة ${streak}` : `${streak} streak`}
                </span>
              </div>
            )}

            {isAlert && activeSkillId && onReviewConcept && (
              <button
                type="button"
                onClick={() => {
                  const targetSkillId = activeSkillId;
                  dismissBubble();
                  onReviewConcept(targetSkillId);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/18 px-2.5 py-1.5 text-[11px] font-semibold text-[#FDE68A] hover:bg-[#F59E0B]/28 transition-colors cursor-pointer"
              >
                <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{reviewBtnLabel}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mascot Avatar */}
      <button
        key={`avatar-${mode}-${reactionTick}`}
        type="button"
        onClick={() => {
          if (showBubble) dismissBubble();
        }}
        aria-label={showBubble ? dismissAria : avatarAlt}
        className={`pointer-events-auto relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 bg-[#0F1624]/92 backdrop-blur-md overflow-hidden flex items-center justify-center shrink-0 transition-transform duration-200 hover:scale-105 cursor-pointer ${
          mode === 'sleep' ? 'opacity-85 hover:opacity-100' : 'animate-mascot-pop opacity-100'
        } ${MODE_RING_CLASS[mode]}`}
      >
        {!imageFailed ? (
          <img
            src={imageSrc}
            alt={avatarAlt}
            className="w-full h-full object-cover select-none"
            draggable={false}
            onError={() =>
              setFailedSrcs((prev) =>
                prev[imageSrc] ? prev : { ...prev, [imageSrc]: true }
              )
            }
          />
        ) : (
          <span
            aria-hidden="true"
            className="text-2xl sm:text-3xl leading-none select-none"
          >
            {MODE_EMOJI_FALLBACK[mode]}
          </span>
        )}
      </button>
    </div>
  );
}
