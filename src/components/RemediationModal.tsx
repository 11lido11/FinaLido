import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, LifeBuoy, Play, X } from 'lucide-react';
import type { SkillDefinition } from '../types/curriculum';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import { useLanguage } from '../i18n/LanguageContext';
import { BlockRenderer } from './BlockRenderer';

interface RemediationModalProps {
  open: boolean;
  skill: SkillDefinition | null;
  subjectTitle?: string;
  consecutiveWrong: number;
  language: 'bilingual' | 'en';
  onClose: () => void;
  onStartMiniQuiz: (skillId: string) => void;
  onMarkReviewed: (skillId: string) => void;
}

export function RemediationModal({
  open,
  skill,
  subjectTitle,
  consecutiveWrong,
  language,
  onClose,
  onStartMiniQuiz,
  onMarkReviewed,
}: RemediationModalProps) {
  const { isRTL, t } = useLanguage();
  const [showExplanation, setShowExplanation] = useState(false);
  const { rendered, closing } = useAnimatedMount(open, 180);

  useEffect(() => {
    if (open) {
      setShowExplanation(false);
    }
  }, [open, skill?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!rendered || !skill) return null;

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className={`modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B14]/92 ${
        closing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="remediation-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`modal-surface relative z-10 w-full max-w-xl rounded-2xl border border-[#F59E0B]/35 bg-[#0F1624] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col ${
          closing ? 'animate-modal-spring-out' : 'animate-modal-spring-in'
        }`}
      >
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3 sm:gap-3.5 flex-1 min-w-0">
            <img
              src={`${import.meta.env.BASE_URL}mascot/lido-alert.png`}
              alt="Lido alert"
              draggable={false}
              decoding="async"
              className="w-20 h-20 sm:w-24 sm:h-24 object-contain shrink-0 select-none"
            />
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-[#F59E0B]">
                <LifeBuoy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {t.remediation.title} · {t.remediation.missesBadge(Math.max(2, consecutiveWrong))}
                </span>
              </div>
              <h2 id="remediation-title" className="text-base sm:text-lg font-bold text-[#F8FAFC] leading-snug">
                {t.remediation.skillLabel}:{' '}
                <span dir="ltr" className="ltr-isolate text-[#22D3EE]">
                  {skill.name}
                </span>
              </h2>
              {skill.nameAr && (
                <p className="text-xs sm:text-sm text-[#94A3B8]" dir="rtl">
                  {skill.nameAr}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <div className="space-y-2">
            <p className="modal-body-ink text-sm leading-relaxed text-[#F8FAFC]/90">
              {t.remediation.subtitle}
            </p>
            {subjectTitle && (
              <p
                dir="ltr"
                className={`ltr-isolate text-xs font-medium text-[#94A3B8] ${
                  isRTL ? 'text-right' : 'text-left'
                }`}
              >
                {subjectTitle}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setShowExplanation(true)}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                showExplanation
                  ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-[#F8FAFC]'
                  : 'border-white/[0.08] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/55'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
              <span>{t.remediation.openLessonBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => onStartMiniQuiz(skill.id)}
              className="btn-primary-tech inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold cursor-pointer"
            >
              <Play className="w-4 h-4 shrink-0 fill-current" aria-hidden="true" />
              <span>{t.remediation.practiceBtn}</span>
            </button>
          </div>

          {showExplanation && (
            <div className="modal-inset rounded-xl border border-white/[0.08] bg-[#070B14] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
                <h3 className="text-sm font-semibold text-[#F8FAFC]">
                  {isRTL ? 'الشرح المبسّط' : 'Simplified Breakdown'}
                </h3>
              </div>

              {skill.simplifiedExplanation && skill.simplifiedExplanation.length > 0 ? (
                <BlockRenderer blocks={skill.simplifiedExplanation} language={language} />
              ) : (
                <p dir="auto" className="text-sm text-[#94A3B8] leading-relaxed">
                  {skill.description}
                </p>
              )}

              <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#94A3B8]">{t.remediation.triggeredHint}</span>
                <button
                  type="button"
                  onClick={() => {
                    onMarkReviewed(skill.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#10B981] text-[#070B14] hover:bg-[#059669] transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t.remediation.dismissBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
