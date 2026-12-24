import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flame,
  MoonStar,
  Play,
  RefreshCw,
  RotateCcw,
  Sigma,
  Target,
  Zap,
} from 'lucide-react';
import { getOrderedLessons, getSubjectById } from '../data/registry';
import { getGroupForChildSubjectId } from '../data/subjectGroups';
import { getSkillStatus } from '../engine/assessmentEngine';
import type { MistakeVaultMap } from '../engine/mistakeVault';
import { buildRetrySessionKey, clearQuizSession, hashQuizKey } from '../engine/quizSession';
import {
  buildRescueQuizQuestions,
  formatRescueHoursLeft,
  getRescueWindowState,
  getSubjectRescueProgress,
  RESCUE_QUIZ_LIMIT,
  resetSubjectRescueProgress,
  saveSubjectRescueProgress,
  type SubjectRescueProgress,
} from '../engine/rescueMode';
import { useNow } from '../hooks/useNow';
import { useLanguage } from '../i18n/LanguageContext';
import { lessonKey, type StudentProgress } from '../types/progress';
import type { Question } from '../types/curriculum';
import type { RouteView } from '../engine/router';
import { EmptyContentState } from '../components/EmptyContentState';
import { hasMathDelimiters, isLikelyLatex, MathFormula, MathText } from '../components/MathText';
import { ProgressRing } from '../components/ProgressRing';
import { QuizRunner } from '../components/QuizRunner';
import { ReportQuestionButton } from '../components/ReportQuestionButton';

interface RescueModePageProps {
  subjectId: string;
  progress: StudentProgress;
  vault: MistakeVaultMap;
  hiddenExamIds?: readonly string[];
  onUpdateProgress: (next: StudentProgress) => void;
  onRecordVaultAnswer: (payload: {
    questionId: string;
    subjectId: string;
    skillId: string;
    isCorrect: boolean;
    userAnswer: string;
  }) => void;
  onTriggerRemediation: (
    subjectId: string,
    skillId: string,
    consecutiveWrong: number,
    questionId?: string
  ) => void;
  onNavigate: (route: RouteView) => void;
  onToast: (message: string, variant?: 'success' | 'info' | 'warning') => void;
  onCelebrate: () => void;
}

type RescueStep = 1 | 2 | 3;

function formatReadableAnswer(q: Question, rawAnswer: string): string {
  if (!rawAnswer) return '—';
  if (q.type === 'mcq' && q.options) {
    const match = q.options.find(
      (o) => o.id.toLowerCase() === rawAnswer.trim().toLowerCase()
    );
    return match ? match.text : rawAnswer;
  }
  if (q.type === 'tf') {
    const lower = rawAnswer.trim().toLowerCase();
    if (lower === 'true' || lower === 't') return 'True';
    if (lower === 'false' || lower === 'f') return 'False';
  }
  return rawAnswer;
}

function getInitialStep(saved: SubjectRescueProgress): RescueStep {
  if (!saved.step1Done) return 1;
  if (!saved.step2Done) return 2;
  return 3;
}

