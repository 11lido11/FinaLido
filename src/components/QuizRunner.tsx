import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  RotateCcw,
  Swords,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type { Question } from '../types/curriculum';
import type { QuizAnswerRecord, StudentProgress } from '../types/progress';
import {
  appendQuizSession,
  evaluateAndRecordAnswer,
  gradeQuestionAnswer,
  normalizeBooleanAnswer,
  orderQuizQuestions,
  summarizeSessionBySkill,
  type QuestionOrder,
  type ShuffledQuestion,
} from '../engine/assessmentEngine';
import {
  buildRetrySessionKey,
  clearQuizSession,
  extractOptionOrder,
  loadQuizSession,
  restoreDeckFromSession,
  saveQuizSession,
  type SavedQuizAnswer,
  type SavedRemediationTrigger,
} from '../engine/quizSession';
import { playCorrectTone, playWrongTone } from '../engine/soundEffects';
import { getSkillById, getSubjectById } from '../data/registry';
import { useLanguage } from '../i18n/LanguageContext';
import { useMascot } from '../context/MascotContext';
import { DifficultyBadge } from './DifficultyBadge';
import { DuelShareModal } from './DuelShareModal';
import { hasMathDelimiters, MathText } from './MathText';
import { ReportQuestionButton } from './ReportQuestionButton';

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
  /** When true, keep the exact question & option order passed in (used by 1v1 Quiz Duel). */
  preserveOrder?: boolean;
  /** When true, grade locally without appending to progress/mastery/vault history (e.g. Duel rematches). */
  skipProgressStats?: boolean;
  /** Stable key identifying this quiz scope so unfinished sessions persist across reloads. */
  sessionKey?: string;
  /** Optional callback invoked once when the learner finishes the quiz deck. */
  onComplete?: (summary?: { answers: QuizAnswerRecord[]; elapsedSeconds: number }) => void;
}

interface InitialQuizSnapshot {
  deck: ShuffledQuestion[];
  currentIndex: number;
  answers: QuizAnswerRecord[];
  answersById: Record<string, SavedQuizAnswer>;
  triggeredByQuestionId: Record<string, SavedRemediationTrigger>;
  sessionStreak: number;
  selectedOption: string;
  shortInput: string;
  submittedAnswer: string | null;
  lastOutcomeCorrect: boolean | null;
  pendingTriggerInfo: SavedRemediationTrigger | null;
  resumedBanner: { current: number; total: number; answered: number } | null;
}

