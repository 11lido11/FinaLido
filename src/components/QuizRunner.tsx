import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Question } from '../types/curriculum';
import type { QuizAnswerRecord, StudentProgress } from '../types/progress';
import {
  appendQuizSession,
  evaluateAndRecordAnswer,
  normalizeBooleanAnswer,
  orderQuizQuestions,
  summarizeSessionBySkill,
  type QuestionOrder,
  type ShuffledQuestion,
} from '../engine/assessmentEngine';
import { playCorrectTone, playWrongTone } from '../engine/soundEffects';
import { getSkillById } from '../data/registry';
import { useLanguage } from '../i18n/LanguageContext';
import { useMascot } from '../context/MascotContext';
import { DifficultyBadge } from './DifficultyBadge';
import { hasMathDelimiters, MathText } from './MathText';
import { ReportIssueButton } from './ReportIssueButton';

interface QuizRunnerProps {
  questions: readonly Question[];
  subjectId: string;
  mode: 'subject' | 'lesson' | 'skill' | 'weak' | 'remediation';
  label: string;
  progress: StudentProgress;
  onUpdateProgress: (next: StudentProgress) => void;
  onRecordVaultAnswer?: (payload: {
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
  onExit?: () => void;
  onToast?: (message: string, variant?: 'success' | 'info' | 'warning') => void;
  onCelebrate?: () => void;
  compact?: boolean;
  order?: QuestionOrder;
}

const SPARKS = [
  { dx: '-58px', dy: '-38px', bg: '#10B981', sz: '6px', br: '9999px', rot: '20deg' },
  { dx: '-34px', dy: '-54px', bg: '#06B6D4', sz: '5px', br: '2px', rot: '-35deg' },
  { dx: '-8px', dy: '-62px', bg: '#F8FAFC', sz: '5px', br: '9999px', rot: '45deg' },
  { dx: '22px', dy: '-58px', bg: '#10B981', sz: '7px', br: '2px', rot: '60deg' },
  { dx: '52px', dy: '-42px', bg: '#3B82F6', sz: '5px', br: '9999px', rot: '-25deg' },
  { dx: '68px', dy: '-14px', bg: '#34D399', sz: '6px', br: '2px', rot: '40deg' },
  { dx: '62px', dy: '22px', bg: '#F8FAFC', sz: '5px', br: '9999px', rot: '-50deg' },
  { dx: '34px', dy: '46px', bg: '#06B6D4', sz: '6px', br: '2px', rot: '15deg' },
  { dx: '0px', dy: '52px', bg: '#10B981', sz: '5px', br: '9999px', rot: '75deg' },
  { dx: '-36px', dy: '44px', bg: '#60A5FA', sz: '6px', br: '2px', rot: '-40deg' },
  { dx: '-66px', dy: '18px', bg: '#F8FAFC', sz: '5px', br: '9999px', rot: '30deg' },
  { dx: '-70px', dy: '-12px', bg: '#34D399', sz: '6px', br: '2px', rot: '-60deg' },
];

function ConfettiBurst() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible z-20"
    >
      {SPARKS.map((s, idx) => (
        <span
          key={idx}
          className="quiz-spark"
          style={
            {
              '--dx': s.dx,
              '--dy': s.dy,
              '--bg': s.bg,
              '--sz': s.sz,
              '--br': s.br,
              '--rot': s.rot,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  );
}

function AnimatedCheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animate-check-draw ${className ?? 'w-4 h-4'}`}
      aria-hidden="true"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function AnimatedXIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animate-x-draw ${className ?? 'w-4 h-4'}`}
      aria-hidden="true"
    >
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
}

export function QuizRunner({
  questions,
  subjectId,
  mode,
  label,
  progress,
  onUpdateProgress,
  onRecordVaultAnswer,
  onTriggerRemediation,
  onExit,
  onToast,
  onCelebrate,
  compact = false,
  order = 'random',
}: QuizRunnerProps) {
  const { lang, isRTL, t } = useLanguage();
  const { acquireSession, reportAnswer, resetMascot } = useMascot();
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // Stable order-independent question-set signature so parent re-renders never wipe an active quiz
  const questionSetKey = useMemo(
    () => questions.map((q) => q.id).sort().join('|'),
    [questions]
  );

  const deck: ShuffledQuestion[] = useMemo(() => {
    void shuffleSeed;
    void questionSetKey;
    return orderQuizQuestions(questions, order);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionSetKey, shuffleSeed, order]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [shortInput, setShortInput] = useState('');
  const [submittedAnswer, setSubmittedAnswer] = useState<string | null>(null);
  const [lastOutcomeCorrect, setLastOutcomeCorrect] = useState<boolean | null>(null);
  const [pendingTriggerInfo, setPendingTriggerInfo] = useState<{
    subjectId: string;
    skillId: string;
    consecutiveWrong: number;
    questionId?: string;
  } | null>(null);
  const [burstKey, setBurstKey] = useState<number | null>(null);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [streakPulseKey, setStreakPulseKey] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);
  const [finished, setFinished] = useState(false);

  // Refs prevent double-submissions, stale closures, and leaked timers
  const submissionLockRef = useRef(false);
  const remediationTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const shortInputRef = useRef<HTMLInputElement>(null);
  const latestProgressRef = useRef<StudentProgress>(progress);
  const answersRef = useRef<QuizAnswerRecord[]>([]);

  const soundEnabled = progress.preferences.soundEnabled !== false;

  useEffect(() => {
    latestProgressRef.current = progress;
  }, [progress]);

  const clearTimers = useCallback(() => {
    if (remediationTimerRef.current !== null) {
      window.clearTimeout(remediationTimerRef.current);
      remediationTimerRef.current = null;
    }
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const resetQuestionInputs = useCallback(() => {
    submissionLockRef.current = false;
    setSelectedOption('');
    setShortInput('');
    setSubmittedAnswer(null);
    setLastOutcomeCorrect(null);
    setPendingTriggerInfo(null);
    setBurstKey(null);
  }, []);

  useEffect(() => {
    const release = acquireSession();
    return () => {
      release();
      resetMascot();
    };
  }, [acquireSession, resetMascot]);

  // Reset full session cleanly whenever the incoming question set changes
  useEffect(() => {
    clearTimers();
    resetMascot();
    answersRef.current = [];
    setCurrentIndex(0);
    setAnswers([]);
    setFinished(false);
    setSessionStreak(0);
    resetQuestionInputs();
  }, [questionSetKey, clearTimers, resetMascot, resetQuestionInputs]);

  const currentQ = deck[currentIndex];
  const isAnswered = submittedAnswer !== null;

  // Auto-focus short answer input when navigating to a short question
  useEffect(() => {
    if (!finished && currentQ?.type === 'short' && !isAnswered) {
      const id = window.setTimeout(() => {
        if (!document.querySelector('[role="dialog"]')) {
          shortInputRef.current?.focus();
        }
      }, 30);
      return () => window.clearTimeout(id);
    }
  }, [currentIndex, currentQ?.id, currentQ?.type, finished, isAnswered]);

  const toggleSound = () => {
    const next = {
      ...latestProgressRef.current,
      preferences: {
        ...latestProgressRef.current.preferences,
        soundEnabled: !soundEnabled,
      },
    };
    latestProgressRef.current = next;
    onUpdateProgress(next);
  };

  const restartQuiz = useCallback(() => {
    clearTimers();
    resetMascot();
    answersRef.current = [];
    setShuffleSeed((s) => s + 1);
    setCurrentIndex(0);
    setAnswers([]);
    setFinished(false);
    setSessionStreak(0);
    resetQuestionInputs();
  }, [clearTimers, resetMascot, resetQuestionInputs]);

  const skillInfo = currentQ ? getSkillById(currentQ.skillId) : undefined;
  const currentAnswerValue = currentQ
    ? currentQ.type === 'short'
      ? shortInput
      : selectedOption
    : '';

  const handleCheck = useCallback(() => {
    if (!currentQ) return;
    if (submissionLockRef.current || submittedAnswer !== null) return;
    if (!currentAnswerValue.trim()) return;

    // Synchronously lock immediately so rapid clicks / Enter presses never double-record
    submissionLockRef.current = true;
    clearTimers();

    const resolvedSubjectId = skillInfo?.subject.id ?? subjectId;
    const outcome = evaluateAndRecordAnswer(
      latestProgressRef.current,
      resolvedSubjectId,
      currentQ,
      currentAnswerValue
    );

    const record: QuizAnswerRecord = {
      questionId: currentQ.id,
      skillId: currentQ.skillId,
      userAnswer: currentAnswerValue,
      isCorrect: outcome.isCorrect,
    };

    const nextAnswers = [...answersRef.current, record];
    answersRef.current = nextAnswers;
    latestProgressRef.current = outcome.updatedProgress;

    setAnswers(nextAnswers);
    setSubmittedAnswer(currentAnswerValue);
    setLastOutcomeCorrect(outcome.isCorrect);
    onUpdateProgress(outcome.updatedProgress);
    onRecordVaultAnswer?.({
      questionId: currentQ.id,
      subjectId: resolvedSubjectId,
      skillId: currentQ.skillId,
      isCorrect: outcome.isCorrect,
      userAnswer: currentAnswerValue,
    });
    reportAnswer(outcome.isCorrect, currentQ.skillId);

    if (outcome.isCorrect) {
      const nextStreak = sessionStreak + 1;
      setSessionStreak(nextStreak);
      if (nextStreak >= 3) {
        setStreakPulseKey((k) => k + 1);
      }
      setBurstKey(Date.now());
      burstTimerRef.current = window.setTimeout(() => {
        setBurstKey(null);
      }, 720);
      if (soundEnabled) {
        playCorrectTone();
      }
    } else {
      setSessionStreak(0);
      if (soundEnabled) {
        playWrongTone();
      }
      if (outcome.triggeredRemediation) {
        const triggerPayload = {
          subjectId: resolvedSubjectId,
          skillId: currentQ.skillId,
          consecutiveWrong: outcome.updatedMetric.consecutiveWrong,
          questionId: currentQ.id,
        };
        setPendingTriggerInfo(triggerPayload);
        // Delay modal ~850ms so wrong-answer shake, reveal, and explanation are clearly seen first
        remediationTimerRef.current = window.setTimeout(() => {
          remediationTimerRef.current = null;
          onTriggerRemediation(
            triggerPayload.subjectId,
            triggerPayload.skillId,
            triggerPayload.consecutiveWrong,
            triggerPayload.questionId
          );
        }, 850);
      }
    }
  }, [
    currentQ,
    submittedAnswer,
    currentAnswerValue,
    clearTimers,
    skillInfo?.subject.id,
    subjectId,
    onUpdateProgress,
    onRecordVaultAnswer,
    reportAnswer,
    sessionStreak,
    soundEnabled,
    onTriggerRemediation,
  ]);

  const handleNext = useCallback(() => {
    if (!currentQ || submittedAnswer === null) return;
    clearTimers();

    if (currentIndex + 1 >= deck.length) {
      const finalList = answersRef.current;
      const saved = appendQuizSession(latestProgressRef.current, {
        subjectId,
        mode,
        label,
        answers: finalList,
      });
      latestProgressRef.current = saved;
      onUpdateProgress(saved);

      const finalCorrect = finalList.filter((a) => a.isCorrect).length;
      const finalPct =
        finalList.length > 0 ? Math.round((finalCorrect / finalList.length) * 100) : 0;
      if (finalList.length > 0 && finalPct >= 75) {
        onCelebrate?.();
        onToast?.(
          lang === 'ar' ? `أداء جامد! دقة ${finalPct}%` : `Awesome work! ${finalPct}% accuracy`,
          'success'
        );
      }

      setFinished(true);
      return;
    }

    setCurrentIndex((i) => i + 1);
    resetQuestionInputs();
  }, [
    currentQ,
    submittedAnswer,
    clearTimers,
    currentIndex,
    deck.length,
    subjectId,
    mode,
    label,
    lang,
    onUpdateProgress,
    onCelebrate,
    onToast,
    resetQuestionInputs,
  ]);

  // Global Enter key flow: submit first, then advance (ignored while a modal dialog is open)
  useEffect(() => {
    if (finished || deck.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      if (document.querySelector('[role="dialog"]')) return;
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'TEXTAREA') return;
      if (target && target.tagName === 'BUTTON' && target.closest('header, nav, footer')) {
        return;
      }

      if (submittedAnswer === null) {
        if (currentAnswerValue.trim()) {
          e.preventDefault();
          handleCheck();
        }
      } else {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, deck.length, submittedAnswer, currentAnswerValue, handleCheck, handleNext]);

  if (deck.length === 0) {
    return (
      <div
        dir={isRTL ? 'rtl' : 'ltr'}
        className="rounded-2xl border border-dashed border-white/[0.12] bg-[#0F1624]/60 p-8 text-center"
      >
        <p className="text-sm font-medium text-[#F8FAFC]">{t.quiz.noQuestionsTitle}</p>
        <p className="text-xs text-[#94A3B8] mt-1">{t.quiz.noQuestionsDesc}</p>
        {onExit && (
          <button
            type="button"
            onClick={onExit}
            className="mt-4 px-4 py-2 text-xs font-medium rounded-lg border border-white/[0.08] bg-[#0F1624] text-[#F8FAFC] hover:border-[#06B6D4] cursor-pointer"
          >
            {t.common.back}
          </button>
        )}
      </div>
    );
  }

  if (finished) {
    const finalAnswers = answers;
    const totalCount = finalAnswers.length;
    const correctTotal = finalAnswers.filter((a) => a.isCorrect).length;
    const scorePct = totalCount > 0 ? Math.round((correctTotal / totalCount) * 100) : 0;
    const breakdown = summarizeSessionBySkill(finalAnswers, latestProgressRef.current);

    return (
      <div
        dir={isRTL ? 'rtl' : 'ltr'}
        className="surface-card rounded-2xl p-6 space-y-6 animate-quiz-explanation"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <p className="text-xs text-[#94A3B8]">
              {t.quiz.resultsTitle} · <span dir="ltr" className="ltr-isolate">{label}</span>
            </p>
            <h3 className="text-2xl font-bold text-[#F8FAFC] mt-1 tabular-nums">
              <span className="ltr-isolate font-mono">
                {correctTotal} / {totalCount}
              </span>{' '}
              {t.quiz.correctCountLabel} (
              <span className="ltr-isolate font-mono text-[#22D3EE]">{scorePct}%</span>)
            </h3>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={restartQuiz}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-white/[0.08] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.quiz.retryQuiz}</span>
            </button>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="btn-primary-tech px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {t.common.done}
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-[#F8FAFC]">
            {lang === 'ar' ? 'تحليل المهارات' : 'Skill Breakdown'}
          </h4>
          <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#070B14]">
            {breakdown.map((row) => {
              const info = getSkillById(row.skillId);
              const isGood = !row.triggered && row.accuracy >= 80;
              return (
                <div
                  key={row.skillId}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <p
                      dir="ltr"
                      className={`ltr-isolate text-sm font-medium text-[#F8FAFC] ${
                        isRTL ? 'text-right' : 'text-left'
                      }`}
                    >
                      {info?.skill.name ?? row.skillId}
                    </p>
                    <p
                      dir={isRTL ? 'rtl' : 'ltr'}
                      className={`text-xs text-[#94A3B8] ${
                        isRTL ? 'text-right' : 'text-left ltr-isolate'
                      }`}
                    >
                      {info?.subject
                        ? isRTL && info.subject.titleAr
                          ? info.subject.titleAr
                          : info.subject.title
                        : lang === 'ar'
                        ? 'موضوع تدريب'
                        : 'Practice topic'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="ltr-isolate font-mono text-xs text-[#94A3B8] tabular-nums">
                      {row.correct}/{row.total} ({row.accuracy}%)
                    </span>
                    {row.triggered ? (
                      <button
                        type="button"
                        onClick={() => {
                          const lastWrongQuestionId = [...answersRef.current]
                            .reverse()
                            .find((a) => a.skillId === row.skillId && !a.isCorrect)?.questionId;
                          onTriggerRemediation(
                            info?.subject.id ?? subjectId,
                            row.skillId,
                            latestProgressRef.current.skillMetrics[row.skillId]?.consecutiveWrong ?? 2,
                            lastWrongQuestionId
                          );
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/40 hover:border-[#F59E0B] cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.quiz.skillWeakBadge}</span>
                      </button>
                    ) : isGood ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#10B981]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.quiz.skillMasteredBadge}</span>
                      </span>
                    ) : (
                      <span className="text-xs text-[#94A3B8]">{t.subject.inProgress}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const pct = Math.round(((currentIndex + (isAnswered ? 1 : 0)) / deck.length) * 100);
  const displayOptions = currentQ.shuffledOptions ?? currentQ.options ?? [];
  const normTfCorrect =
    currentQ.type === 'tf'
      ? normalizeBooleanAnswer(currentQ.correctAnswer as string | boolean)
      : null;

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className={`surface-card rounded-2xl ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'
      } space-y-6 relative`}
    >
      {/* Top progress metadata + streak pill + sound toggle */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums font-semibold text-[#F8FAFC]">
              {t.quiz.questionOf(currentIndex + 1, deck.length)}
            </span>

            <DifficultyBadge difficulty={currentQ.difficulty} />

            {sessionStreak >= 3 && (
              <span
                key={streakPulseKey}
                className="animate-streak-pulse inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F59E0B]/15 border border-[#F59E0B]/35 text-[#FBBF24] tabular-nums"
              >
                <Flame className="w-3 h-3" aria-hidden="true" />
                <span>{t.quiz.streakLabel(sessionStreak)}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span
              dir="ltr"
              className="ltr-isolate px-2.5 py-0.5 rounded-md bg-[#070B14] border border-white/[0.08] text-[11px] font-medium text-[#CBD5E1] max-w-[190px] truncate"
            >
              {skillInfo?.skill.name ?? currentQ.skillId}
            </span>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={t.quiz.soundToggleAria}
              aria-pressed={soundEnabled}
              title={soundEnabled ? t.quiz.soundOn : t.quiz.soundOff}
              className={`inline-flex items-center justify-center w-7 h-7 rounded-md border transition-colors cursor-pointer ${
                soundEnabled
                  ? 'border-white/[0.1] bg-[#070B14] text-[#22D3EE] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45'
                  : 'border-white/[0.06] bg-[#070B14]/60 text-[#64748B] hover:text-[#94A3B8]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
        <div className="w-full h-1.5 rounded-full bg-[#070B14] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] via-[#06B6D4] to-[#10B981] progress-glow-cyan transition-[width] duration-500 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Prompt (questions are academic English so isolate LTR cleanly) */}
      <div key={currentQ.id} className="space-y-6 animate-panel-enter">
      <div className="space-y-3">
        <p
          dir="ltr"
          className="ltr-isolate text-base sm:text-lg font-semibold text-[#F8FAFC] leading-relaxed text-left"
        >
          <MathText text={currentQ.prompt} />
        </p>

        {currentQ.codeSnippet && (
          <pre
            dir="ltr"
            className="ltr-isolate rounded-xl border border-white/[0.08] bg-[#070B14] p-4 overflow-x-auto text-[13px] font-mono text-[#F8FAFC] text-left"
          >
            <code>{currentQ.codeSnippet}</code>
          </pre>
        )}
      </div>

      {/* Answer controls */}
      {currentQ.type === 'mcq' && (
        <div
          dir="ltr"
          className="ltr-isolate grid grid-cols-1 gap-2.5"
          role="radiogroup"
          aria-label={lang === 'ar' ? 'اختيارات الإجابة' : 'Answer options'}
        >
          {displayOptions.map((opt, idx) => {
            const displayLetter = String.fromCharCode(65 + idx);
            const isSelected = selectedOption === opt.id;
            const isCorrectOpt =
              opt.id.trim().toLowerCase() === String(currentQ.correctAnswer).trim().toLowerCase();

            let optClass =
              'border-white/[0.08] bg-[#070B14]/90 text-[#F8FAFC] hover:border-[#06B6D4]/55 hover:bg-[#141D2F]';
            let badgeClass = 'bg-white/[0.05] border-white/[0.08] text-[#94A3B8]';

            if (isAnswered) {
              if (isSelected && isCorrectOpt) {
                optClass = 'animate-quiz-pop border-[#10B981] bg-[#10B981]/14 text-[#F8FAFC]';
                badgeClass = 'bg-[#10B981] border-[#10B981] text-[#070B14]';
              } else if (isSelected && !isCorrectOpt) {
                optClass = 'animate-quiz-shake border-[#EF4444] bg-[#EF4444]/14 text-[#F8FAFC]';
                badgeClass = 'bg-[#EF4444] border-[#EF4444] text-[#F8FAFC]';
              } else if (isCorrectOpt) {
                optClass =
                  'border-dashed border-[#10B981]/85 bg-[#10B981]/10 text-[#F8FAFC]';
                badgeClass = 'bg-[#10B981]/20 border-[#10B981]/50 text-[#34D399]';
              } else {
                optClass = 'border-white/[0.05] bg-[#070B14]/45 text-[#94A3B8] opacity-65';
              }
            } else if (isSelected) {
              optClass = 'border-[#06B6D4] bg-[#06B6D4]/15 text-[#F8FAFC]';
              badgeClass = 'bg-[#06B6D4] border-[#06B6D4] text-[#070B14]';
            }

            const showBurstHere = isAnswered && isSelected && isCorrectOpt && burstKey !== null;

            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                data-option-id={opt.id}
                aria-checked={isSelected}
                disabled={isAnswered}
                onClick={() => {
                  if (!isAnswered && !submissionLockRef.current) {
                    setSelectedOption(opt.id);
                  }
                }}
                className={`relative w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${optClass}`}
              >
                {showBurstHere && <ConfettiBurst key={burstKey} />}
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-6 h-6 rounded-md border text-[11px] font-mono font-bold flex items-center justify-center shrink-0 transition-colors ${badgeClass}`}
                  >
                    {displayLetter}
                  </span>
                  <span
                    dir="auto"
                    className={
                      hasMathDelimiters(opt.text)
                        ? 'min-w-0 overflow-x-auto leading-relaxed'
                        : /[\u0600-\u06FF]/.test(opt.text)
                        ? 'min-w-0 break-words leading-relaxed'
                        : 'font-mono break-words'
                    }
                  >
                    <MathText text={opt.text} />
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isAnswered && !isSelected && isCorrectOpt && (
                    <span
                      dir={isRTL ? 'rtl' : 'ltr'}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 text-[#34D399]"
                    >
                      {t.quiz.correctAnswer}
                    </span>
                  )}
                  {isAnswered && isCorrectOpt && (
                    <AnimatedCheckIcon className="w-4 h-4 text-[#10B981] shrink-0" />
                  )}
                  {isAnswered && isSelected && !isCorrectOpt && (
                    <AnimatedXIcon className="w-4 h-4 text-[#EF4444] shrink-0" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {currentQ.type === 'tf' && (
        <div
          dir="ltr"
          className="ltr-isolate grid grid-cols-2 gap-3"
          role="radiogroup"
          aria-label={lang === 'ar' ? 'صح أو غلط' : 'True or False'}
        >
          {(['true', 'false'] as const).map((val) => {
            const isSelected = selectedOption === val;
            const isCorrectOpt = normTfCorrect === val;
            let cls =
              'border-white/[0.08] bg-[#070B14]/90 text-[#F8FAFC] hover:border-[#06B6D4]/55 hover:bg-[#141D2F]';
            if (isAnswered) {
              if (isSelected && isCorrectOpt) {
                cls = 'animate-quiz-pop border-[#10B981] bg-[#10B981]/14 text-[#F8FAFC]';
              } else if (isSelected && !isCorrectOpt) {
                cls = 'animate-quiz-shake border-[#EF4444] bg-[#EF4444]/14 text-[#F8FAFC]';
              } else if (isCorrectOpt) {
                cls = 'border-dashed border-[#10B981]/85 bg-[#10B981]/10 text-[#F8FAFC]';
              } else {
                cls = 'border-white/[0.05] bg-[#070B14]/45 text-[#94A3B8] opacity-65';
              }
            } else if (isSelected) {
              cls = 'border-[#06B6D4] bg-[#06B6D4]/15 text-[#F8FAFC]';
            }

            const showBurstHere = isAnswered && isSelected && isCorrectOpt && burstKey !== null;

            return (
              <button
                key={val}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isAnswered}
                onClick={() => {
                  if (!isAnswered && !submissionLockRef.current) {
                    setSelectedOption(val);
                  }
                }}
                className={`relative px-4 py-3.5 rounded-xl border text-sm font-semibold capitalize transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:cursor-default ${cls}`}
              >
                {showBurstHere && <ConfettiBurst key={burstKey} />}
                <span>{val === 'true' ? 'True' : 'False'}</span>
                {isAnswered && isCorrectOpt && (
                  <AnimatedCheckIcon className="w-4 h-4 text-[#10B981] shrink-0" />
                )}
                {isAnswered && isSelected && !isCorrectOpt && (
                  <AnimatedXIcon className="w-4 h-4 text-[#EF4444] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {currentQ.type === 'short' && (
        <div className="space-y-2 relative">
          <label htmlFor={`short-answer-${currentQ.id}`} className="block text-xs text-[#94A3B8]">
            {t.quiz.fillBlankHint}
          </label>
          <div className="relative">
            {isAnswered && lastOutcomeCorrect && burstKey !== null && (
              <ConfettiBurst key={burstKey} />
            )}
            <input
              ref={shortInputRef}
              id={`short-answer-${currentQ.id}`}
              type="text"
              dir="ltr"
              disabled={isAnswered}
              value={shortInput}
              onChange={(e) => setShortInput(e.target.value)}
              placeholder={t.quiz.typeAnswerPlaceholder}
              className={`ltr-isolate w-full px-4 py-3 rounded-xl border bg-[#070B14] text-sm font-mono text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none disabled:opacity-90 transition-colors text-left ${
                isAnswered
                  ? lastOutcomeCorrect
                    ? 'animate-quiz-pop border-[#10B981] bg-[#10B981]/10'
                    : 'animate-quiz-shake border-[#EF4444] bg-[#EF4444]/10'
                  : 'border-white/[0.1] focus:border-[#06B6D4]'
              }`}
            />
          </div>
        </div>
      )}
      </div>

      {/* Instant Feedback Explanation Card */}
      {isAnswered && (
        <div
          role="status"
          aria-live="polite"
          className={`animate-quiz-explanation rounded-xl border p-4 space-y-2 ${
            lastOutcomeCorrect
              ? 'border-[#10B981]/35 bg-[#10B981]/10'
              : 'border-[#EF4444]/35 bg-[#EF4444]/10'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                lastOutcomeCorrect
                  ? 'bg-[#10B981]/20 text-[#34D399]'
                  : 'bg-[#EF4444]/20 text-[#FCA5A5]'
              }`}
            >
              {lastOutcomeCorrect ? (
                <>
                  <AnimatedCheckIcon className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'صح عليك!' : 'Correct!'}</span>
                </>
              ) : (
                <>
                  <AnimatedXIcon className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'قريبة — شوف الفكرة' : 'Close — check the explanation'}</span>
                </>
              )}
            </span>

            {currentQ.type === 'short' && !lastOutcomeCorrect && (
              <span className="text-xs px-2 py-0.5 rounded-md bg-[#070B14] border border-[#10B981]/35 text-[#34D399]">
                {t.quiz.correctAnswer}:{' '}
                <span
                  dir="ltr"
                  className={`ltr-isolate ${
                    hasMathDelimiters(currentQ.correctAnswer) ? '' : 'font-mono'
                  }`}
                >
                  <MathText text={currentQ.correctAnswer} />
                </span>
              </span>
            )}
          </div>

          <p
            dir="auto"
            className="quiz-explanation-ink text-sm text-[#F8FAFC]/90 leading-relaxed"
          >
            <MathText text={currentQ.explanation} />
          </p>

          <div className="pt-1 flex justify-end">
            <ReportIssueButton
              compact
              context={{
                subject: skillInfo?.subject.title ?? label,
                itemType: 'Quiz Question',
                itemId: currentQ.id,
                title: currentQ.prompt.slice(0, 70),
              }}
              onToast={onToast}
            />
          </div>

          {pendingTriggerInfo && (
            <div className="remediation-inline-banner pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#EF4444]/20">
              <p className="remediation-inline-text text-xs font-medium text-[#FBBF24]">{t.quiz.remediationTriggered}</p>
              <button
                type="button"
                onClick={() => {
                  clearTimers();
                  onTriggerRemediation(
                    pendingTriggerInfo.subjectId,
                    pendingTriggerInfo.skillId,
                    pendingTriggerInfo.consecutiveWrong,
                    pendingTriggerInfo.questionId
                  );
                }}
                className="remediation-inline-text inline-flex items-center gap-1.5 text-xs font-semibold text-[#FBBF24] hover:underline cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.remediation.practiceBtn}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Action footer */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
        <button
          type="button"
          onClick={restartQuiz}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.quiz.retryQuiz}</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-[11px] text-[#64748B]">
            {!isAnswered
              ? lang === 'ar'
                ? 'اضغط Enter لتأكيد الإجابة'
                : 'Press Enter to submit'
              : lang === 'ar'
              ? 'اضغط Enter للسؤال التالي'
              : 'Press Enter for next'}
          </span>

          {!isAnswered ? (
            <button
              type="button"
              disabled={!currentAnswerValue.trim()}
              onClick={handleCheck}
              className="btn-primary-tech px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {t.quiz.submitAnswer}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#10B981] text-[#070B14] hover:bg-[#059669] transition-colors cursor-pointer shadow-[0_4px_14px_-4px_rgba(16,185,129,0.55)]"
            >
              <span>
                {currentIndex + 1 >= deck.length ? t.quiz.finishQuiz : t.quiz.nextQuestion}
              </span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
