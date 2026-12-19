import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Grid,
  Play,
  RotateCcw,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import { getAllSubjects, getSkillById } from '../data/registry';
import {
  appendQuizSession,
  gradeQuestionAnswer,
  recordSkillAnswer,
  shuffleQuizQuestions,
  summarizeSessionBySkill,
  type ShuffledQuestion,
} from '../engine/assessmentEngine';
import type { Question } from '../types/curriculum';
import type { QuizAnswerRecord, StudentProgress } from '../types/progress';
import { QuizRunner } from '../components/QuizRunner';
import { ReportIssueButton } from '../components/ReportIssueButton';
import { handleCardSpotlight } from '../utils/spotlight';
import type { RouteView } from '../engine/router';

interface ExamPageProps {
  initialSubjectId?: string;
  progress: StudentProgress;
  onUpdateProgress: (next: StudentProgress) => void;
  onRecordVaultAnswer: (payload: {
    questionId: string;
    subjectId: string;
    skillId: string;
    isCorrect: boolean;
    userAnswer: string;
  }) => void;
  onTriggerRemediation: (subjectId: string, skillId: string, consecutiveWrong: number) => void;
  onOpenSkillRemediation: (subjectId: string, skillId: string) => void;
  onNavigate: (route: RouteView) => void;
  onToast: (message: string, variant?: 'success' | 'info' | 'warning') => void;
  onCelebrate: () => void;
}

type ExamPhase = 'setup' | 'live' | 'report' | 'retry';
type CountChoice = 10 | 20 | 30 | 'all';
type TimerChoice = 10 | 15 | 30 | 45 | 0; // 0 = untimed
type ReviewFilter = 'all' | 'wrong' | 'flagged';

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function readableAnswer(q: Question, raw: string): string {
  if (!raw || !raw.trim()) return 'Unanswered';
  if (q.type === 'mcq' && q.options) {
    const match = q.options.find((o) => o.id.toLowerCase() === raw.trim().toLowerCase());
    return match ? match.text : raw;
  }
  if (q.type === 'tf') {
    const low = raw.trim().toLowerCase();
    if (low === 'true' || low === 't') return 'True';
    if (low === 'false' || low === 'f') return 'False';
  }
  return raw;
}