function buildInitialQuizSnapshot(
  resolvedKey: string,
  questions: readonly Question[],
  order: QuestionOrder,
  forceFresh: boolean,
  preserveOrder = false
): InitialQuizSnapshot {
  if (!forceFresh && questions.length > 0) {
    const saved = loadQuizSession(resolvedKey);
    if (saved) {
      const restored = restoreDeckFromSession(saved, questions);
      if (restored && restored.answersList.length > 0) {
        const resumeQ = restored.deck[restored.resumeIndex];
        const existingAnswer = resumeQ ? restored.answers[resumeQ.id] : undefined;
        const isShort = resumeQ?.type === 'short';
        return {
          deck: restored.deck,
          currentIndex: restored.resumeIndex,
          answers: restored.answersList.map((a) => ({
            questionId: a.questionId,
            skillId: a.skillId,
            userAnswer: a.userAnswer,
            isCorrect: a.isCorrect,
          })),
          answersById: restored.answers,
          triggeredByQuestionId: restored.triggeredRemediationByQuestionId,
          sessionStreak: restored.sessionStreak,
          selectedOption: existingAnswer && !isShort ? existingAnswer.userAnswer : '',
          shortInput: existingAnswer && isShort ? existingAnswer.userAnswer : '',
          submittedAnswer: existingAnswer ? existingAnswer.userAnswer : null,
          lastOutcomeCorrect: existingAnswer ? existingAnswer.isCorrect : null,
          pendingTriggerInfo:
            resumeQ && existingAnswer
              ? restored.triggeredRemediationByQuestionId[resumeQ.id] ?? null
              : null,
          resumedBanner: {
            current: restored.resumeIndex + 1,
            total: restored.deck.length,
            answered: restored.answersList.length,
          },
        };
      }
      // Clean up stale/empty session safely without crashing
      clearQuizSession(resolvedKey);
    }
  }

  return {
    deck: preserveOrder
      ? questions.map((q) => ({
          ...q,
          shuffledOptions: q.type === 'mcq' && q.options ? [...q.options] : undefined,
        }))
      : orderQuizQuestions(questions, order),
    currentIndex: 0,
    answers: [],
    answersById: {},
    triggeredByQuestionId: {},
    sessionStreak: 0,
    selectedOption: '',
    shortInput: '',
    submittedAnswer: null,
    lastOutcomeCorrect: null,
    pendingTriggerInfo: null,
    resumedBanner: null,
  };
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
  preserveOrder = false,
  skipProgressStats = false,
  sessionKey,
  onComplete,
}: QuizRunnerProps) {
  const { lang, isRTL, t } = useLanguage();
  const { acquireSession, enterThinking, reportAnswer, resetMascot } = useMascot();

  // Stable order-independent question-set signature so parent re-renders never wipe an active quiz
  const questionSetKey = useMemo(
    () => questions.map((q) => q.id).sort().join('|'),
    [questions]
  );

  const resolvedSessionKey = useMemo(
    () =>
      sessionKey ??
      buildRetrySessionKey(
        'fallback',
        questionSetKey ? questionSetKey.split('|') : [],
        `${mode}:${subjectId}`
      ),
    [sessionKey, questionSetKey, mode, subjectId]
  );

  const initSignature = `${resolvedSessionKey}::${questionSetKey}::${order}`;

  // Synchronous initial snapshot avoids flashing Question 1 before resuming saved progress
  const initialSnapshotRef = useRef<InitialQuizSnapshot | null>(null);
  if (initialSnapshotRef.current === null) {
    initialSnapshotRef.current = buildInitialQuizSnapshot(
      resolvedSessionKey,
      questions,
      order,
      false,
      preserveOrder
    );
  }
  const initial = initialSnapshotRef.current;

  const [deck, setDeck] = useState<ShuffledQuestion[]>(() => initial.deck);
  const [currentIndex, setCurrentIndex] = useState(() => initial.currentIndex);
  const [selectedOption, setSelectedOption] = useState(() => initial.selectedOption);
  const [shortInput, setShortInput] = useState(() => initial.shortInput);
  const [submittedAnswer, setSubmittedAnswer] = useState<string | null>(() => initial.submittedAnswer);
  const [lastOutcomeCorrect, setLastOutcomeCorrect] = useState<boolean | null>(
    () => initial.lastOutcomeCorrect
  );
  const [pendingTriggerInfo, setPendingTriggerInfo] = useState<SavedRemediationTrigger | null>(
    () => initial.pendingTriggerInfo
  );
  const [resumedBanner, setResumedBanner] = useState<{
    current: number;
    total: number;
    answered: number;
  } | null>(() => initial.resumedBanner);
  const [burstKey, setBurstKey] = useState<number | null>(null);
  const [sessionStreak, setSessionStreak] = useState(() => initial.sessionStreak);
  const [streakPulseKey, setStreakPulseKey] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>(() => initial.answers);
  const [finished, setFinished] = useState(false);
  const [finishedElapsedSeconds, setFinishedElapsedSeconds] = useState(0);
  const [duelShareOpen, setDuelShareOpen] = useState(false);
  const startedAtRef = useRef<number>(Date.now());

  // Refs prevent double-submissions, stale closures, and leaked timers
  const submissionLockRef = useRef(initial.submittedAnswer !== null);
  const remediationTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const shortInputRef = useRef<HTMLInputElement>(null);
  const latestProgressRef = useRef<StudentProgress>(progress);
  const answersRef = useRef<QuizAnswerRecord[]>(initial.answers);
  const answersByIdRef = useRef<Record<string, SavedQuizAnswer>>(initial.answersById);
  const triggeredByQRef = useRef<Record<string, SavedRemediationTrigger>>(
    initial.triggeredByQuestionId
  );
  const deckRef = useRef<ShuffledQuestion[]>(initial.deck);
  const currentIndexRef = useRef<number>(initial.currentIndex);
  const sessionStreakRef = useRef<number>(initial.sessionStreak);
  const finishedRef = useRef<boolean>(false);
  const initSignatureRef = useRef<string>(initSignature);
  const resolvedKeyRef = useRef<string>(resolvedSessionKey);
  const metaRef = useRef({ subjectId, mode, label });

  const soundEnabled = progress.preferences.soundEnabled !== false;

  useEffect(() => {
    latestProgressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    metaRef.current = { subjectId, mode, label };
  }, [subjectId, mode, label]);

  useEffect(() => {
    resolvedKeyRef.current = resolvedSessionKey;
  }, [resolvedSessionKey]);

  const persistSnapshot = useCallback(
    (overrides?: {
      currentIndex?: number;
      sessionStreak?: number;
      deck?: ShuffledQuestion[];
    }) => {
      if (finishedRef.current) return;
      const activeDeck = overrides?.deck ?? deckRef.current;
      if (activeDeck.length === 0) return;
      const savedAnswers = answersByIdRef.current;
      if (Object.keys(savedAnswers).length === 0) return;

      saveQuizSession({
        key: resolvedKeyRef.current,
        subjectId: metaRef.current.subjectId,
        mode: metaRef.current.mode,
        label: metaRef.current.label,
        questionIds: activeDeck.map((q) => q.id),
        optionOrderByQuestionId: extractOptionOrder(activeDeck),
        currentIndex: overrides?.currentIndex ?? currentIndexRef.current,
        answers: savedAnswers,
        sessionStreak: overrides?.sessionStreak ?? sessionStreakRef.current,
        triggeredRemediationByQuestionId: triggeredByQRef.current,
      });
    },
    []
  );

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

  const applySnapshot = useCallback(
    (snap: InitialQuizSnapshot) => {
      finishedRef.current = false;
      deckRef.current = snap.deck;
      currentIndexRef.current = snap.currentIndex;
      answersRef.current = snap.answers;
      answersByIdRef.current = snap.answersById;
      triggeredByQRef.current = snap.triggeredByQuestionId;
      sessionStreakRef.current = snap.sessionStreak;
      submissionLockRef.current = snap.submittedAnswer !== null;

      setDeck(snap.deck);
      setCurrentIndex(snap.currentIndex);
      setAnswers(snap.answers);
      setFinished(false);
      setFinishedElapsedSeconds(0);
      setDuelShareOpen(false);
      startedAtRef.current = Date.now();
      setSessionStreak(snap.sessionStreak);
      setSelectedOption(snap.selectedOption);
      setShortInput(snap.shortInput);
      setSubmittedAnswer(snap.submittedAnswer);
      setLastOutcomeCorrect(snap.lastOutcomeCorrect);
      setPendingTriggerInfo(snap.pendingTriggerInfo);
      setResumedBanner(snap.resumedBanner);
      setBurstKey(null);
    },
    []
  );

  const initialMascotSyncedRef = useRef(false);

  useEffect(() => {
    const release = acquireSession();
    if (!initialMascotSyncedRef.current) {
      initialMascotSyncedRef.current = true;
      if (deckRef.current.length > 0) {
        const current = deckRef.current[currentIndexRef.current];
        const existing = current ? answersByIdRef.current[current.id] : undefined;
        if (!existing) {
          enterThinking();
        } else if (existing.isCorrect) {
          enterThinking({ showMessage: false });
        }
      }
    }
    return () => {
      release();
      initialMascotSyncedRef.current = false;
      resetMascot();
    };
  }, [acquireSession, enterThinking, resetMascot]);

  // Save on exit / refresh / tab hide / unmount so no answered question is lost
  useEffect(() => {
    const flushSave = () => persistSnapshot();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSave();
      }
    };
    window.addEventListener('beforeunload', flushSave);
    window.addEventListener('pagehide', flushSave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      flushSave();
      window.removeEventListener('beforeunload', flushSave);
      window.removeEventListener('pagehide', flushSave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [persistSnapshot]);

  // Re-initialize only when the quiz scope (sessionKey / question set / order) actually changes
  useEffect(() => {
    if (initSignatureRef.current === initSignature) return;
    // Flush the previous quiz session before switching to a different one
    persistSnapshot();
    initSignatureRef.current = initSignature;
    resolvedKeyRef.current = resolvedSessionKey;
    clearTimers();
    resetMascot();
    const snap = buildInitialQuizSnapshot(
      resolvedSessionKey,
      questions,
      order,
      false,
      preserveOrder
    );
    applySnapshot(snap);
    if (snap.deck.length > 0) {
      if (snap.submittedAnswer === null) {
        enterThinking();
      } else if (snap.lastOutcomeCorrect === true) {
        enterThinking({ showMessage: false });
      }
    }
  }, [
    initSignature,
    resolvedSessionKey,
    questions,
    order,
    preserveOrder,
    persistSnapshot,
    clearTimers,
    resetMascot,
    enterThinking,
    applySnapshot,
  ]);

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
    clearQuizSession(resolvedSessionKey);
    const fresh = buildInitialQuizSnapshot(
      resolvedSessionKey,
      questions,
      order,
      true,
      preserveOrder
    );
    applySnapshot(fresh);
    if (fresh.deck.length > 0) {
      enterThinking();
    }
  }, [
    clearTimers,
    resetMascot,
    enterThinking,
    resolvedSessionKey,
    questions,
    order,
    preserveOrder,
    applySnapshot,
  ]);

  const skillInfo = currentQ ? getSkillById(currentQ.skillId) : undefined;
  const currentAnswerValue = currentQ
    ? currentQ.type === 'short'
      ? shortInput
      : selectedOption
    : '';

  const handleCheck = useCallback(() => {
    if (!currentQ) return;
    if (submissionLockRef.current || submittedAnswer !== null) return;
    // Hard guard against double-counting any question already recorded in a resumed session
    if (answersByIdRef.current[currentQ.id]) return;
    if (!currentAnswerValue.trim()) return;

    // Synchronously lock immediately so rapid clicks / Enter presses never double-record
    submissionLockRef.current = true;
    clearTimers();

    const resolvedSubjectId = skillInfo?.subject.id ?? subjectId;
    const isCorrect = skipProgressStats
      ? gradeQuestionAnswer(currentQ, currentAnswerValue)
      : (() => {
          const res = evaluateAndRecordAnswer(
            latestProgressRef.current,
            resolvedSubjectId,
            currentQ,
            currentAnswerValue
          );
          latestProgressRef.current = res.updatedProgress;
          onUpdateProgress(res.updatedProgress);
          onRecordVaultAnswer?.({
            questionId: currentQ.id,
            subjectId: resolvedSubjectId,
            skillId: currentQ.skillId,
            isCorrect: res.isCorrect,
            userAnswer: currentAnswerValue,
          });
          if (!res.isCorrect && res.triggeredRemediation) {
            const triggerPayload: SavedRemediationTrigger = {
              subjectId: resolvedSubjectId,
              skillId: currentQ.skillId,
              consecutiveWrong: res.updatedMetric.consecutiveWrong,
              questionId: currentQ.id,
            };
            triggeredByQRef.current = {
              ...triggeredByQRef.current,
              [currentQ.id]: triggerPayload,
            };
            setPendingTriggerInfo(triggerPayload);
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
          return res.isCorrect;
        })();

    const record: QuizAnswerRecord = {
      questionId: currentQ.id,
      skillId: currentQ.skillId,
      userAnswer: currentAnswerValue,
      isCorrect,
    };

    const nextAnswers = [...answersRef.current, record];
    answersRef.current = nextAnswers;
    answersByIdRef.current = {
      ...answersByIdRef.current,
      [currentQ.id]: record,
    };

    const nextStreak = isCorrect ? sessionStreakRef.current + 1 : 0;
    sessionStreakRef.current = nextStreak;

    setAnswers(nextAnswers);
    setSubmittedAnswer(currentAnswerValue);
    setLastOutcomeCorrect(isCorrect);
    setSessionStreak(nextStreak);
    reportAnswer(isCorrect, currentQ.skillId);

    if (isCorrect) {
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
    } else if (soundEnabled) {
      playWrongTone();
    }

    // Persist immediately after grading and updating remediation trigger state
    persistSnapshot({ currentIndex: currentIndexRef.current, sessionStreak: nextStreak });
  }, [
    currentQ,
    submittedAnswer,
    currentAnswerValue,
    clearTimers,
    skillInfo?.subject.id,
    subjectId,
    skipProgressStats,
    onUpdateProgress,
    onRecordVaultAnswer,
    reportAnswer,
    soundEnabled,
    onTriggerRemediation,
    persistSnapshot,
  ]);

  const handleNext = useCallback(() => {
    if (!currentQ || submittedAnswer === null) return;
    clearTimers();

    if (currentIndex + 1 >= deck.length) {
      const seen = new Set<string>();
      const finalList = answersRef.current.filter((a) => {
        if (seen.has(a.questionId)) return false;
        seen.add(a.questionId);
        return true;
      });
      if (!skipProgressStats) {
        const saved = appendQuizSession(latestProgressRef.current, {
          subjectId,
          mode,
          label,
          answers: finalList,
        });
        latestProgressRef.current = saved;
        onUpdateProgress(saved);
      }

      const elapsed = Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000));
      finishedRef.current = true;
      clearQuizSession(resolvedSessionKey);
      setResumedBanner(null);

      const finalCorrect = finalList.filter((a) => a.isCorrect).length;
      const finalPct =
        finalList.length > 0 ? Math.round((finalCorrect / finalList.length) * 100) : 0;
      if (finalList.length > 0 && finalPct >= 75 && !skipProgressStats) {
        onCelebrate?.();
        onToast?.(
          lang === 'ar' ? `أداء جامد! دقة ${finalPct}%` : `Awesome work! ${finalPct}% accuracy`,
          'success'
        );
      }

      resetMascot();
      setFinishedElapsedSeconds(elapsed);
      setFinished(true);
      onComplete?.({ answers: finalList, elapsedSeconds: elapsed });
      return;
    }

    const nextIdx = currentIndex + 1;
    currentIndexRef.current = nextIdx;
    persistSnapshot({ currentIndex: nextIdx });
    setCurrentIndex(nextIdx);
    const nextQ = deck[nextIdx];
    const existing = nextQ ? answersByIdRef.current[nextQ.id] : undefined;
    if (nextQ && existing) {
      const isShort = nextQ.type === 'short';
      submissionLockRef.current = true;
      setSelectedOption(isShort ? '' : existing.userAnswer);
      setShortInput(isShort ? existing.userAnswer : '');
      setSubmittedAnswer(existing.userAnswer);
      setLastOutcomeCorrect(existing.isCorrect);
      setPendingTriggerInfo(triggeredByQRef.current[nextQ.id] ?? null);
      setBurstKey(null);
    } else {
      resetQuestionInputs();
      enterThinking();
    }
  }, [
    currentQ,
    submittedAnswer,
    clearTimers,
    currentIndex,
    deck,
    subjectId,
    skipProgressStats,
    mode,
    label,
    lang,
    resolvedSessionKey,
    persistSnapshot,
    onUpdateProgress,
    onCelebrate,
    onToast,
    onComplete,
    resetQuestionInputs,
    resetMascot,
    enterThinking,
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
          <div className="flex flex-wrap items-center gap-2.5">
            {finalAnswers.length > 0 && Boolean(getSubjectById(subjectId)) && (
              <button
                type="button"
                onClick={() => setDuelShareOpen(true)}
                className="active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold border border-[#06B6D4]/45 bg-[#06B6D4]/15 text-[#67E8F9] hover:border-[#22D3EE] hover:bg-[#06B6D4]/22 transition-colors cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.duel.challengeCta}</span>
              </button>
            )}
            <button
              type="button"
              onClick={restartQuiz}
              className="active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-white/[0.08] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.quiz.retryQuiz}</span>
            </button>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="btn-primary-tech active:scale-[0.97] px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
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

        {/* Question-by-question Answer Review */}
        {finalAnswers.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-white/[0.06]">
            <h4 className="text-sm font-semibold text-[#F8FAFC]">
              {t.exam.reviewAnswers}
            </h4>
            <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pe-1">
              {finalAnswers.map((rec, idx) => {
                const q = deck.find((item) => item.id === rec.questionId);
                if (!q) return null;
                const qInfo = getSkillById(q.skillId);
                const readable = (raw: string) => {
                  if (!raw) return t.exam.noAnswer;
                  if (q.type === 'mcq' && q.options) {
                    const match = q.options.find(
                      (o) => o.id.trim().toLowerCase() === raw.trim().toLowerCase()
                    );
                    if (match) return match.text;
                  }
                  if (q.type === 'tf') {
                    const norm = normalizeBooleanAnswer(raw);
                    if (norm === 'true') return 'True';
                    if (norm === 'false') return 'False';
                  }
                  return raw;
                };
                return (
                  <article
                    key={rec.questionId}
                    className={`cv-auto rounded-xl border p-3.5 sm:p-4 space-y-2.5 bg-[#070B14]/75 ${
                      rec.isCorrect
                        ? 'border-[#10B981]/28'
                        : 'border-[#EF4444]/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2 min-w-0">
                        {rec.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" aria-hidden="true" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <div className="min-w-0 space-y-1">
                          <span className="text-[11px] font-mono text-[#94A3B8] ltr-isolate">
                            #{idx + 1}
                          </span>
                          <p
                            dir="ltr"
                            className="ltr-isolate text-xs sm:text-sm font-medium text-[#F8FAFC] leading-relaxed text-left"
                          >
                            <MathText text={q.prompt} />
                          </p>
                        </div>
                      </div>

                      <ReportQuestionButton
                        compact
                        context={{
                          subjectTitle: qInfo?.subject.title ?? label,
                          subjectId: qInfo?.subject.id ?? subjectId,
                          questionId: q.id,
                          location: q.lessonId ? `Quiz Review · ${q.lessonId}` : `Quiz Review · ${mode}`,
                          stem: q.prompt,
                        }}
                        onToast={onToast}
                      />
                    </div>

                    {!rec.isCorrect && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] ps-6">
                        <div className="rounded-lg border border-[#EF4444]/25 bg-[#EF4444]/8 px-2.5 py-1.5 text-[#FCA5A5]">
                          <span className="opacity-80">{t.quiz.yourAnswer}: </span>
                          <span dir="ltr" className="ltr-isolate font-mono">
                            <MathText text={readable(rec.userAnswer)} />
                          </span>
                        </div>
                        <div className="rounded-lg border border-[#10B981]/25 bg-[#10B981]/8 px-2.5 py-1.5 text-[#86EFAC]">
                          <span className="opacity-80">{t.quiz.correctAnswer}: </span>
                          <span dir="ltr" className="ltr-isolate font-mono">
                            <MathText text={readable(q.correctAnswer)} />
                          </span>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {finalAnswers.length > 0 && Boolean(getSubjectById(subjectId)) && (
          <DuelShareModal
            open={duelShareOpen}
            subjectId={subjectId}
            answers={finalAnswers}
            elapsedSeconds={finishedElapsedSeconds}
            onClose={() => setDuelShareOpen(false)}
            onToast={onToast}
          />
        )}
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
      {/* Subtle resume banner when continuing an unfinished saved session */}
      {resumedBanner && (
        <div
          role="status"
          className="quiz-resume-banner flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border border-[#06B6D4]/30 bg-[#06B6D4]/10 text-xs"
        >
          <p className="quiz-resume-text text-[#67E8F9] font-medium tabular-nums">
            <span className="font-semibold">{t.quiz.resumeBannerTitle}</span>
            <span className="mx-1.5 opacity-60">·</span>
            <span>
              {t.quiz.resumeBannerText(
                resumedBanner.current,
                resumedBanner.total,
                resumedBanner.answered
              )}
            </span>
          </p>
          <button
            type="button"
            onClick={restartQuiz}
            className="quiz-resume-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/[0.12] bg-[#070B14]/70 text-[#F8FAFC] font-semibold hover:border-[#06B6D4]/55 transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>{t.quiz.startOver}</span>
          </button>
        </div>
      )}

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

      {/* Subtle report row separated from answer choices and Next/Submit buttons */}
      <div className="pt-2 border-t border-white/[0.05] flex items-center justify-end">
        <ReportQuestionButton
          compact
          context={{
            subjectTitle: skillInfo?.subject.title ?? label,
            subjectId: skillInfo?.subject.id ?? subjectId,
            questionId: currentQ.id,
            location: currentQ.lessonId ? `Quiz · ${currentQ.lessonId}` : `Quiz · ${mode}`,
            stem: currentQ.prompt,
          }}
          onToast={onToast}
        />
      </div>
    </div>
  );
}
