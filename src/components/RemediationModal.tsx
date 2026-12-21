import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, ChevronDown, ExternalLink, LifeBuoy, Play, X } from 'lucide-react';
import type { Question, SkillDefinition } from '../types/curriculum';
import { getLessonByIds } from '../data/registry';
import { normalizeBooleanAnswer } from '../engine/assessmentEngine';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import { useLanguage } from '../i18n/LanguageContext';
import { BlockRenderer } from './BlockRenderer';
import { hasMathDelimiters, MathText } from './MathText';

interface RemediationModalProps {
  open: boolean;
  skill: SkillDefinition | null;
  subjectId?: string;
  subjectTitle?: string;
  question?: Question | null;
  consecutiveWrong: number;
  language: 'bilingual' | 'en';
  onClose: () => void;
  onOpenLesson?: (subjectId: string, lessonId: string) => void;
  onStartMiniQuiz: (skillId: string) => void;
  onMarkReviewed: (skillId: string) => void;
}

function formatCorrectAnswerText(question: Question, isRTL: boolean): string {
  if (question.type === 'mcq' && question.options && question.options.length > 0) {
    const target = String(question.correctAnswer).trim().toLowerCase();
    const matched = question.options.find(
      (opt) => opt.id.trim().toLowerCase() === target
    );
    return matched ? matched.text : question.correctAnswer;
  }
  if (question.type === 'tf') {
    const norm = normalizeBooleanAnswer(question.correctAnswer);
    if (norm === 'true') return isRTL ? 'صواب (True)' : 'True';
    if (norm === 'false') return isRTL ? 'خطأ (False)' : 'False';
  }
  return question.correctAnswer;
}

function isRedundantExplanation(explanation: string, correctAnswerText: string): boolean {
  const clean = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/[.،,:;()[\]"'`]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const exp = clean(explanation);
  const ans = clean(correctAnswerText);
  if (!exp) return true;
  if (!ans) return false;
  if (exp === ans) return true;

  const prefixes = [
    'الإجابة الصحيحة',
    'الاجابة الصحيحة',
    'الإجابة الصح',
    'الاجابة الصح',
    'الجواب الصحيح',
    'correct answer',
    'answer',
  ];
  for (const prefix of prefixes) {
    if (exp === `${prefix} ${ans}`) return true;
  }
  return false;
}

export function RemediationModal({
  open,
  skill,
  subjectId,
  subjectTitle,
  question,
  consecutiveWrong,
  language,
  onClose,
  onOpenLesson,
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
  }, [open, skill?.id, question?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!rendered || !skill) return null;

  const resolvedLesson =
    question?.lessonId && subjectId ? getLessonByIds(subjectId, question.lessonId) : undefined;
  const correctAnswerText = question ? formatCorrectAnswerText(question, isRTL) : '';
  const showQuestionExplanation =
    question && !isRedundantExplanation(question.explanation, correctAnswerText);
  const hasSkillSummary =
    Boolean(skill.simplifiedExplanation && skill.simplifiedExplanation.length > 0) ||
    Boolean(skill.description);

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
              {question ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
                    <h3 className="text-sm font-semibold text-[#F8FAFC]">
                      {isRTL
                        ? 'شرح السؤال اللي غلطت فيه'
                        : 'Explanation for the question you missed'}
                    </h3>
                    {resolvedLesson && onOpenLesson && subjectId && (
                      <button
                        type="button"
                        onClick={() => onOpenLesson(subjectId, resolvedLesson.lesson.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border border-[#06B6D4]/40 bg-[#06B6D4]/12 text-[#22D3EE] hover:border-[#06B6D4] transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{isRTL ? 'افتح الدرس المرتبط' : 'Open Linked Lesson'}</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    <p
                      dir="auto"
                      className="modal-body-ink text-sm font-medium text-[#F8FAFC]/90 leading-relaxed"
                    >
                      <MathText text={question.prompt} />
                    </p>

                    {question.codeSnippet && (
                      <div
                        dir="ltr"
                        className="code-surface ltr-isolate rounded-xl border border-slate-400/15 bg-[#0B1120] overflow-hidden"
                      >
                        <pre className="p-3.5 overflow-x-auto text-xs leading-relaxed font-mono text-[#E2E8F0]">
                          <code>{question.codeSnippet}</code>
                        </pre>
                      </div>
                    )}

                    <div className="rounded-lg border border-[#10B981]/35 bg-[#10B981]/12 px-3.5 py-2.5 space-y-1">
                      <p className="text-[11px] font-bold text-[#34D399]">
                        {isRTL ? 'الإجابة الصحيحة' : 'Correct Answer'}
                      </p>
                      <p
                        dir="auto"
                        className={`text-sm font-semibold text-[#F8FAFC] leading-relaxed ${
                          question.type === 'short' && !hasMathDelimiters(correctAnswerText)
                            ? 'ltr-isolate font-mono text-left'
                            : ''
                        }`}
                      >
                        <MathText text={correctAnswerText} />
                      </p>
                    </div>

                    {showQuestionExplanation && (
                      <p
                        dir="auto"
                        className="modal-body-ink text-sm text-[#CBD5E1] leading-relaxed"
                      >
                        <MathText text={question.explanation} />
                      </p>
                    )}
                  </div>

                  {hasSkillSummary && (
                    <details className="group rounded-lg border border-white/[0.08] bg-[#0F1624] overflow-hidden">
                      <summary className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
                        <span>
                          {isRTL ? 'عرض الملخص العام للمهارة' : 'View General Skill Summary'}
                        </span>
                        <ChevronDown
                          className="w-4 h-4 shrink-0 transition-transform group-open:rotate-180"
                          aria-hidden="true"
                        />
                      </summary>
                      <div className="px-3.5 pb-3.5 pt-2 border-t border-white/[0.06]">
                        {skill.simplifiedExplanation && skill.simplifiedExplanation.length > 0 ? (
                          <BlockRenderer blocks={skill.simplifiedExplanation} language={language} />
                        ) : (
                          <p dir="auto" className="text-sm text-[#94A3B8] leading-relaxed">
                            {skill.description}
                          </p>
                        )}
                      </div>
                    </details>
                  )}
                </>
              ) : (
                <>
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
                </>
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