export function ExamPage({
  initialSubjectId,
  progress,
  onUpdateProgress,
  onRecordVaultAnswer,
  onTriggerRemediation,
  onOpenSkillRemediation,
  onNavigate,
  onToast,
  onCelebrate,
}: ExamPageProps) {
  const subjects = getAllSubjects();
  const activeSubjects = useMemo(
    () => subjects.filter((s) => s.questionBank.length > 0),
    [subjects]
  );

  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [subjectChoice, setSubjectChoice] = useState<string>(
    initialSubjectId && activeSubjects.some((s) => s.id === initialSubjectId)
      ? initialSubjectId
      : 'all'
  );
  const [countChoice, setCountChoice] = useState<CountChoice>(10);
  const [timerChoice, setTimerChoice] = useState<TimerChoice>(15);

  // Live exam state
  const [deck, setDeck] = useState<ShuffledQuestion[]>([]);
  const [deckSubjectMap, setDeckSubjectMap] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [examStartedAt, setExamStartedAt] = useState<number>(0);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  // Committed report state (strictly single-commit guard)
  const [finalRecords, setFinalRecords] = useState<QuizAnswerRecord[]>([]);
  const [finalFlaggedIds, setFinalFlaggedIds] = useState<Set<string>>(new Set());
  const [barsAnimated, setBarsAnimated] = useState(false);
  const committedRef = useRef(false);
  const latestProgressRef = useRef(progress);
  useEffect(() => {
    latestProgressRef.current = progress;
  }, [progress]);

  const pool = useMemo(() => {
    const selected =
      subjectChoice === 'all'
        ? activeSubjects
        : activeSubjects.filter((s) => s.id === subjectChoice);
    return selected.flatMap((s) => s.questionBank.map((q) => ({ subjectId: s.id, question: q })));
  }, [activeSubjects, subjectChoice]);

  const effectiveCount =
    countChoice === 'all' ? pool.length : Math.min(countChoice, pool.length);

  const examLabel = useMemo(() => {
    if (subjectChoice === 'all') return 'Full Term 1 Mock Exam';
    const sub = activeSubjects.find((s) => s.id === subjectChoice);
    return sub ? `${sub.title} Exam` : 'Timed Exam';
  }, [subjectChoice, activeSubjects]);

  const submitExam = useCallback(
    (autoExpired = false) => {
      if (committedRef.current) return;
      committedRef.current = true;

      setConfirmSubmitOpen(false);
      setMobilePaletteOpen(false);

      const now = new Date();
      const taken = Math.max(0, Math.round((Date.now() - examStartedAt) / 1000));
      setElapsedSeconds(taken);

      const records: QuizAnswerRecord[] = [];
      let nextProg = latestProgressRef.current;

      for (const q of deck) {
        const ans = userAnswers[q.id] ?? '';
        const isCorrect = ans.trim() ? gradeQuestionAnswer(q, ans) : false;
        const resolvedSubId =
          deckSubjectMap[q.id] ?? getSkillById(q.skillId)?.subject.id ?? activeSubjects[0]?.id ?? '';

        records.push({
          questionId: q.id,
          skillId: q.skillId,
          userAnswer: ans,
          isCorrect,
        });

        const skillRes = recordSkillAnswer(nextProg, resolvedSubId, q.skillId, isCorrect, now);
        nextProg = skillRes.updatedProgress;

        onRecordVaultAnswer({
          questionId: q.id,
          subjectId: resolvedSubId,
          skillId: q.skillId,
          isCorrect,
          userAnswer: ans || '(unanswered)',
        });
      }

      nextProg = appendQuizSession(nextProg, {
        subjectId: subjectChoice === 'all' ? 'all' : subjectChoice,
        mode: 'subject',
        label: `${examLabel}${timerChoice > 0 ? ` · ${timerChoice}m` : ' · Untimed'}`,
        answers: records,
        now,
      });

      latestProgressRef.current = nextProg;
      onUpdateProgress(nextProg);

      setFinalRecords(records);
      setFinalFlaggedIds(new Set(Object.keys(flagged).filter((k) => flagged[k])));
      setBarsAnimated(false);
      setPhase('report');

      const correctCount = records.filter((r) => r.isCorrect).length;
      const pct = records.length > 0 ? Math.round((correctCount / records.length) * 100) : 0;
      if (autoExpired) {
        onToast("Time's up! Exam submitted automatically.", 'warning');
      } else if (pct >= 75) {
        onCelebrate();
        onToast(`Exam submitted — ${pct}% score!`, 'success');
      } else {
        onToast(`Exam submitted — ${pct}% score.`, 'info');
      }

      window.setTimeout(() => setBarsAnimated(true), 80);
    },
    [
      activeSubjects,
      deck,
      deckSubjectMap,
      examLabel,
      examStartedAt,
      flagged,
      onCelebrate,
      onRecordVaultAnswer,
      onToast,
      onUpdateProgress,
      subjectChoice,
      timerChoice,
      userAnswers,
    ]
  );

  // Live countdown timer
  useEffect(() => {
    if (phase !== 'live' || timerChoice <= 0) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timerChoice]);

  useEffect(() => {
    if (phase === 'live' && timerChoice > 0 && remainingSeconds === 0 && !committedRef.current) {
      submitExam(true);
    }
  }, [phase, timerChoice, remainingSeconds, submitExam]);

  const startExam = () => {
    if (pool.length === 0) return;
    const subMap: Record<string, string> = {};
    for (const item of pool) subMap[item.question.id] = item.subjectId;
    const shuffled = shuffleQuizQuestions(pool.map((p) => p.question)).slice(0, effectiveCount);

    committedRef.current = false;
    setDeck(shuffled);
    setDeckSubjectMap(subMap);
    setCurrentIdx(0);
    setUserAnswers({});
    setFlagged({});
    setConfirmSubmitOpen(false);
    setMobilePaletteOpen(false);
    setReviewFilter('all');
    setExamStartedAt(Date.now());
    setRemainingSeconds(timerChoice > 0 ? timerChoice * 60 : 0);
    setElapsedSeconds(0);
    setPhase('live');
  };

  // ---------------- SETUP SCREEN ----------------
  if (phase === 'setup') {
    return (
      <div className="space-y-6 pb-20 pt-4 max-w-4xl mx-auto">
        <header
          onMouseMove={handleCardSpotlight}
          className="surface-card spotlight-card rounded-2xl p-6 sm:p-8 space-y-4"
        >
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="active:scale-[0.97] inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>

          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-xl bg-[#3B82F6]/12 border border-[#3B82F6]/28 flex items-center justify-center shrink-0">
              <Timer className="w-5 h-5 text-[#60A5FA]" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight">
                Exam Mode Simulator
              </h1>
              <p className="text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
                Real exam conditions: no instant feedback, countdown timer, flag questions to revisit, and a full skill breakdown report at the end.
              </p>
            </div>
          </div>
        </header>

        <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
          {/* Subject selector */}
          <div className="space-y-2">
            <label htmlFor="exam-subject" className="block text-sm font-semibold text-[#F8FAFC]">
              1. Subject Scope
            </label>
            <select
              id="exam-subject"
              value={subjectChoice}
              onChange={(e) => setSubjectChoice(e.target.value)}
              className="w-full sm:max-w-md px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-[#0B0F19] text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
            >
              <option value="all">
                All Active Subjects ({activeSubjects.reduce((s, x) => s + x.questionBank.length, 0)} Qs)
              </option>
              {activeSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.questionBank.length} Qs)
                </option>
              ))}
            </select>
          </div>

          {/* Count selector */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#F8FAFC]">2. Question Count</p>
            <div className="flex flex-wrap gap-2">
              {([10, 20, 30, 'all'] as const).map((cnt) => (
                <button
                  key={String(cnt)}
                  type="button"
                  onClick={() => setCountChoice(cnt)}
                  className={`active:scale-[0.97] px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer tabular-nums ${
                    countChoice === cnt
                      ? 'btn-primary-tech'
                      : 'border-white/[0.08] bg-[#0B0F19] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.18]'
                  }`}
                >
                  {cnt === 'all' ? `All (${pool.length})` : `${cnt} Qs`}
                </button>
              ))}
            </div>
            {countChoice !== 'all' && countChoice > pool.length && pool.length > 0 && (
              <p className="text-xs text-[#F59E0B]">
                This selection currently has {pool.length} questions — exam will use all {pool.length}.
              </p>
            )}
          </div>

          {/* Timer selector */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#F8FAFC]">3. Timer Limit</p>
            <div className="flex flex-wrap gap-2">
              {([10, 15, 30, 45, 0] as const).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setTimerChoice(mins)}
                  className={`active:scale-[0.97] px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer tabular-nums ${
                    timerChoice === mins
                      ? 'btn-primary-tech'
                      : 'border-white/[0.08] bg-[#0B0F19] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.18]'
                  }`}
                >
                  {mins === 0 ? 'Untimed' : `${mins} min`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-white/[0.07]">
            <p className="text-xs text-[#94A3B8] tabular-nums">
              {effectiveCount} shuffled {effectiveCount === 1 ? 'question' : 'questions'} ·{' '}
              {timerChoice > 0 ? `${timerChoice}-minute countdown` : 'No time limit'}
            </p>
            <button
              type="button"
              disabled={effectiveCount === 0}
              onClick={startExam}
              className="btn-primary-tech btn-shimmer active:scale-[0.97] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Start Exam</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- RETRY MISSED QUESTIONS ----------------
  if (phase === 'retry') {
    const missedIds = new Set(finalRecords.filter((r) => !r.isCorrect).map((r) => r.questionId));
    const missedQuestions = deck.filter((q) => missedIds.has(q.id));
    return (
      <div className="space-y-5 pb-20 pt-4 max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPhase('report')}
            className="active:scale-[0.97] inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Exam Report</span>
          </button>
          <span className="text-xs font-medium text-[#F59E0B]">
            Retrying {missedQuestions.length} missed question{missedQuestions.length === 1 ? '' : 's'}
          </span>
        </div>
        <QuizRunner
          questions={missedQuestions}
          subjectId={deckSubjectMap[missedQuestions[0]?.id ?? ''] ?? ''}
          mode="weak"
          label={`Missed from ${examLabel}`}
          progress={progress}
          onUpdateProgress={onUpdateProgress}
          onRecordVaultAnswer={onRecordVaultAnswer}
          onTriggerRemediation={onTriggerRemediation}
          onToast={onToast}
          onCelebrate={onCelebrate}
          onExit={() => setPhase('report')}
        />
      </div>
    );
  }

  // ---------------- LIVE EXAM SCREEN ----------------
  if (phase === 'live') {
    const currentQ = deck[currentIdx];
    const answeredCount = deck.filter((q) => (userAnswers[q.id] ?? '').trim().length > 0).length;
    const unansweredCount = deck.length - answeredCount;
    const flaggedCount = deck.filter((q) => flagged[q.id]).length;
    const isLowTime = timerChoice > 0 && remainingSeconds <= 120;
    const currentVal = userAnswers[currentQ.id] ?? '';
    const isCurrentFlagged = Boolean(flagged[currentQ.id]);
    const displayOptions = currentQ.shuffledOptions ?? currentQ.options ?? [];

    const renderPaletteGrid = () => (
      <div className="space-y-4">
        <div className="grid grid-cols-5 gap-2">
          {deck.map((q, idx) => {
            const isAns = (userAnswers[q.id] ?? '').trim().length > 0;
            const isFlg = Boolean(flagged[q.id]);
            const isCur = idx === currentIdx;

            let cls = 'border-white/[0.1] bg-[#0B0F19] text-[#94A3B8] hover:border-[#3B82F6]/50';
            if (isFlg) {
              cls = 'border-[#F59E0B] bg-[#F59E0B]/18 text-[#FBBF24]';
            } else if (isAns) {
              cls = 'border-[#10B981]/50 bg-[#10B981]/18 text-[#34D399]';
            }
            if (isCur) {
              cls += ' ring-2 ring-[#3B82F6] ring-offset-1 ring-offset-[#131A29]';
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setCurrentIdx(idx);
                  setMobilePaletteOpen(false);
                }}
                aria-label={`Question ${idx + 1}${isFlg ? ' (flagged)' : isAns ? ' (answered)' : ' (unanswered)'}`}
                className={`h-9 rounded-lg border text-xs font-mono font-semibold tabular-nums transition-all cursor-pointer ${cls}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3 text-[11px] text-[#94A3B8] pt-2 border-t border-white/[0.06]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]/40 border border-[#10B981]/70" />
            Answered ({answeredCount})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]/40 border border-[#F59E0B]" />
            Flagged ({flaggedCount})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#0B0F19] border border-white/[0.2]" />
            Unanswered ({unansweredCount})
          </span>
        </div>
      </div>
    );

    return (
      <div className="space-y-5 pb-20 pt-4 max-w-6xl mx-auto">
        {/* Top Live Exam Strip */}
        <div className="surface-card rounded-2xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs sm:text-sm font-bold text-[#F8FAFC] truncate">
              {examLabel}
            </span>
            <span className="text-xs font-mono text-[#94A3B8] tabular-nums hidden sm:inline">
              {answeredCount}/{deck.length} answered
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {timerChoice > 0 && (
              <div
                aria-live="off"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-xs sm:text-sm font-bold tabular-nums ${
                  isLowTime
                    ? 'amber-review-pulse border-[#F59E0B] bg-[#F59E0B]/15 text-[#FBBF24]'
                    : 'border-white/[0.1] bg-[#0B0F19] text-[#F8FAFC]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{formatClock(remainingSeconds)}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobilePaletteOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.1] bg-[#0B0F19] text-xs font-medium text-[#CBD5E1] cursor-pointer"
            >
              <Grid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Map</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="active:scale-[0.97] px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#10B981] text-[#0B0F19] hover:bg-[#059669] transition-colors cursor-pointer"
            >
              Submit Exam
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Active Question Card */}
          <div className="lg:col-span-8 surface-card rounded-2xl p-5 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-mono font-semibold text-[#60A5FA] tabular-nums">
                Question {currentIdx + 1} of {deck.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setFlagged((prev) => ({
                    ...prev,
                    [currentQ.id]: !prev[currentQ.id],
                  }))
                }
                aria-pressed={isCurrentFlagged}
                className={`active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                  isCurrentFlagged
                    ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#FBBF24]'
                    : 'border-white/[0.08] bg-[#0B0F19] text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Flag className={`w-3.5 h-3.5 ${isCurrentFlagged ? 'fill-current' : ''}`} aria-hidden="true" />
                <span>{isCurrentFlagged ? 'Flagged' : 'Flag'}</span>
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-base sm:text-lg font-semibold text-[#F8FAFC] leading-relaxed">
                {currentQ.prompt}
              </p>
              {currentQ.codeSnippet && (
                <pre
                  dir="ltr"
                  className="ltr-isolate rounded-xl border border-white/[0.08] bg-[#0B0F19] p-4 overflow-x-auto text-[13px] font-mono text-[#F8FAFC]"
                >
                  <code>{currentQ.codeSnippet}</code>
                </pre>
              )}
            </div>

            {currentQ.type === 'mcq' && (
              <div className="grid grid-cols-1 gap-2.5" role="radiogroup" aria-label="Exam options">
                {displayOptions.map((opt, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  const selected = currentVal === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() =>
                        setUserAnswers((prev) => ({ ...prev, [currentQ.id]: opt.id }))
                      }
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-all flex items-center gap-3 cursor-pointer ${
                        selected
                          ? 'border-[#3B82F6] bg-[#3B82F6]/16 text-[#F8FAFC]'
                          : 'border-white/[0.08] bg-[#0B0F19]/90 text-[#F8FAFC] hover:border-[#3B82F6]/45'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md border text-[11px] font-mono font-bold flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[#3B82F6] border-[#3B82F6] text-[#F8FAFC]'
                            : 'bg-white/[0.05] border-white/[0.08] text-[#94A3B8]'
                        }`}
                      >
                        {letter}
                      </span>
                      <span dir="ltr" className="ltr-isolate font-mono break-words">
                        {opt.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {currentQ.type === 'tf' && (
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="True or false">
                {(['true', 'false'] as const).map((val) => {
                  const selected = currentVal === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() =>
                        setUserAnswers((prev) => ({ ...prev, [currentQ.id]: val }))
                      }
                      className={`px-4 py-3.5 rounded-xl border text-sm font-semibold capitalize transition-all cursor-pointer ${
                        selected
                          ? 'border-[#3B82F6] bg-[#3B82F6]/16 text-[#F8FAFC]'
                          : 'border-white/[0.08] bg-[#0B0F19]/90 text-[#F8FAFC] hover:border-[#3B82F6]/45'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            )}

            {currentQ.type === 'short' && (
              <div className="space-y-1.5">
                <label
                  htmlFor={`exam-short-${currentQ.id}`}
                  className="block text-xs text-[#94A3B8]"
                >
                  Enter your answer (no feedback is shown until you submit)
                </label>
                <input
                  id={`exam-short-${currentQ.id}`}
                  type="text"
                  dir="ltr"
                  value={currentVal}
                  onChange={(e) =>
                    setUserAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))
                  }
                  placeholder="Type your answer..."
                  className="ltr-isolate w-full px-4 py-3 rounded-xl border border-white/[0.1] bg-[#0B0F19] text-sm font-mono text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/[0.07]">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="active:scale-[0.97] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/[0.08] bg-[#0B0F19] text-xs font-semibold text-[#F8FAFC] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Previous</span>
              </button>

              {currentIdx + 1 < deck.length ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(deck.length - 1, i + 1))}
                  className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(true)}
                  className="active:scale-[0.97] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#10B981] text-[#0B0F19] hover:bg-[#059669] cursor-pointer"
                >
                  <span>Review &amp; Submit</span>
                </button>
              )}
            </div>
          </div>

          {/* Desktop Question Palette */}
          <aside className="hidden lg:block lg:col-span-4 surface-card rounded-2xl p-5 space-y-3 sticky top-20">
            <h2 className="text-sm font-bold text-[#F8FAFC]">Question Palette</h2>
            {renderPaletteGrid()}
          </aside>
        </div>

        {/* Mobile Question Palette Drawer */}
        {mobilePaletteOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end bg-[#0B0F19]/80 backdrop-blur-sm lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Question palette"
          >
            <div className="flex-1" onClick={() => setMobilePaletteOpen(false)} aria-hidden="true" />
            <div className="animate-sheet-enter w-full bg-[#131A29] border-t border-white/[0.1] rounded-t-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#F8FAFC]">Question Palette</h2>
                <button
                  type="button"
                  onClick={() => setMobilePaletteOpen(false)}
                  aria-label="Close question map"
                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              {renderPaletteGrid()}
            </div>
          </div>
        )}

        {/* Submit Confirmation Modal */}
        {confirmSubmitOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0F19]/80 backdrop-blur-sm animate-modal-backdrop-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-exam-title"
          >
            <div className="animate-modal-spring-in surface-card rounded-2xl p-6 max-w-sm w-full space-y-4">
              <h2 id="submit-exam-title" className="text-lg font-bold text-[#F8FAFC]">
                Submit Exam?
              </h2>
              <div className="space-y-2 text-sm text-[#94A3B8]">
                <p>
                  You answered{' '}
                  <strong className="text-[#F8FAFC] tabular-nums">
                    {answeredCount} / {deck.length}
                  </strong>{' '}
                  questions.
                </p>
                {unansweredCount > 0 && (
                  <p className="text-xs font-medium text-[#FBBF24] bg-[#F59E0B]/12 border border-[#F59E0B]/30 rounded-lg px-3 py-2">
                    {unansweredCount} unanswered {unansweredCount === 1 ? 'question' : 'questions'} will be graded as wrong and added to your Mistake Vault.
                  </p>
                )}
                {flaggedCount > 0 && (
                  <p className="text-xs text-[#CBD5E1]">
                    {flaggedCount} flagged {flaggedCount === 1 ? 'question' : 'questions'} marked for review.
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="px-4 py-2 rounded-xl border border-white/[0.1] bg-[#0B0F19] text-xs font-semibold text-[#F8FAFC] cursor-pointer"
                >
                  Keep Working
                </button>
                <button
                  type="button"
                  onClick={() => submitExam(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#10B981] text-[#0B0F19] hover:bg-[#059669] cursor-pointer"
                >
                  Submit Now
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------------- REPORT SCREEN ----------------
  const correctTotal = finalRecords.filter((r) => r.isCorrect).length;
  const scorePct =
    finalRecords.length > 0 ? Math.round((correctTotal / finalRecords.length) * 100) : 0;
  const missedCount = finalRecords.length - correctTotal;
  const breakdown = summarizeSessionBySkill(finalRecords, latestProgressRef.current);
  const weakRows = breakdown.filter((b) => b.triggered);

  const reviewItems = deck
    .map((q, idx) => ({
      question: q,
      index: idx,
      record: finalRecords[idx],
      isFlagged: finalFlaggedIds.has(q.id),
    }))
    .filter((item) => {
      if (reviewFilter === 'wrong') return item.record && !item.record.isCorrect;
      if (reviewFilter === 'flagged') return item.isFlagged;
      return true;
    });

  return (
    <div className="space-y-6 pb-20 pt-4 max-w-4xl mx-auto">
      <header className="surface-card rounded-2xl p-6 sm:p-8 space-y-5 animate-quiz-explanation">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
              Exam Report · {examLabel}
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] tabular-nums">
              {correctTotal} / {finalRecords.length}{' '}
              <span
                className={
                  scorePct >= 75
                    ? 'text-[#10B981]'
                    : scorePct >= 50
                    ? 'text-[#F59E0B]'
                    : 'text-[#EF4444]'
                }
              >
                ({scorePct}%)
              </span>
            </h1>
            <p className="text-xs text-[#94A3B8] tabular-nums">
              Time taken: {formatClock(elapsedSeconds)}
              {timerChoice > 0 ? ` / ${timerChoice}:00 limit` : ' (untimed)'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {missedCount > 0 && (
              <button
                type="button"
                onClick={() => setPhase('retry')}
                className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry Missed ({missedCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="active:scale-[0.97] px-4 py-2 rounded-xl border border-white/[0.1] bg-[#0B0F19] text-xs font-semibold text-[#F8FAFC] hover:border-[#3B82F6]/50 cursor-pointer"
            >
              New Exam
            </button>
          </div>
        </div>

        {/* Weak Skills Alert */}
        {weakRows.length > 0 && (
          <div className="rounded-xl border border-[#F59E0B]/35 border-l-4 border-l-[#F59E0B] bg-[#F59E0B]/10 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#FBBF24]">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Weak Skills Flagged</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {weakRows.map((w) => {
                const info = getSkillById(w.skillId);
                return (
                  <button
                    key={w.skillId}
                    type="button"
                    onClick={() =>
                      onOpenSkillRemediation(info?.subject.id ?? '', w.skillId)
                    }
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#0B0F19] border border-[#F59E0B]/35 text-[#F8FAFC] hover:border-[#F59E0B] cursor-pointer"
                  >
                    {info?.skill.name ?? w.skillId} ({w.accuracy}%)
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Animated Skill Breakdown Bars */}
        <div className="space-y-3 pt-2">
          <h2 className="text-sm font-bold text-[#F8FAFC]">Skill Breakdown</h2>
          <div className="space-y-3">
            {breakdown.map((row) => {
              const info = getSkillById(row.skillId);
              const color =
                row.accuracy >= 80
                  ? 'bg-[#10B981]'
                  : row.accuracy >= 50
                  ? 'bg-[#F59E0B]'
                  : 'bg-[#EF4444]';
              return (
                <div key={row.skillId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F8FAFC]">
                      {info?.skill.name ?? row.skillId}
                    </span>
                    <span className="font-mono text-[#94A3B8] tabular-nums">
                      {row.correct}/{row.total} ({row.accuracy}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0B0F19] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${color}`}
                      style={{ width: barsAnimated ? `${row.accuracy}%` : '0%' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </header>

      {/* Filterable Question Review */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#F8FAFC]">Question Review</h2>
          <div className="inline-flex p-1 rounded-full bg-[#0B0F19] border border-white/[0.08]">
            {(
              [
                { id: 'all', label: `All (${deck.length})` },
                { id: 'wrong', label: `Wrong (${missedCount})` },
                { id: 'flagged', label: `Flagged (${finalFlaggedIds.size})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setReviewFilter(f.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  reviewFilter === f.id
                    ? 'bg-[#3B82F6] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {reviewItems.length === 0 ? (
            <div className="surface-card rounded-2xl p-6 text-center text-sm text-[#94A3B8]">
              No questions match this filter.
            </div>
          ) : (
            reviewItems.map(({ question, index, record, isFlagged }) => {
              const info = getSkillById(question.skillId);
              return (
                <article
                  key={question.id}
                  className={`surface-card rounded-2xl p-5 space-y-3 border-l-4 ${
                    record?.isCorrect ? 'border-l-[#10B981]' : 'border-l-[#EF4444]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      {record?.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#EF4444]" aria-hidden="true" />
                      )}
                      <span className="font-mono font-semibold text-[#F8FAFC]">
                        Q{index + 1}
                      </span>
                      <span className="text-[#94A3B8]">{info?.skill.name ?? question.skillId}</span>
                      {isFlagged && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#FBBF24] text-[10px] font-semibold">
                          <Flag className="w-3 h-3 fill-current" aria-hidden="true" />
                          Flagged
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm font-semibold text-[#F8FAFC] leading-relaxed">
                    {question.prompt}
                  </p>

                  {question.codeSnippet && (
                    <pre
                      dir="ltr"
                      className="ltr-isolate rounded-xl border border-white/[0.08] bg-[#0B0F19] p-3 text-xs font-mono text-[#E2E8F0] overflow-x-auto"
                    >
                      <code>{question.codeSnippet}</code>
                    </pre>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div
                      className={`rounded-lg border p-2.5 ${
                        record?.isCorrect
                          ? 'border-[#10B981]/30 bg-[#10B981]/8 text-[#86EFAC]'
                          : 'border-[#EF4444]/30 bg-[#EF4444]/8 text-[#FCA5A5]'
                      }`}
                    >
                      <span className="block text-[10px] uppercase tracking-wider opacity-75">
                        Your Answer
                      </span>
                      <span dir="ltr" className="ltr-isolate font-mono break-words">
                        {readableAnswer(question, record?.userAnswer ?? '')}
                      </span>
                    </div>
                    <div className="rounded-lg border border-[#10B981]/30 bg-[#10B981]/8 p-2.5 text-[#86EFAC]">
                      <span className="block text-[10px] uppercase tracking-wider opacity-75">
                        Correct Answer
                      </span>
                      <span dir="ltr" className="ltr-isolate font-mono break-words">
                        {readableAnswer(question, question.correctAnswer)}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                    {question.explanation}
                  </p>

                  <div className="pt-2 border-t border-white/[0.06] flex justify-end">
                    <ReportIssueButton
                      compact
                      context={{
                        subject: info?.subject.title ?? examLabel,
                        itemType: 'Exam Question',
                        itemId: question.id,
                        title: question.prompt.slice(0, 70),
                      }}
                      onToast={onToast}
                    />
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
