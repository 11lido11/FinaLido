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
  ALL_SECTIONS,
  appendQuizSession,
  filterQuestionsByDifficulty,
  getSectionOptions,
  gradeQuestionAnswer,
  hasDifficultyMetadata,
  orderQuizQuestions,
  recordSkillAnswer,
  summarizeSessionBySkill,
  type DifficultyFilter,
  type QuestionOrder,
  type ShuffledQuestion,
} from '../engine/assessmentEngine';
import type { Question } from '../types/curriculum';
import type { QuizAnswerRecord, StudentProgress } from '../types/progress';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { hasMathDelimiters, MathText } from '../components/MathText';
import { QuizRunner } from '../components/QuizRunner';
import { buildRetrySessionKey } from '../engine/quizSession';
import { SectionPicker } from '../components/SectionPicker';
import { ReportQuestionButton } from '../components/ReportQuestionButton';
import { handleCardSpotlight } from '../utils/spotlight';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import { useLanguage } from '../i18n/LanguageContext';
import { useMascot } from '../context/MascotContext';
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
  onTriggerRemediation: (
    subjectId: string,
    skillId: string,
    consecutiveWrong: number,
    questionId?: string
  ) => void;
  onOpenSkillRemediation: (subjectId: string, skillId: string) => void;
  onNavigate: (route: RouteView) => void;
  onToast: (message: string, variant?: 'success' | 'info' | 'warning') => void;
  onCelebrate: () => void;
}

type ExamPhase = 'setup' | 'live' | 'report' | 'retry';
type CountChoice = 10 | 20 | 30 | 'all';
type TimerChoice = 10 | 15 | 30 | 45 | 0;
type ReviewFilter = 'all' | 'wrong' | 'flagged';

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Isolated countdown badge so ticking every second never re-renders the live question card or KaTeX math.
 */
function ExamCountdownBadge({
  startedAt,
  durationSeconds,
  label,
  onExpire,
}: {
  startedAt: number;
  durationSeconds: number;
  label: string;
  onExpire: () => void;
}) {
  const [remaining, setRemaining] = useState<number>(() =>
    Math.max(0, durationSeconds - Math.floor((Date.now() - startedAt) / 1000))
  );
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    expiredRef.current = false;
    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const next = Math.max(0, durationSeconds - elapsed);
      setRemaining(next);
      if (next === 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpireRef.current();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [startedAt, durationSeconds]);

  const isLowTime = remaining <= 120;
  return (
    <div
      aria-live="off"
      title={label}
      className={`ltr-isolate inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-xs sm:text-sm font-bold tabular-nums ${
        isLowTime
          ? 'amber-review-pulse border-[#F59E0B] bg-[#F59E0B]/15 text-[#FBBF24]'
          : 'border-white/[0.1] bg-[#070B14] text-[#22D3EE]'
      }`}
    >
      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{formatClock(remaining)}</span>
    </div>
  );
}

