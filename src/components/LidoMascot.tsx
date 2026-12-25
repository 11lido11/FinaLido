import { memo, useState } from 'react';
import { BookOpen, Flame, Sparkles, X } from 'lucide-react';
import { MASCOT_IMAGES, type MascotMode, useMascot } from '../context/MascotContext';
import { useLanguage } from '../i18n/LanguageContext';

interface LidoMascotProps {
  onReviewConcept?: (skillId: string) => void;
  suppressBubble?: boolean;
}

const BUBBLE_ACCENT_CLASS: Record<MascotMode, string> = {
  sleep: 'border-white/[0.12] bg-[#0F1624]',
  thinking: 'border-[#38BDF8]/40 bg-[#0F1624]/97',
  notice: 'border-[#06B6D4]/45 bg-[#0F1624]',
  clap: 'border-[#10B981]/45 bg-[#0F1624]',
  wow: 'border-[#F59E0B]/50 bg-[#0F1624]',
  alert: 'border-[#F59E0B]/55 bg-[#0F1624]',
};

const MODE_EMOJI_FALLBACK: Record<MascotMode, string> = {
  sleep: '😴',
  thinking: '🤔',
  notice: '👀',
  clap: '👏',
  wow: '🤩',
  alert: '🚨',
};

const LATIN_TOKEN_RE = /(\b(?:GPA|Streak)\b|\d+%)/g;

function renderBubbleMessage(text: string, isRTL: boolean) {
  if (!isRTL || !LATIN_TOKEN_RE.test(text)) return text;
  LATIN_TOKEN_RE.lastIndex = 0;
  const parts = text.split(LATIN_TOKEN_RE);
  return parts.map((part, i) =>
    part && (part === 'GPA' || part === 'Streak' || /^\d+%$/.test(part)) ? (
      <span key={i} dir="ltr" className="ltr-isolate">
        {part}
      </span>
    ) : (
      part
    )
  );
}

export const LidoMascot = memo(function LidoMascot({
  onReviewConcept,
  suppressBubble = false,
}: LidoMascotProps) {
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

  if (!isSessionActive) return null;

  const imageSrc =
    mode === 'alert'
      ? `${import.meta.env.BASE_URL}mascot/lido-alert.png`
      : MASCOT_IMAGES[mode];
  const imageFailed = Boolean(failedSrcs[imageSrc]);

  const isAlert = mode === 'alert' && Boolean(activeSkillId);
  const showBubble = !suppressBubble && Boolean(message);
  const showStreakBadge =
    streak >= 2 && mode !== 'alert' && mode !== 'thinking' && mode !== 'sleep';
  const reviewBtnLabel = lang === 'ar' ? 'راجع الشرح المبسّط' : 'Review Concept';
  const dismissAria = lang === 'ar' ? 'إغلاق رسالة ليدو' : 'Dismiss Lido message';
  const avatarAlt = lang === 'ar' ? 'ليدو مساعد المذاكرة' : 'Lido study mascot';

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      data-testid="lido-mascot"
      data-mascot-mode={mode}
      data-reaction-tick={reactionTick}
      className={`print-hide fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] md:bottom-4 z-30 flex flex-col items-end gap-2 pointer-events-none ${
        isRTL ? 'left-3 sm:left-5' : 'right-3 sm:right-5'
      }`}
    >
      {/* Speech Bubble stacked cleanly ABOVE Lido so it never overlaps quiz buttons */}
      {showBubble && (
        <div
          key={`bubble-${reactionTick}`}
          role={isAlert ? 'alert' : 'status'}
          aria-live="polite"
          className={`mascot-bubble pointer-events-auto animate-mascot-bubble relative max-w-[235px] sm:max-w-[280px] rounded-2xl border px-3.5 py-2.5 shadow-[0_14px_32px_-12px_rgba(0,0,0,0.85)] ${BUBBLE_ACCENT_CLASS[mode]}`}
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
            <p className="text-xs sm:text-[13px] font-semibold text-[#F8FAFC] leading-snug break-words">
              {message ? renderBubbleMessage(message, isRTL) : null}
            </p>

            {showStreakBadge && (
              <div className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-2 py-0.5 text-[10px] font-bold text-[#FBBF24] tabular-nums">
                {mode === 'wow' ? (
                  <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                ) : (
                  <Flame className="w-2.5 h-2.5" aria-hidden="true" />
                )}
                <span>{lang === 'ar' ? `سلسلة ${streak}` : `${streak} streak`}</span>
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
                className="mascot-review-btn inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/18 px-2.5 py-1.5 text-[11px] font-semibold text-[#FDE68A] hover:bg-[#F59E0B]/28 transition-colors cursor-pointer"
              >
                <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{reviewBtnLabel}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Borderless transparent PNG mascot with fixed layout box; animates strictly via GPU transform/opacity */}
      <button
        key={`avatar-${mode}-${reactionTick}`}
        type="button"
        onClick={() => {
          if (showBubble) dismissBubble();
        }}
        aria-label={showBubble ? dismissAria : avatarAlt}
        className={`pointer-events-auto relative shrink-0 w-24 h-24 sm:w-32 sm:h-32 lg:w-36 lg:h-36 flex items-center justify-center bg-transparent border-0 p-0 shadow-none focus-visible:rounded-xl will-change-transform origin-bottom transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none motion-reduce:animate-none hover:scale-105 cursor-pointer ${
          mode === 'sleep'
            ? 'scale-[0.84] opacity-90 hover:opacity-100'
            : mode === 'thinking'
            ? 'scale-100 opacity-100'
            : 'scale-100 animate-mascot-pop opacity-100'
        }`}
      >
        {!imageFailed ? (
          <img
            src={imageSrc}
            alt={avatarAlt}
            draggable={false}
            decoding="async"
            className="w-full h-full object-contain select-none"
            onError={() =>
              setFailedSrcs((prev) =>
                prev[imageSrc] ? prev : { ...prev, [imageSrc]: true }
              )
            }
          />
        ) : (
          <span aria-hidden="true" className="text-4xl sm:text-5xl leading-none select-none">
            {MODE_EMOJI_FALLBACK[mode]}
          </span>
        )}
      </button>
    </div>
  );
});