export function RescueModePage({
  subjectId,
  progress,
  vault,
  hiddenExamIds = [],
  onUpdateProgress,
  onRecordVaultAnswer,
  onTriggerRemediation,
  onNavigate,
  onToast,
  onCelebrate,
}: RescueModePageProps) {
  const { lang, isRTL, t } = useLanguage();
  const nowMs = useNow(60_000);
  const subject = getSubjectById(subjectId);
  const parentGroup = getGroupForChildSubjectId(subjectId);

  const [rescueProgress, setRescueProgress] = useState<SubjectRescueProgress>(() =>
    getSubjectRescueProgress(subjectId)
  );
  const [activeStep, setActiveStep] = useState<RescueStep>(() =>
    getInitialStep(getSubjectRescueProgress(subjectId))
  );
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});
  const [practicingMistakes, setPracticingMistakes] = useState(false);
  const [takingEmergencyQuiz, setTakingEmergencyQuiz] = useState(false);
  const [quizSeed, setQuizSeed] = useState(0);

  // Sync state when navigating directly between subjects
  useEffect(() => {
    const loaded = getSubjectRescueProgress(subjectId);
    setRescueProgress(loaded);
    setActiveStep(getInitialStep(loaded));
    setRevealedMap({});
    setPracticingMistakes(false);
    setTakingEmergencyQuiz(false);
    setQuizSeed(0);
  }, [subjectId]);

  const rescueWindow = useMemo(
    () => getRescueWindowState(subjectId, nowMs, hiddenExamIds),
    [subjectId, nowMs, hiddenExamIds]
  );

  const orderedLessons = useMemo(
    () => (subject ? getOrderedLessons(subject) : []),
    [subject]
  );

  const subjectFormulas = useMemo(
    () =>
      orderedLessons.flatMap(({ lesson }) =>
        (lesson.formulas ?? []).map((formula) => ({ lesson, formula }))
      ),
    [orderedLessons]
  );

  const subjectErrata = useMemo(
    () =>
      orderedLessons.flatMap(({ lesson }) =>
        (lesson.errata ?? []).map((errata) => ({ lesson, errata }))
      ),
    [orderedLessons]
  );

  const subjectMistakes = useMemo(() => {
    if (!subject) return [];
    const byId = new Map(subject.questionBank.map((q) => [q.id, q]));
    return Object.values(vault)
      .filter((entry) => entry.subjectId === subject.id && byId.has(entry.questionId))
      .sort((a, b) => b.lastMissedAt.localeCompare(a.lastMissedAt))
      .map((entry) => ({
        entry,
        question: byId.get(entry.questionId)!,
        skillName:
          subject.skills.find((s) => s.id === entry.skillId)?.name ?? entry.skillId,
      }));
  }, [subject, vault]);

  // Freeze emergency quiz deck until user explicitly rebuilds or switches subject
  const emergencyQuiz = useMemo(() => {
    if (!subject) {
      return {
        questions: [] as Question[],
        breakdown: { mistakeCount: 0, weakSkillCount: 0, fillCount: 0 },
      };
    }
    // Deterministic seed when quizSeed > 0 makes "Shuffle a fresh set" visibly change fill items
    let s = (quizSeed + 1) * 1664525;
    const rng =
      quizSeed === 0
        ? Math.random
        : () => {
            s = (s * 1664525 + 1013904223) >>> 0;
            return s / 0x100000000;
          };
    return buildRescueQuizQuestions({
      subject,
      vault,
      progress,
      limit: RESCUE_QUIZ_LIMIT,
      rng,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject?.id, quizSeed, takingEmergencyQuiz]);

  const emergencySessionKey = useMemo(() => {
    const ids = emergencyQuiz.questions.map((q) => q.id).sort().join('|');
    return `rescue:${subjectId}:${quizSeed}:${hashQuizKey(ids)}`;
  }, [subjectId, quizSeed, emergencyQuiz.questions]);

  const mistakeInlineSessionKey = useMemo(() => {
    return buildRetrySessionKey(
      'mistakes',
      subjectMistakes.map((m) => m.question.id),
      `rescue:${subjectId}`
    );
  }, [subjectId, subjectMistakes]);

  if (!subject) {
    return (
      <div className="py-12 space-y-6">
        <EmptyContentState
          title={t.emptyState.defaultTitle}
          description={t.emptyState.defaultDesc}
          actionLabel={t.common.backToHome}
          onAction={() => onNavigate({ name: 'home' })}
        />
      </div>
    );
  }

  const displayTitle = isRTL && subject.titleAr ? subject.titleAr : subject.title;
  const completedStepsCount =
    (rescueProgress.step1Done ? 1 : 0) +
    (rescueProgress.step2Done ? 1 : 0) +
    (rescueProgress.step3Done ? 1 : 0);
  const allDone = completedStepsCount === 3;
  const hasQuickSheetContent = subjectFormulas.length > 0 || subjectErrata.length > 0;
  const hoursLabel =
    rescueWindow.isActive && rescueWindow.displayHours !== null
      ? formatRescueHoursLeft(rescueWindow.displayHours, lang)
      : null;

  const markStep = (patch: Partial<Pick<SubjectRescueProgress, 'step1Done' | 'step2Done' | 'step3Done'>>) => {
    const next = saveSubjectRescueProgress(subject.id, patch);
    setRescueProgress(next);
    if (next.step1Done && next.step2Done && next.step3Done) {
      onCelebrate();
    }
  };

  const handleResetPlan = () => {
    clearQuizSession(emergencySessionKey);
    clearQuizSession(mistakeInlineSessionKey);
    const empty = resetSubjectRescueProgress(subject.id);
    setRescueProgress(empty);
    setActiveStep(1);
    setPracticingMistakes(false);
    setTakingEmergencyQuiz(false);
    setQuizSeed((s) => s + 1);
    onToast(isRTL ? 'تم إعادة ضبط خطة الإنقاذ' : 'Rescue plan reset', 'info');
  };

  const stepsMeta: Array<{
    num: RescueStep;
    label: string;
    done: boolean;
    icon: typeof Sigma;
  }> = [
    { num: 1, label: t.rescue.step1Short, done: rescueProgress.step1Done, icon: Sigma },
    { num: 2, label: t.rescue.step2Short, done: rescueProgress.step2Done, icon: Archive },
    { num: 3, label: t.rescue.step3Short, done: rescueProgress.step3Done, icon: Zap },
  ];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="pb-24 md:pb-20 pt-4 space-y-6 max-w-5xl mx-auto">
      {/* Header Card */}
      <div className="surface-card rescue-header-card rounded-2xl p-5 sm:p-7 space-y-5 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'subject', subjectId: subject.id })}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t.rescue.backToSubject}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {hoursLabel ? (
              <span className="rescue-urgent-badge inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#F43F5E]/40 bg-[#F43F5E]/15 text-[#FB7185] text-[11px] font-bold">
                <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.rescue.badgeWithHours(hoursLabel)}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#FBBF24] text-[11px] font-semibold">
                <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{t.rescue.badgeLabel}</span>
              </span>
            )}
            <span
              dir="ltr"
              className="ltr-isolate font-mono text-[11px] px-2.5 py-1 rounded-full bg-[#070B14]/75 border border-white/[0.08] text-[#CBD5E1] tabular-nums"
            >
              {completedStepsCount}/3
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
            {parentGroup && (
              <>
                <span>{isRTL ? parentGroup.titleAr : parentGroup.title}</span>
                <span className="opacity-50">/</span>
              </>
            )}
            <span dir={isRTL ? 'rtl' : 'ltr'} className={`font-semibold text-[#CBD5E1] ${isRTL ? '' : 'ltr-isolate'}`}>
              {displayTitle}
            </span>
            {subject.code && (
              <span dir="ltr" className="ltr-isolate font-mono text-[11px] text-[#64748B]">
                ({subject.code})
              </span>
            )}
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight flex items-center gap-2.5">
            <MoonStar className="w-6 h-6 text-[#FBBF24] shrink-0" aria-hidden="true" />
            <span>{t.rescue.title}</span>
          </h1>
          <p className="text-sm text-[#94A3B8] leading-relaxed max-w-2xl">
            {t.rescue.subtitle}
          </p>
          {!hoursLabel && (
            <p className="text-[11.5px] text-[#94A3B8]/90">{t.rescue.manualModeNote}</p>
          )}
        </div>

        {/* 3-Step Progress Indicator */}
        <div
          role="tablist"
          aria-label={t.rescue.stepsAria}
          className="grid grid-cols-3 gap-2 sm:gap-3 pt-1"
        >
          {stepsMeta.map((step) => {
            const Icon = step.icon;
            const isCurrent = activeStep === step.num;
            return (
              <button
                key={step.num}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                onClick={() => {
                  setActiveStep(step.num);
                  setPracticingMistakes(false);
                  setTakingEmergencyQuiz(false);
                }}
                className={`active:scale-[0.98] rounded-xl border p-2.5 sm:p-3 flex items-center gap-2 sm:gap-3 transition-colors cursor-pointer ${
                  isRTL ? 'text-right' : 'text-left'
                } ${
                  step.done
                    ? isCurrent
                      ? 'border-[#10B981]/55 bg-[#10B981]/16 text-[#34D399]'
                      : 'border-[#10B981]/30 bg-[#10B981]/10 text-[#6EE7B7]'
                    : isCurrent
                    ? 'border-[#F59E0B]/55 bg-[#F59E0B]/14 text-[#FBBF24]'
                    : 'border-white/[0.08] bg-[#070B14]/60 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.16]'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-mono text-xs font-bold border ${
                    step.done
                      ? 'border-[#10B981]/45 bg-[#10B981]/20 text-[#34D399]'
                      : isCurrent
                      ? 'border-[#F59E0B]/45 bg-[#F59E0B]/20 text-[#FBBF24]'
                      : 'border-white/[0.1] bg-[#0F1624] text-[#CBD5E1]'
                  }`}
                >
                  {step.done ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : step.num}
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block text-[11px] sm:text-xs font-bold truncate">
                    {step.label}
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] opacity-80">
                    <Icon className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>{step.done ? t.rescue.stepCompleted : `0${step.num}`}</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* All 3 Steps Complete Confirmation Banner */}
      {allDone && !takingEmergencyQuiz && !practicingMistakes && (
        <section
          aria-live="polite"
          className="rounded-2xl border border-[#10B981]/45 bg-gradient-to-br from-[#10B981]/16 via-[#0F1624]/92 to-[#0F1624]/96 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/18 flex items-center justify-center text-[#34D399] shrink-0">
              <CheckCircle2 className="w-5.5 h-5.5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-[#F8FAFC]">{t.rescue.allDoneTitle}</h2>
              <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed max-w-xl">
                {t.rescue.allDoneDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetPlan}
            className="active:scale-[0.97] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.14] bg-[#070B14] text-[#F8FAFC] hover:border-[#F59E0B]/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.rescue.resetPlan}</span>
          </button>
        </section>
      )}

      {/* STEP 1 — Quick Sheet (Formulas + Errata, or Skills + Lessons Fallback) */}
      {activeStep === 1 && (
        <section aria-label={t.rescue.step1Title} className="surface-card rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
                <Sigma className="w-5 h-5 text-[#22D3EE] shrink-0" aria-hidden="true" />
                <span>{hasQuickSheetContent ? t.rescue.step1Title : t.rescue.fallbackTitle}</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed max-w-2xl">
                {hasQuickSheetContent ? t.rescue.step1Desc : t.rescue.fallbackDesc}
              </p>
            </div>
            {rescueProgress.step1Done && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 text-[#34D399] text-[11px] font-bold">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.rescue.stepCompleted}</span>
              </span>
            )}
          </div>

          {hasQuickSheetContent ? (
            <div className="space-y-6">
              {subjectFormulas.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#22D3EE] flex items-center gap-2">
                    <Sigma className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.rescue.formulasTitle}</span>
                    <span dir="ltr" className="ltr-isolate font-mono text-xs text-[#94A3B8]">
                      ({subjectFormulas.length})
                    </span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {subjectFormulas.map(({ lesson, formula }) => (
                      <article
                        key={formula.id}
                        className="modal-inset rounded-xl border border-white/[0.08] bg-[#070B14]/75 p-3.5 flex flex-col justify-between gap-2.5"
                      >
                        <div className="space-y-2 min-w-0">
                          <h4
                            dir="ltr"
                            className={`ltr-isolate text-xs sm:text-sm font-bold text-[#F8FAFC] leading-snug ${
                              isRTL ? 'text-right' : 'text-left'
                            }`}
                          >
                            {formula.title}
                          </h4>
                          <div
                            dir="ltr"
                            className={`ltr-isolate rounded-lg border border-[#06B6D4]/25 bg-[#0F1624] px-3 py-2 ${
                              isLikelyLatex(formula.expression) || hasMathDelimiters(formula.expression)
                                ? ''
                                : 'font-mono '
                            }text-xs sm:text-[13px] text-[#F8FAFC] overflow-x-auto text-left`}
                          >
                            <MathFormula expression={formula.expression} />
                          </div>
                          {formula.note && (
                            <p dir="auto" className="text-[11.5px] text-[#94A3B8] leading-relaxed">
                              <MathText text={formula.note} />
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({
                              name: 'lesson',
                              subjectId: subject.id,
                              lessonId: lesson.id,
                              tab: 'formulas',
                            })
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#22D3EE] hover:text-[#67E8F9] self-start cursor-pointer"
                        >
                          <span>{t.rescue.openLesson}</span>
                          <ArrowRight className="w-3 h-3 rtl:rotate-180" aria-hidden="true" />
                        </button>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {subjectErrata.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#FBBF24] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.rescue.errataTitle}</span>
                    <span dir="ltr" className="ltr-isolate font-mono text-xs text-[#94A3B8]">
                      ({subjectErrata.length})
                    </span>
                  </h3>
                  <div className="space-y-3">
                    {subjectErrata.map(({ lesson, errata }) => (
                      <article
                        key={errata.id}
                        className={`rounded-xl border border-[#F59E0B]/35 ${
                          isRTL ? 'border-r-4 border-r-[#F59E0B]' : 'border-l-4 border-l-[#F59E0B]'
                        } bg-[#F59E0B]/[0.06] p-3.5 sm:p-4 space-y-2.5`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span dir="ltr" className="ltr-isolate text-xs font-bold text-[#F59E0B]">
                            {errata.sourceRef}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({
                                name: 'lesson',
                                subjectId: subject.id,
                                lessonId: lesson.id,
                                tab: 'errata',
                              })
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#22D3EE] hover:text-[#67E8F9] cursor-pointer"
                          >
                            <span>{t.rescue.openLesson}</span>
                            <ArrowRight className="w-3 h-3 rtl:rotate-180" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 ltr-isolate" dir="ltr">
                          <div className="rounded-lg border border-[#EF4444]/35 bg-[#070B14] p-2.5 text-left">
                            <span dir={isRTL ? 'rtl' : 'ltr'} className="inline-block text-[10px] font-semibold text-[#F87171]">
                              {t.subject.errataWrittenLabel}
                            </span>
                            <p className="text-xs text-[#FCA5A5] mt-1 leading-relaxed break-words">
                              <MathText text={errata.written} />
                            </p>
                          </div>
                          <div className="rounded-lg border border-[#10B981]/35 bg-[#070B14] p-2.5 text-left">
                            <span dir={isRTL ? 'rtl' : 'ltr'} className="inline-block text-[10px] font-semibold text-[#34D399]">
                              {t.subject.errataCorrectionLabel}
                            </span>
                            <p className="text-xs text-[#86EFAC] mt-1 leading-relaxed break-words">
                              <MathText text={errata.correct} />
                            </p>
                          </div>
                        </div>
                        {errata.note && (
                          <p dir="auto" className="text-xs text-[#CBD5E1] leading-relaxed">
                            <MathText text={errata.note} />
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Fallback for subjects with 0 formulas AND 0 errata (e.g. Self Management) */
            <div className="space-y-6">
              {subject.skills.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#34D399] flex items-center gap-2">
                    <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.rescue.coreSkillsTitle}</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {subject.skills.map((skill) => {
                      const metric = progress.skillMetrics[skill.id];
                      const status = getSkillStatus(metric);
                      const ringColor =
                        status === 'mastered'
                          ? '#10B981'
                          : status === 'needs_review'
                          ? '#F59E0B'
                          : status === 'in_progress'
                          ? '#06B6D4'
                          : '#475569';
                      return (
                        <div
                          key={skill.id}
                          className="modal-inset rounded-xl border border-white/[0.08] bg-[#070B14]/75 p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <ProgressRing
                              value={metric?.masteryScore ?? 0}
                              size={36}
                              strokeWidth={3.5}
                              color={ringColor}
                              showValue
                            />
                            <p
                              dir="ltr"
                              className={`ltr-isolate text-xs sm:text-sm font-semibold text-[#F8FAFC] leading-snug truncate ${
                                isRTL ? 'text-right' : 'text-left'
                              }`}
                            >
                              {skill.name}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({
                                name: 'assessment',
                                mode: 'skill',
                                subjectId: subject.id,
                                skillId: skill.id,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#22D3EE] hover:text-[#67E8F9] shrink-0 cursor-pointer"
                          >
                            <span>{t.rescue.practiceSkill}</span>
                            <ArrowRight className="w-3 h-3 rtl:rotate-180" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {orderedLessons.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#22D3EE] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.rescue.keyLessonsTitle}</span>
                  </h3>
                  <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#070B14]/60 overflow-hidden">
                    {orderedLessons.map(({ lesson }, idx) => {
                      const done = progress.completedLessonIds.includes(
                        lessonKey(subject.id, lesson.id)
                      );
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() =>
                            onNavigate({
                              name: 'lesson',
                              subjectId: subject.id,
                              lessonId: lesson.id,
                            })
                          }
                          className={`w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.04] transition-colors cursor-pointer ${
                            isRTL ? 'text-right' : 'text-left'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="ltr-isolate font-mono text-[11px] text-[#94A3B8] shrink-0 w-5">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <p
                                dir="ltr"
                                className={`ltr-isolate text-xs sm:text-sm font-semibold text-[#F8FAFC] truncate ${
                                  isRTL ? 'text-right' : 'text-left'
                                }`}
                              >
                                {lesson.title}
                              </p>
                              {lesson.titleAr && (
                                <p dir="rtl" className={`text-[11px] text-[#94A3B8] truncate ${isRTL ? 'text-right' : 'text-left'}`}>
                                  {lesson.titleAr}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {done && <CheckCircle2 className="w-4 h-4 text-[#10B981]" aria-hidden="true" />}
                            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 text-[#94A3B8]" aria-hidden="true" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                markStep({ step1Done: true });
                setActiveStep(2);
              }}
              className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{t.rescue.doneReviewing}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 2 — Clear Your Mistakes */}
      {activeStep === 2 && (
        <section aria-label={t.rescue.step2Title} className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
          {practicingMistakes && subjectMistakes.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#F8FAFC]">
                  {t.rescue.mistakesInlineLabel}
                </h2>
                <button
                  type="button"
                  onClick={() => setPracticingMistakes(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                  <span>{t.rescue.exitQuiz}</span>
                </button>
              </div>
              <QuizRunner
                questions={subjectMistakes.map((m) => m.question)}
                subjectId={subject.id}
                mode="weak"
                label={t.rescue.mistakesInlineLabel}
                progress={progress}
                onUpdateProgress={onUpdateProgress}
                onRecordVaultAnswer={onRecordVaultAnswer}
                onTriggerRemediation={onTriggerRemediation}
                onExit={() => setPracticingMistakes(false)}
                onToast={onToast}
                onCelebrate={onCelebrate}
                sessionKey={mistakeInlineSessionKey}
                compact
              />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-lg sm:text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
                    <Archive className="w-5 h-5 text-[#FBBF24] shrink-0" aria-hidden="true" />
                    <span>{t.rescue.step2Title}</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed max-w-2xl">
                    {t.rescue.step2Desc}
                  </p>
                </div>
                {rescueProgress.step2Done && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 text-[#34D399] text-[11px] font-bold">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.rescue.stepCompleted}</span>
                  </span>
                )}
              </div>

              {subjectMistakes.length === 0 ? (
                <div className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 p-5 flex items-start gap-3.5">
                  <CheckCircle2 className="w-6 h-6 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-bold text-[#F8FAFC]">
                      {t.rescue.zeroMistakesTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#CBD5E1]">
                      {t.rescue.zeroMistakesDesc}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3.5">
                    <span className="text-xs sm:text-sm font-bold text-[#FBBF24]">
                      {t.rescue.openMistakesCount(subjectMistakes.length)}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPracticingMistakes(true)}
                        className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-[#F59E0B] text-[#070B14] hover:bg-[#FBBF24] transition-colors cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>{t.rescue.practiceInline}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate({ name: 'mistakes', subjectId: subject.id })}
                        className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-white/[0.12] bg-[#070B14] text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.rescue.openMistakeVault}</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pe-1">
                    {subjectMistakes.map(({ entry, question, skillName }) => {
                      const revealed = Boolean(revealedMap[question.id]);
                      return (
                        <article
                          key={question.id}
                          className="modal-inset rounded-xl border border-white/[0.08] bg-[#070B14]/75 p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              dir="ltr"
                              className="ltr-isolate text-[10.5px] font-mono text-[#94A3B8] truncate"
                            >
                              {skillName}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                dir="ltr"
                                className="ltr-isolate font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#FCA5A5] tabular-nums"
                              >
                                ×{entry.wrongCount}
                              </span>
                              <ReportQuestionButton
                                compact
                                onToast={onToast}
                                context={{
                                  subjectTitle: displayTitle,
                                  subjectId: subject.id,
                                  questionId: question.id,
                                  location: `Rescue Mode${question.lessonId ? ` · ${question.lessonId}` : ''}`,
                                  stem: question.prompt,
                                }}
                              />
                            </div>
                          </div>

                          <p
                            dir={isRTL ? 'auto' : 'ltr'}
                            className={`text-xs sm:text-sm font-semibold text-[#F8FAFC] leading-relaxed ${
                              isRTL ? 'text-right' : 'text-left'
                            }`}
                          >
                            <MathText text={question.prompt} />
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="text-[11px] text-[#FCA5A5]">
                              {t.rescue.yourWrongAnswer}:{' '}
                              <span dir="ltr" className="ltr-isolate font-mono">
                                {formatReadableAnswer(question, entry.lastWrongAnswer)}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedMap((prev) => ({
                                  ...prev,
                                  [question.id]: !prev[question.id],
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#22D3EE] hover:text-[#67E8F9] cursor-pointer"
                            >
                              {revealed ? (
                                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>{revealed ? t.rescue.hideAnswer : t.rescue.revealAnswer}</span>
                            </button>
                          </div>

                          {revealed && (
                            <div className="rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 p-2.5 text-xs space-y-1">
                              <p className="font-bold text-[#34D399]">
                                {t.rescue.correctAnswer}:{' '}
                                <span dir="ltr" className="ltr-isolate font-mono">
                                  {formatReadableAnswer(question, question.correctAnswer)}
                                </span>
                              </p>
                              {question.explanation && (
                                <p dir="auto" className="text-[#CBD5E1] leading-relaxed">
                                  <MathText text={question.explanation} />
                                </p>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    markStep({ step2Done: true });
                    setActiveStep(3);
                  }}
                  className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {subjectMistakes.length === 0
                      ? t.rescue.continueToStep3
                      : t.rescue.markStep2Done}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* STEP 3 — Emergency Mini-Quiz (15 targeted questions) */}
      {activeStep === 3 && (
        <section aria-label={t.rescue.step3Title} className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
          {takingEmergencyQuiz && emergencyQuiz.questions.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Zap className="w-4.5 h-4.5 text-[#22D3EE]" aria-hidden="true" />
                  <span>{t.rescue.quizSessionLabel}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setTakingEmergencyQuiz(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                  <span>{t.rescue.exitQuiz}</span>
                </button>
              </div>
              <QuizRunner
                key={emergencySessionKey}
                questions={emergencyQuiz.questions}
                subjectId={subject.id}
                mode="subject"
                label={t.rescue.quizSessionLabel}
                progress={progress}
                onUpdateProgress={onUpdateProgress}
                onRecordVaultAnswer={onRecordVaultAnswer}
                onTriggerRemediation={onTriggerRemediation}
                onExit={() => setTakingEmergencyQuiz(false)}
                onComplete={() => markStep({ step3Done: true })}
                onToast={onToast}
                onCelebrate={onCelebrate}
                sessionKey={emergencySessionKey}
              />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-lg sm:text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
                    <Zap className="w-5 h-5 text-[#22D3EE] shrink-0" aria-hidden="true" />
                    <span>{t.rescue.step3Title}</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed max-w-2xl">
                    {emergencyQuiz.questions.length > 0
                      ? t.rescue.step3Desc(emergencyQuiz.questions.length)
                      : t.rescue.noQuestionsDesc}
                  </p>
                </div>
                {rescueProgress.step3Done && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 text-[#34D399] text-[11px] font-bold">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.rescue.stepCompleted}</span>
                  </span>
                )}
              </div>

              {emergencyQuiz.questions.length === 0 ? (
                <div className="rounded-xl border border-white/[0.1] bg-[#070B14]/70 p-5 text-center space-y-2">
                  <h3 className="text-sm font-bold text-[#F8FAFC]">{t.rescue.noQuestionsTitle}</h3>
                  <p className="text-xs text-[#94A3B8]">{t.rescue.noQuestionsDesc}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="modal-inset rounded-xl border border-[#F59E0B]/28 bg-[#F59E0B]/[0.08] p-3.5 text-center space-y-1">
                    <p dir="ltr" className="ltr-isolate font-mono text-xl font-extrabold text-[#FBBF24] tabular-nums">
                      {emergencyQuiz.breakdown.mistakeCount}
                    </p>
                    <p className="text-[11.5px] font-medium text-[#CBD5E1]">
                      {t.rescue.breakdownMistakes(emergencyQuiz.breakdown.mistakeCount)}
                    </p>
                  </div>
                  <div className="modal-inset rounded-xl border border-[#06B6D4]/28 bg-[#06B6D4]/[0.08] p-3.5 text-center space-y-1">
                    <p dir="ltr" className="ltr-isolate font-mono text-xl font-extrabold text-[#22D3EE] tabular-nums">
                      {emergencyQuiz.breakdown.weakSkillCount}
                    </p>
                    <p className="text-[11.5px] font-medium text-[#CBD5E1]">
                      {t.rescue.breakdownWeak(emergencyQuiz.breakdown.weakSkillCount)}
                    </p>
                  </div>
                  <div className="modal-inset rounded-xl border border-[#10B981]/28 bg-[#10B981]/[0.08] p-3.5 text-center space-y-1">
                    <p dir="ltr" className="ltr-isolate font-mono text-xl font-extrabold text-[#34D399] tabular-nums">
                      {emergencyQuiz.breakdown.fillCount}
                    </p>
                    <p className="text-[11.5px] font-medium text-[#CBD5E1]">
                      {t.rescue.breakdownFill(emergencyQuiz.breakdown.fillCount)}
                    </p>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2.5">
                {emergencyQuiz.questions.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      clearQuizSession(emergencySessionKey);
                      setQuizSeed((s) => s + 1);
                      setTakingEmergencyQuiz(true);
                    }}
                    className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.12] bg-[#070B14] text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.rescue.rebuildMiniQuiz}</span>
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  {emergencyQuiz.questions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTakingEmergencyQuiz(true)}
                      className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>{t.rescue.startMiniQuiz}</span>
                    </button>
                  )}

                  {!rescueProgress.step3Done && (
                    <button
                      type="button"
                      onClick={() => markStep({ step3Done: true })}
                      className="active:scale-[0.97] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#10B981]/35 bg-[#10B981]/12 text-[#34D399] hover:border-[#10B981] transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.rescue.markStep3Done}</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