function readableAnswer(q: Question, raw: string, noAnswerLabel: string): string {
  if (!raw || !raw.trim()) return noAnswerLabel;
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
  const { lang, isRTL, t } = useLanguage();
  const { acquireSession, resetMascot } = useMascot();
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
  const [questionOrder, setQuestionOrder] = useState<QuestionOrder>('random');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [sectionChoice, setSectionChoice] = useState<string>(ALL_SECTIONS);

  // Live exam state
  const [deck, setDeck] = useState<ShuffledQuestion[]>([]);
  const [deckSubjectMap, setDeckSubjectMap] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [examStartedAt, setExamStartedAt] = useState<number>(0);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const submitModal = useAnimatedMount(confirmSubmitOpen, 180);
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

  // Keep mascot peacefully sleeping during live exam and reset cleanly on entry/exit
  useEffect(() => {
    if (phase !== 'live') {
      resetMascot();
      return;
    }
    resetMascot();
    const release = acquireSession();
    return () => {
      release();
      resetMascot();
    };
  }, [phase, acquireSession, resetMascot]);

  const rawPool = useMemo(() => {
    const selected =
      subjectChoice === 'all'
        ? activeSubjects
        : activeSubjects.filter((s) => s.id === subjectChoice);
    return selected.flatMap((s) => s.questionBank.map((q) => ({ subjectId: s.id, question: q })));
  }, [activeSubjects, subjectChoice]);

  const poolHasDifficulty = useMemo(
    () => hasDifficultyMetadata(rawPool.map((p) => p.question)),
    [rawPool]
  );

  const effectiveDifficultyFilter: DifficultyFilter =
    poolHasDifficulty ? difficultyFilter : 'all';

  // Section chips: sections found in the selected subject(s), counted under the active difficulty.
  const rawQuestions = useMemo(() => rawPool.map((p) => p.question), [rawPool]);
  const afterDifficultyQuestions = useMemo(
    () => filterQuestionsByDifficulty(rawQuestions, effectiveDifficultyFilter),
    [rawQuestions, effectiveDifficultyFilter]
  );
  const sectionOptions = useMemo(
    () => getSectionOptions(rawQuestions, afterDifficultyQuestions),
    [rawQuestions, afterDifficultyQuestions]
  );
  const effectiveSectionChoice =
    sectionChoice === ALL_SECTIONS || sectionOptions.some((o) => o.id === sectionChoice)
      ? sectionChoice
      : ALL_SECTIONS;

  const sectionPool = useMemo(
    () =>
      effectiveSectionChoice === ALL_SECTIONS
        ? rawPool
        : rawPool.filter((p) => p.question.section === effectiveSectionChoice),
    [rawPool, effectiveSectionChoice]
  );

  const levelCounts = useMemo(() => {
    const counts = { easy: 0, medium: 0, hard: 0 };
    for (const item of sectionPool) {
      if (item.question.difficulty === 'easy') counts.easy += 1;
      else if (item.question.difficulty === 'medium') counts.medium += 1;
      else if (item.question.difficulty === 'hard') counts.hard += 1;
    }
    return counts;
  }, [sectionPool]);

  const pool = useMemo(() => {
    if (effectiveDifficultyFilter === 'all') return sectionPool;
    const allowedIds = new Set(
      filterQuestionsByDifficulty(
        sectionPool.map((p) => p.question),
        effectiveDifficultyFilter
      ).map((q) => q.id)
    );
    return sectionPool.filter((p) => allowedIds.has(p.question.id));
  }, [sectionPool, effectiveDifficultyFilter]);

  const effectiveCount =
    countChoice === 'all' ? pool.length : Math.min(countChoice, pool.length);

  const examLabel = useMemo(() => {
    const base = (() => {
      if (subjectChoice === 'all') {
        return lang === 'ar' ? 'محاكاة شاملة للترم الأول' : 'Full Term 1 Mock Exam';
      }
      const sub = activeSubjects.find((s) => s.id === subjectChoice);
      return sub ? sub.title : t.exam.title;
    })();
    if (effectiveSectionChoice === ALL_SECTIONS) return base;
    return `${base} · ${t.section.names[effectiveSectionChoice] ?? effectiveSectionChoice}`;
  }, [subjectChoice, activeSubjects, effectiveSectionChoice, lang, t]);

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
          userAnswer: ans || `(${t.exam.noAnswer})`,
        });
      }

      nextProg = appendQuizSession(nextProg, {
        subjectId: subjectChoice === 'all' ? 'all' : subjectChoice,
        mode: 'subject',
        label: `${examLabel}${
          timerChoice > 0 ? ` · ${timerChoice}m` : lang === 'ar' ? ' · بدون تايمر' : ' · Untimed'
        }`,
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
        onToast(t.exam.timeUpToast, 'warning');
      } else if (pct >= 75) {
        onCelebrate();
        onToast(lang === 'ar' ? `عاش! نتيجتك ${pct}%` : `Nice! You scored ${pct}%`, 'success');
      } else {
        onToast(
          lang === 'ar' ? `اتسلّم الامتحان — نتيجتك ${pct}%` : `Exam submitted — ${pct}%`,
          'info'
        );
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
      lang,
      onCelebrate,
      onRecordVaultAnswer,
      onToast,
      onUpdateProgress,
      subjectChoice,
      t,
      timerChoice,
      userAnswers,
    ]
  );

  const handleTimerExpire = useCallback(() => {
    if (!committedRef.current) {
      submitExam(true);
    }
  }, [submitExam]);

  const startExam = () => {
    if (pool.length === 0) return;
    const subMap: Record<string, string> = {};
    for (const item of pool) subMap[item.question.id] = item.subjectId;
    const shuffled = orderQuizQuestions(
      pool.map((p) => p.question),
      questionOrder
    ).slice(0, effectiveCount);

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
    setElapsedSeconds(0);
    resetMascot();
    setPhase('live');
  };

  // ---------------- SETUP SCREEN ----------------
  if (phase === 'setup') {
    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 pb-20 pt-4 max-w-4xl mx-auto">
        <header
          onMouseMove={handleCardSpotlight}
          className="surface-card spotlight-card rounded-2xl p-6 sm:p-8 space-y-4"
        >
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="active:scale-[0.97] inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t.common.backToHome}</span>
          </button>

          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-xl bg-[#06B6D4]/12 border border-[#06B6D4]/28 flex items-center justify-center shrink-0">
              <Timer className="w-5 h-5 text-[#22D3EE]" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight">
                {t.exam.title}
              </h1>
              <p className="text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
                {t.exam.subtitle}
              </p>
            </div>
          </div>
        </header>

        <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
          {/* Subject selector */}
          <div className="space-y-2">
            <label htmlFor="exam-subject" className="block text-sm font-semibold text-[#F8FAFC]">
              1. {t.exam.selectSubject}
            </label>
            <select
              id="exam-subject"
              dir={isRTL ? 'rtl' : 'ltr'}
              value={subjectChoice}
              onChange={(e) => {
                setSubjectChoice(e.target.value);
                setDifficultyFilter('all');
                setSectionChoice(ALL_SECTIONS);
              }}
              className={`w-full sm:max-w-md px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-[#070B14] text-sm text-[#F8FAFC] focus:border-[#06B6D4] focus:outline-none ${
                isRTL ? 'text-right' : 'text-left'
              }`}
            >
              <option value="all">
                {t.exam.allSubjects} (
                {isRTL
                  ? t.common.questionsCount(
                      activeSubjects.reduce((s, x) => s + x.questionBank.length, 0)
                    )
                  : `${activeSubjects.reduce((s, x) => s + x.questionBank.length, 0)} Qs`}
                )
              </option>
              {activeSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {isRTL
                    ? `\u2066${s.title}\u2069 (${t.common.questionsCount(s.questionBank.length)})`
                    : `${s.title} (${s.questionBank.length} Qs)`}
                </option>
              ))}
            </select>
          </div>

          {/* Section selector (only when the selected subject's questions carry sections) */}
          <SectionPicker
            options={sectionOptions}
            totalCount={afterDifficultyQuestions.length}
            value={effectiveSectionChoice}
            onChange={setSectionChoice}
          />
          {effectiveSectionChoice !== ALL_SECTIONS && pool.length === 0 && (
            <p role="status" className="text-xs text-[#F59E0B]">
              {t.section.noneInSelection}
            </p>
          )}

          {/* Count selector */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#F8FAFC]">2. {t.exam.selectCount}</p>
            <div className="flex flex-wrap gap-2">
              {([10, 20, 30, 'all'] as const).map((cnt) => (
                <button
                  key={String(cnt)}
                  type="button"
                  onClick={() => setCountChoice(cnt)}
                  className={`active:scale-[0.97] px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer tabular-nums ${
                    countChoice === cnt
                      ? 'btn-primary-tech'
                      : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.18]'
                  }`}
                >
                  {cnt === 'all' ? (
                    <>
                      {t.common.all} (<span className="font-mono ltr-isolate">{pool.length}</span>)
                    </>
                  ) : (
                    t.common.questionsCount(cnt)
                  )}
                </button>
              ))}
            </div>
            {countChoice !== 'all' && countChoice > pool.length && pool.length > 0 && (
              <p className="text-xs text-[#F59E0B]">
                {lang === 'ar'
                  ? `الاختيار ده فيه حالياً ${pool.length} سؤال — الامتحان هيشملهم كلهم.`
                  : `This selection has ${pool.length} questions — the exam will include all of them.`}
              </p>
            )}
          </div>

          {/* Timer selector */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#F8FAFC]">3. {t.exam.selectDuration}</p>
            <div className="flex flex-wrap gap-2">
              {([10, 15, 30, 45, 0] as const).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setTimerChoice(mins)}
                  className={`active:scale-[0.97] px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer tabular-nums ${
                    timerChoice === mins
                      ? 'btn-primary-tech'
                      : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.18]'
                  }`}
                >
                  {mins === 0 ? (
                    lang === 'ar' ? 'بدون تايمر' : 'Untimed'
                  ) : (
                    <>
                      <span className="font-mono ltr-isolate">{mins}</span>{' '}
                      {lang === 'ar' ? 'دقيقة' : 'min'}
                    </>
                  )}
                </button>
              ))}
            </div>
          </div>

          {poolHasDifficulty && (
            <div className="space-y-4 pt-2 border-t border-white/[0.06]">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-[#F8FAFC]">4. {t.quiz.orderLabel}</p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'random', label: t.quiz.orderRandom },
                      { id: 'leveled', label: t.quiz.orderLeveled },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={questionOrder === opt.id}
                      onClick={() => setQuestionOrder(opt.id)}
                      className={`active:scale-[0.97] px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        questionOrder === opt.id
                          ? 'btn-primary-tech'
                          : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.18]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#94A3B8]">
                  {t.quiz.levelFilterLabel}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      {
                        id: 'all' as const,
                        label: t.quiz.difficultyAll,
                        count: sectionPool.length,
                        activeClass: 'border-[#06B6D4]/50 bg-[#06B6D4]/15 text-[#67E8F9]',
                      },
                      {
                        id: 'easy' as const,
                        label: `🌱 ${t.quiz.difficultyEasy}`,
                        count: levelCounts.easy,
                        activeClass: 'bg-emerald-500/20 border-emerald-500/45 text-emerald-200',
                      },
                      {
                        id: 'medium' as const,
                        label: `⚡ ${t.quiz.difficultyMedium}`,
                        count: levelCounts.medium,
                        activeClass: 'bg-amber-500/20 border-amber-500/45 text-amber-200',
                      },
                      {
                        id: 'hard' as const,
                        label: `🔥 ${t.quiz.difficultyHard}`,
                        count: levelCounts.hard,
                        activeClass: 'bg-rose-500/20 border-rose-500/45 text-rose-200',
                      },
                    ]
                  ).map((chip) => {
                    const active = effectiveDifficultyFilter === chip.id;
                    const empty = chip.id !== 'all' && chip.count === 0;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        disabled={empty}
                        aria-pressed={active}
                        onClick={() => setDifficultyFilter(chip.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors tabular-nums ${
                          active
                            ? chip.activeClass
                            : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.2]'
                        } ${empty ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer active:scale-[0.97]'}`}
                      >
                        <span>{chip.label}</span>
                        <span className="font-mono opacity-80">{chip.count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-white/[0.08]">
            <p className="text-xs text-[#94A3B8] tabular-nums">
              {t.common.questionsCount(effectiveCount)} ·{' '}
              {timerChoice > 0 ? (
                <>
                  <span className="font-mono ltr-isolate">{timerChoice}</span>{' '}
                  {lang === 'ar' ? 'دقيقة' : 'min'}
                </>
              ) : lang === 'ar' ? (
                'بدون وقت محدد'
              ) : (
                'Untimed'
              )}
            </p>
            <button
              type="button"
              disabled={effectiveCount === 0}
              onClick={startExam}
              className="btn-primary-tech btn-shimmer active:scale-[0.97] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>{t.exam.startExam}</span>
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
      <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-5 pb-20 pt-4 max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPhase('report')}
            className="active:scale-[0.97] inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t.common.back}</span>
          </button>
          <span className="text-xs font-medium text-[#F59E0B]">
            {lang === 'ar'
              ? `إعادة ${missedQuestions.length} سؤال غلط`
              : `Retrying ${missedQuestions.length} missed questions`}
          </span>
        </div>
        <QuizRunner
          questions={missedQuestions}
          subjectId={deckSubjectMap[missedQuestions[0]?.id ?? ''] ?? ''}
          mode="weak"
          label={`${t.exam.filterWrongOnly} · ${examLabel}`}
          sessionKey={buildRetrySessionKey(
            'exam-retry',
            missedQuestions.map((q) => q.id)
          )}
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
    const currentVal = userAnswers[currentQ.id] ?? '';
    const isCurrentFlagged = Boolean(flagged[currentQ.id]);
    const displayOptions = currentQ.shuffledOptions ?? currentQ.options ?? [];

    const renderPaletteGrid = () => (
      <div className="space-y-4">
        <div dir="ltr" className="grid grid-cols-5 gap-2">
          {deck.map((q, idx) => {
            const isAns = (userAnswers[q.id] ?? '').trim().length > 0;
            const isFlg = Boolean(flagged[q.id]);
            const isCur = idx === currentIdx;

            let cls = 'border-white/[0.1] bg-[#070B14] text-[#94A3B8] hover:border-[#06B6D4]/50';
            if (isFlg) {
              cls = 'border-[#F59E0B] bg-[#F59E0B]/18 text-[#FBBF24]';
            } else if (isAns) {
              cls = 'border-[#10B981]/50 bg-[#10B981]/18 text-[#34D399]';
            }
            if (isCur) {
              cls += ' ring-2 ring-[#06B6D4] ring-offset-1 ring-offset-[#0F1624]';
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setCurrentIdx(idx);
                  setMobilePaletteOpen(false);
                }}
                aria-label={lang === 'ar' ? `سؤال ${idx + 1}` : `Question ${idx + 1}`}
                className={`h-9 rounded-lg border text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer ${cls}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3 text-[11px] text-[#94A3B8] pt-2 border-t border-white/[0.06]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]/40 border border-[#10B981]/70" />
            {lang === 'ar' ? 'مجاوب' : 'Answered'} ({answeredCount})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]/40 border border-[#F59E0B]" />
            {t.exam.flaggedCount(flaggedCount)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#070B14] border border-white/[0.2]" />
            {t.exam.unansweredLabel} ({unansweredCount})
          </span>
        </div>
      </div>
    );

    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-5 pb-20 pt-4 max-w-6xl mx-auto">
        {/* Top Live Exam Strip */}
        <div className="surface-card rounded-2xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span dir="ltr" className="ltr-isolate text-xs sm:text-sm font-bold text-[#F8FAFC] truncate">
              {examLabel}
            </span>
            <span className="text-xs text-[#94A3B8] tabular-nums hidden sm:inline">
              {t.exam.answeredProgress(answeredCount, deck.length)}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {timerChoice > 0 && (
              <ExamCountdownBadge
                startedAt={examStartedAt}
                durationSeconds={timerChoice * 60}
                label={t.exam.timeRemaining}
                onExpire={handleTimerExpire}
              />
            )}

            <button
              type="button"
              onClick={() => setMobilePaletteOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.1] bg-[#070B14] text-xs font-medium text-[#CBD5E1] cursor-pointer"
            >
              <Grid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.exam.questionGridTitle}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="active:scale-[0.97] px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#10B981] text-[#070B14] hover:bg-[#059669] transition-colors cursor-pointer"
            >
              {t.exam.submitExam}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Active Question Card */}
          <div className="lg:col-span-8 surface-card rounded-2xl p-5 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#22D3EE] tabular-nums">
                  {t.quiz.questionOf(currentIdx + 1, deck.length)}
                </span>
                <DifficultyBadge difficulty={currentQ.difficulty} />
              </div>
              <button
                type="button"
                onClick={() =>
                  setFlagged((prev) => ({
                    ...prev,
                    [currentQ.id]: !prev[currentQ.id],
                  }))
                }
                aria-pressed={isCurrentFlagged}
                className={`active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  isCurrentFlagged
                    ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#FBBF24]'
                    : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Flag className={`w-3.5 h-3.5 ${isCurrentFlagged ? 'fill-current' : ''}`} aria-hidden="true" />
                <span>{isCurrentFlagged ? t.exam.unflagQuestion : t.exam.flagQuestion}</span>
              </button>
            </div>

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

            {currentQ.type === 'mcq' && (
              <div
                dir="ltr"
                className="ltr-isolate grid grid-cols-1 gap-2.5"
                role="radiogroup"
                aria-label={lang === 'ar' ? 'اختيارات السؤال' : 'Question options'}
              >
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
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors flex items-center gap-3 cursor-pointer ${
                        selected
                          ? 'border-[#06B6D4] bg-[#06B6D4]/16 text-[#F8FAFC]'
                          : 'border-white/[0.08] bg-[#070B14]/90 text-[#F8FAFC] hover:border-[#06B6D4]/45'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md border text-[11px] font-mono font-bold flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[#06B6D4] border-[#06B6D4] text-[#070B14]'
                            : 'bg-white/[0.05] border-white/[0.08] text-[#94A3B8]'
                        }`}
                      >
                        {letter}
                      </span>
                      <span
                        className={
                          hasMathDelimiters(opt.text)
                            ? 'min-w-0 overflow-x-auto leading-relaxed'
                            : 'font-mono break-words'
                        }
                      >
                        <MathText text={opt.text} />
                      </span>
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
                      className={`px-4 py-3.5 rounded-xl border text-sm font-semibold capitalize transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#06B6D4] bg-[#06B6D4]/16 text-[#F8FAFC]'
                          : 'border-white/[0.08] bg-[#070B14]/90 text-[#F8FAFC] hover:border-[#06B6D4]/45'
                      }`}
                    >
                      {val === 'true' ? 'True' : 'False'}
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
                  {lang === 'ar'
                    ? 'اكتب إجابتك (التصحيح بيظهر بعد التسليم)'
                    : 'Type your answer (graded after submission)'}
                </label>
                <input
                  id={`exam-short-${currentQ.id}`}
                  type="text"
                  dir="ltr"
                  value={currentVal}
                  onChange={(e) =>
                    setUserAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))
                  }
                  placeholder={t.quiz.typeAnswerPlaceholder}
                  className="ltr-isolate w-full px-4 py-3 rounded-xl border border-white/[0.1] bg-[#070B14] text-sm font-mono text-[#F8FAFC] focus:border-[#06B6D4] focus:outline-none text-left"
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/[0.08]">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="active:scale-[0.97] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/[0.08] bg-[#070B14] text-xs font-semibold text-[#F8FAFC] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                <span>{t.exam.prev}</span>
              </button>

              {currentIdx + 1 < deck.length ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(deck.length - 1, i + 1))}
                  className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  <span>{t.exam.next}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(true)}
                  className="active:scale-[0.97] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#10B981] text-[#070B14] hover:bg-[#059669] cursor-pointer"
                >
                  <span>{t.exam.submitExam}</span>
                </button>
              )}
            </div>

            {/* Subtle report row safely away from answer choices and Prev/Next controls */}
            <div className="pt-2 border-t border-white/[0.05] flex items-center justify-end">
              <ReportQuestionButton
                compact
                context={(() => {
                  const qInfo = getSkillById(currentQ.skillId);
                  return {
                    subjectTitle: qInfo?.subject.title ?? examLabel,
                    subjectId:
                      qInfo?.subject.id ?? (subjectChoice !== 'all' ? subjectChoice : 'exam'),
                    questionId: currentQ.id,
                    location: currentQ.lessonId ? `Exam · ${currentQ.lessonId}` : 'Exam',
                    stem: currentQ.prompt,
                  };
                })()}
                onToast={onToast}
              />
            </div>
          </div>

          {/* Desktop Question Palette */}
          <aside className="hidden lg:block lg:col-span-4 surface-card rounded-2xl p-5 space-y-3 sticky top-20">
            <h2 className="text-sm font-bold text-[#F8FAFC]">{t.exam.questionGridTitle}</h2>
            {renderPaletteGrid()}
          </aside>
        </div>

        {/* Mobile Question Palette Drawer */}
        {mobilePaletteOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end bg-[#070B14]/90 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={t.exam.questionGridTitle}
          >
            <div className="flex-1" onClick={() => setMobilePaletteOpen(false)} aria-hidden="true" />
            <div className="animate-sheet-enter w-full bg-[#0F1624] border-t border-white/[0.1] rounded-t-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#F8FAFC]">{t.exam.questionGridTitle}</h2>
                <button
                  type="button"
                  onClick={() => setMobilePaletteOpen(false)}
                  aria-label={t.common.close}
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
        {submitModal.rendered && (
          <div
            className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B14]/90 ${
              submitModal.closing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-exam-title"
          >
            <div
              className={`surface-card rounded-2xl p-6 max-w-sm w-full space-y-4 ${
                submitModal.closing ? 'animate-modal-spring-out' : 'animate-modal-spring-in'
              }`}
            >
              <h2 id="submit-exam-title" className="text-lg font-bold text-[#F8FAFC]">
                {t.exam.confirmSubmitTitle}
              </h2>
              <div className="space-y-2 text-sm text-[#94A3B8]">
                <p>{t.exam.answeredProgress(answeredCount, deck.length)}</p>
                {unansweredCount > 0 && (
                  <p className="text-xs font-medium text-[#FBBF24] bg-[#F59E0B]/12 border border-[#F59E0B]/30 rounded-lg px-3 py-2">
                    {t.exam.confirmSubmitDesc(unansweredCount)}
                  </p>
                )}
                {flaggedCount > 0 && (
                  <p className="text-xs text-[#CBD5E1]">{t.exam.flaggedCount(flaggedCount)}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="px-4 py-2 rounded-xl border border-white/[0.1] bg-[#070B14] text-xs font-semibold text-[#F8FAFC] cursor-pointer"
                >
                  {t.exam.continueExam}
                </button>
                <button
                  type="button"
                  onClick={() => submitExam(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#10B981] text-[#070B14] hover:bg-[#059669] cursor-pointer"
                >
                  {t.exam.confirmSubmitYes}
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
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 pb-20 pt-4 max-w-4xl mx-auto">
      <header className="surface-card rounded-2xl p-6 sm:p-8 space-y-5 animate-quiz-explanation">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#22D3EE]">
              {t.exam.resultsTitle} · <span dir="ltr" className="ltr-isolate">{examLabel}</span>
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] tabular-nums">
              <span className="ltr-isolate font-mono">
                {correctTotal} / {finalRecords.length}
              </span>{' '}
              <span
                className={`ltr-isolate font-mono ${
                  scorePct >= 75
                    ? 'text-[#10B981]'
                    : scorePct >= 50
                    ? 'text-[#F59E0B]'
                    : 'text-[#EF4444]'
                }`}
              >
                ({scorePct}%)
              </span>
            </h1>
            <p className="text-xs text-[#94A3B8] tabular-nums">
              {t.exam.timeUsed}:{' '}
              <span className="font-mono ltr-isolate">{formatClock(elapsedSeconds)}</span>
              {timerChoice > 0 ? (
                <>
                  {' '}
                  / <span className="font-mono ltr-isolate">{timerChoice}:00</span>
                </>
              ) : lang === 'ar' ? (
                ' (بدون تايمر)'
              ) : (
                ' (Untimed)'
              )}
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
                <span>
                  {t.exam.filterWrongOnly} (<span className="font-mono ltr-isolate">{missedCount}</span>)
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="active:scale-[0.97] px-4 py-2 rounded-xl border border-white/[0.1] bg-[#070B14] text-xs font-semibold text-[#F8FAFC] hover:border-[#06B6D4]/50 cursor-pointer"
            >
              {t.exam.newExamSetup}
            </button>
          </div>
        </div>

        {/* Weak Skills Alert */}
        {weakRows.length > 0 && (
          <div
            className={`rounded-xl border border-[#F59E0B]/35 ${
              isRTL ? 'border-r-4 border-r-[#F59E0B]' : 'border-l-4 border-l-[#F59E0B]'
            } bg-[#F59E0B]/10 p-4 space-y-2`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#FBBF24]">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.stats.reviewBannerTitle}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {weakRows.map((w) => {
                const info = getSkillById(w.skillId);
                return (
                  <button
                    key={w.skillId}
                    type="button"
                    dir="ltr"
                    onClick={() =>
                      onOpenSkillRemediation(info?.subject.id ?? '', w.skillId)
                    }
                    className="ltr-isolate px-2.5 py-1 rounded-md text-xs font-medium bg-[#070B14] border border-[#F59E0B]/35 text-[#F8FAFC] hover:border-[#F59E0B] cursor-pointer"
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
          <h2 className="text-sm font-bold text-[#F8FAFC]">{t.exam.subjectBreakdown}</h2>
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
                    <span dir="ltr" className="ltr-isolate font-medium text-[#F8FAFC]">
                      {info?.skill.name ?? row.skillId}
                    </span>
                    <span className="ltr-isolate font-mono text-[#94A3B8] tabular-nums">
                      {row.correct}/{row.total} ({row.accuracy}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#070B14] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-700 ease-out ${color}`}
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
          <h2 className="text-lg font-bold text-[#F8FAFC]">{t.exam.reviewAnswers}</h2>
          <div className="inline-flex p-1 rounded-full bg-[#070B14] border border-white/[0.08]">
            {(
              [
                { id: 'all', label: `${t.exam.filterAllReview} (${deck.length})` },
                { id: 'wrong', label: `${t.exam.filterWrongOnly} (${missedCount})` },
                { id: 'flagged', label: `${t.exam.filterFlaggedOnly} (${finalFlaggedIds.size})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setReviewFilter(f.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  reviewFilter === f.id
                    ? 'bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] text-[#F8FAFC]'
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
              {lang === 'ar'
                ? 'مفيش أسئلة مطابقة للتصفية دي.'
                : 'No questions match this filter.'}
            </div>
          ) : (
            reviewItems.map(({ question, index, record, isFlagged }) => {
              const info = getSkillById(question.skillId);
              return (
                <article
                  key={question.id}
                  className={`cv-auto surface-card rounded-2xl p-5 space-y-3 ${
                    isRTL ? 'border-r-4' : 'border-l-4'
                  } ${
                    record?.isCorrect
                      ? isRTL
                        ? 'border-r-[#10B981]'
                        : 'border-l-[#10B981]'
                      : isRTL
                      ? 'border-r-[#EF4444]'
                      : 'border-l-[#EF4444]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {record?.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#EF4444]" aria-hidden="true" />
                      )}
                      <span className="ltr-isolate font-mono font-semibold text-[#F8FAFC]">
                        Q{index + 1}
                      </span>
                      <DifficultyBadge difficulty={question.difficulty} />
                      <span dir="ltr" className="ltr-isolate text-[#94A3B8]">
                        {info?.skill.name ?? question.skillId}
                      </span>
                      {isFlagged && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#FBBF24] text-[10px] font-semibold">
                          <Flag className="w-3 h-3 fill-current" aria-hidden="true" />
                          {t.exam.flaggedLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  <p
                    dir="ltr"
                    className="ltr-isolate text-sm font-semibold text-[#F8FAFC] leading-relaxed text-left"
                  >
                    <MathText text={question.prompt} />
                  </p>

                  {question.codeSnippet && (
                    <pre
                      dir="ltr"
                      className="ltr-isolate rounded-xl border border-white/[0.08] bg-[#070B14] p-3 text-xs font-mono text-[#E2E8F0] overflow-x-auto text-left"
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
                      <span className="block text-[10px] opacity-85 mb-0.5">{t.quiz.yourAnswer}</span>
                      {(() => {
                        const ansText = readableAnswer(question, record?.userAnswer ?? '', t.exam.noAnswer);
                        return (
                          <span
                            dir="ltr"
                            className={`ltr-isolate ${
                              hasMathDelimiters(ansText) ? 'overflow-x-auto' : 'font-mono break-words'
                            } block text-left leading-relaxed`}
                          >
                            <MathText text={ansText} />
                          </span>
                        );
                      })()}
                    </div>
                    <div className="rounded-lg border border-[#10B981]/30 bg-[#10B981]/8 p-2.5 text-[#86EFAC]">
                      <span className="block text-[10px] opacity-85 mb-0.5">{t.quiz.correctAnswer}</span>
                      {(() => {
                        const ansText = readableAnswer(question, question.correctAnswer, t.exam.noAnswer);
                        return (
                          <span
                            dir="ltr"
                            className={`ltr-isolate ${
                              hasMathDelimiters(ansText) ? 'overflow-x-auto' : 'font-mono break-words'
                            } block text-left leading-relaxed`}
                          >
                            <MathText text={ansText} />
                          </span>
                        );
                      })()}
                    </div>
                  </div>

                  <p
                    dir="auto"
                    className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed"
                  >
                    <MathText text={question.explanation} />
                  </p>

                  <div className="pt-2 border-t border-white/[0.06] flex justify-end">
                    <ReportQuestionButton
                      compact
                      context={{
                        subjectTitle: info?.subject.title ?? examLabel,
                        subjectId:
                          info?.subject.id ?? (subjectChoice !== 'all' ? subjectChoice : 'exam'),
                        questionId: question.id,
                        location: question.lessonId
                          ? `Exam Review · ${question.lessonId}`
                          : 'Exam Review',
                        stem: question.prompt,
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
