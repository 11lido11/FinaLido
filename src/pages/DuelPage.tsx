import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  RotateCcw,
  Swords,
  Trophy,
  XCircle,
} from 'lucide-react';
import { getAllSubjects } from '../data/registry';
import { hashQuizKey, clearQuizSession } from '../engine/quizSession';
import { useLanguage } from '../i18n/LanguageContext';
import { useMascot } from '../context/MascotContext';
import type { QuizAnswerRecord, StudentProgress } from '../types/progress';
import type { RouteView } from '../engine/router';
import {
  computeDuelOutcome,
  decodeDuelPayload,
  formatDuelClock,
  resolveDuelQuestions,
} from '../utils/duelCodec';
import { DuelShareModal } from '../components/DuelShareModal';
import { EmptyContentState } from '../components/EmptyContentState';
import { MathText } from '../components/MathText';
import { QuizRunner } from '../components/QuizRunner';
import { ReportQuestionButton } from '../components/ReportQuestionButton';

interface DuelPageProps {
  encodedPayload: string;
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
  onNavigate: (route: RouteView) => void;
  onToast: (message: string, variant?: 'success' | 'info' | 'warning') => void;
  onCelebrate: () => void;
}

type DuelPhase = 'intro' | 'playing' | 'results';

/**
 * Isolated live elapsed clock so ticking every second never re-renders the active QuizRunner.
 */
function DuelElapsedClock({
  startedAtRef,
}: {
  startedAtRef: React.MutableRefObject<number>;
}) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSeconds(Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [startedAtRef]);

  return (
    <span className="ltr-isolate inline-flex items-center gap-1.5 font-mono text-xs font-bold px-3 py-1 rounded-full border border-[#06B6D4]/35 bg-[#06B6D4]/12 text-[#22D3EE] tabular-nums">
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{formatDuelClock(seconds)}</span>
    </span>
  );
}

export function DuelPage({
  encodedPayload,
  progress,
  onUpdateProgress,
  onRecordVaultAnswer,
  onTriggerRemediation,
  onNavigate,
  onToast,
  onCelebrate,
}: DuelPageProps) {
  const { isRTL, t } = useLanguage();
  const { reportAnswer } = useMascot();
  const subjects = useMemo(() => getAllSubjects(), []);

  const decoded = useMemo(() => decodeDuelPayload(encodedPayload), [encodedPayload]);
  const resolved = useMemo(
    () => (decoded.ok ? resolveDuelQuestions(decoded.payload, subjects) : null),
    [decoded, subjects]
  );

  const [phase, setPhase] = useState<DuelPhase>('intro');
  const [attemptNum, setAttemptNum] = useState(0);
  const [playerAnswers, setPlayerAnswers] = useState<QuizAnswerRecord[]>([]);
  const [playerElapsed, setPlayerElapsed] = useState(0);
  const [showMissed, setShowMissed] = useState(false);
  const [rematchOpen, setRematchOpen] = useState(false);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    setPhase('intro');
    setPlayerAnswers([]);
    setPlayerElapsed(0);
    setShowMissed(false);
    setRematchOpen(false);
  }, [encodedPayload]);

  const duelSessionKey = useMemo(() => {
    const hash = hashQuizKey(encodedPayload);
    return `duel:${hash}:${attemptNum}`;
  }, [encodedPayload, attemptNum]);

  if (!decoded.ok) {
    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="py-12 max-w-xl mx-auto">
        <EmptyContentState
          title={t.duel.invalidTitle}
          description={t.duel.invalidDesc}
          actionLabel={t.duel.backToPath}
          onAction={() => onNavigate({ name: 'home' })}
        />
      </div>
    );
  }

  const { payload } = decoded;

  if (!resolved || !resolved.ok) {
    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="py-12 max-w-xl mx-auto">
        <EmptyContentState
          title={t.duel.missingTitle}
          description={
            resolved
              ? t.duel.missingDesc(resolved.missingCount, resolved.totalCount)
              : t.duel.invalidDesc
          }
          actionLabel={t.duel.backToPath}
          onAction={() => onNavigate({ name: 'home' })}
        />
      </div>
    );
  }

  const { subject, questions } = resolved;
  const displaySubjectTitle = isRTL && subject.titleAr ? subject.titleAr : subject.title;
  const challengerTimeFormatted = formatDuelClock(payload.t);

  const handleStartDuel = () => {
    clearQuizSession(duelSessionKey);
    startedAtRef.current = Date.now();
    setPlayerAnswers([]);
    setPlayerElapsed(0);
    setShowMissed(false);
    setPhase('playing');
  };

  const handlePlayAgain = () => {
    clearQuizSession(duelSessionKey);
    setAttemptNum((n) => n + 1);
    startedAtRef.current = Date.now();
    setPlayerAnswers([]);
    setPlayerElapsed(0);
    setShowMissed(false);
    setPhase('playing');
  };

  // Phase 1: Challenge Intro Card
  if (phase === 'intro') {
    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="py-8 sm:py-12 max-w-2xl mx-auto px-1">
        <section className="surface-card rounded-2xl p-6 sm:p-8 space-y-6 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#06B6D4]/35 bg-[#06B6D4]/12 text-[#22D3EE] text-xs font-bold mx-auto">
            <Swords className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.duel.introBadge}</span>
          </div>

          <div className="space-y-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] leading-snug">
              {isRTL ? (
                <>
                  «<span dir="auto">{payload.n}</span>» جاب{' '}
                  <span dir="ltr" className="ltr-isolate font-mono">
                    {payload.sc}/{payload.q.length}
                  </span>{' '}
                  في{' '}
                  <span dir="ltr" className="ltr-isolate font-mono">
                    {challengerTimeFormatted}
                  </span>{' '}
                  — تقدر تكسبه؟
                </>
              ) : (
                <>
                  <span dir="auto">{payload.n}</span> scored{' '}
                  <span dir="ltr" className="ltr-isolate font-mono">
                    {payload.sc}/{payload.q.length}
                  </span>{' '}
                  in{' '}
                  <span dir="ltr" className="ltr-isolate font-mono">
                    {challengerTimeFormatted}
                  </span>{' '}
                  — Can you beat them?
                </>
              )}
            </h1>
            <p className="text-sm text-[#94A3B8] leading-relaxed max-w-lg mx-auto">
              {t.duel.introSub}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 text-center">
            <div className="modal-inset rounded-xl border border-white/[0.08] bg-[#070B14]/75 p-3">
              <p className="text-[11px] text-[#94A3B8]">{t.duel.challengerLabel}</p>
              <p dir="auto" className="text-sm font-bold text-[#F8FAFC] mt-0.5 truncate">
                {payload.n}
              </p>
            </div>
            <div className="modal-inset rounded-xl border border-white/[0.08] bg-[#070B14]/75 p-3">
              <p className="text-[11px] text-[#94A3B8]">{t.duel.scoreLabel}</p>
              <p dir="ltr" className="ltr-isolate font-mono text-sm font-extrabold text-[#22D3EE] mt-0.5 tabular-nums">
                {payload.sc} / {payload.q.length}
              </p>
            </div>
            <div className="modal-inset rounded-xl border border-white/[0.08] bg-[#070B14]/75 p-3">
              <p className="text-[11px] text-[#94A3B8]">{t.duel.timeLabel}</p>
              <p dir="ltr" className="ltr-isolate font-mono text-sm font-extrabold text-[#FBBF24] mt-0.5 tabular-nums">
                {challengerTimeFormatted}
              </p>
            </div>
          </div>

          <p className="text-xs text-[#CBD5E1]">
            <span dir={isRTL ? 'rtl' : 'ltr'} className={`font-semibold ${isRTL ? '' : 'ltr-isolate'}`}>
              {displaySubjectTitle}
            </span>
            <span className="mx-1.5 opacity-50">·</span>
            <span>{t.duel.questionsCount(questions.length)}</span>
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleStartDuel}
              className="btn-primary-tech active:scale-[0.97] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold cursor-pointer"
            >
              <Swords className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.duel.startDuel}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'home' })}
              className="active:scale-[0.97] inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl text-xs font-semibold border border-white/[0.12] bg-[#070B14] text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180 shrink-0" aria-hidden="true" />
              <span>{t.duel.backToPath}</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Phase 2: Active Duel Quiz (exact ordered questions + isolated session key + isolated timer)
  if (phase === 'playing') {
    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="pb-24 md:pb-16 pt-4 max-w-4xl mx-auto space-y-4">
        <div className="surface-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Swords className="w-4 h-4 text-[#22D3EE] shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold text-[#F8FAFC] truncate">
              {t.duel.playingLabel(payload.n)}
            </span>
            <span dir="ltr" className="ltr-isolate font-mono text-[11px] text-[#94A3B8] shrink-0">
              ({payload.sc}/{payload.q.length})
            </span>
          </div>
          <DuelElapsedClock startedAtRef={startedAtRef} />
        </div>

        <QuizRunner
          key={duelSessionKey}
          questions={questions}
          subjectId={subject.id}
          mode="subject"
          label={t.duel.playingLabel(payload.n)}
          progress={progress}
          onUpdateProgress={onUpdateProgress}
          onRecordVaultAnswer={onRecordVaultAnswer}
          onTriggerRemediation={onTriggerRemediation}
          onToast={onToast}
          onCelebrate={onCelebrate}
          sessionKey={duelSessionKey}
          preserveOrder
          skipProgressStats={attemptNum > 0}
          onExit={() => onNavigate({ name: 'home' })}
          onComplete={(summary) => {
            const elapsed = Math.max(
              0,
              Math.round((Date.now() - startedAtRef.current) / 1000)
            );
            const finalAns = summary?.answers ?? [];
            const pScore = finalAns.filter((a) => a.isCorrect).length;
            setPlayerAnswers(finalAns);
            setPlayerElapsed(elapsed);
            setPhase('results');
            const out = computeDuelOutcome({
              playerScore: pScore,
              playerTimeSeconds: elapsed,
              challengerScore: payload.sc,
              challengerTimeSeconds: payload.t,
            });
            if (out === 'win') {
              onCelebrate();
              reportAnswer(true, questions[0]?.skillId);
            } else if (out === 'loss') {
              reportAnswer(false, questions[0]?.skillId);
            }
          }}
        />
      </div>
    );
  }

  // Phase 3: Head-to-Head Comparison Screen
  const answerById = new Map(playerAnswers.map((a) => [a.questionId, a]));
  const orderedAnswers: QuizAnswerRecord[] = questions.map((q) => {
    const found = answerById.get(q.id);
    return (
      found ?? {
        questionId: q.id,
        skillId: q.skillId,
        userAnswer: '',
        isCorrect: false,
      }
    );
  });

  const playerScore = orderedAnswers.filter((a) => a.isCorrect).length;
  const totalQ = questions.length;
  const playerPct = totalQ > 0 ? Math.round((playerScore / totalQ) * 100) : 0;
  const challengerPct = totalQ > 0 ? Math.round((payload.sc / totalQ) * 100) : 0;
  const outcome = computeDuelOutcome({
    playerScore,
    playerTimeSeconds: playerElapsed,
    challengerScore: payload.sc,
    challengerTimeSeconds: payload.t,
  });

  const missedItems = questions
    .map((q, idx) => ({ q, idx, ans: orderedAnswers[idx] }))
    .filter((item) => !item.ans.isCorrect);

  const outcomeStyle =
    outcome === 'win'
      ? {
          border: 'border-[#10B981]/45',
          bg: 'from-[#10B981]/18 via-[#0F1624]/92 to-[#0F1624]/96',
          icon: Trophy,
          iconColor: 'text-[#34D399]',
          title: t.duel.winTitle,
          sub: t.duel.winSub(payload.n),
        }
      : outcome === 'loss'
      ? {
          border: 'border-[#F59E0B]/40',
          bg: 'from-[#F59E0B]/15 via-[#0F1624]/92 to-[#0F1624]/96',
          icon: Swords,
          iconColor: 'text-[#FBBF24]',
          title: t.duel.lossTitle,
          sub: t.duel.lossSub(payload.n),
        }
      : {
          border: 'border-[#06B6D4]/40',
          bg: 'from-[#06B6D4]/15 via-[#0F1624]/92 to-[#0F1624]/96',
          icon: Swords,
          iconColor: 'text-[#22D3EE]',
          title: t.duel.drawTitle,
          sub: t.duel.drawSub(payload.n),
        };
  const OutcomeIcon = outcomeStyle.icon;

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="pb-24 md:pb-16 pt-4 max-w-3xl mx-auto space-y-5">
      {/* Outcome Banner */}
      <section
        className={`rounded-2xl border ${outcomeStyle.border} bg-gradient-to-br ${outcomeStyle.bg} p-6 sm:p-7 text-center space-y-3`}
      >
        <span
          className={`w-12 h-12 rounded-2xl border border-white/[0.12] bg-[#070B14]/75 inline-flex items-center justify-center ${outcomeStyle.iconColor}`}
        >
          <OutcomeIcon className="w-6 h-6" aria-hidden="true" />
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
          {outcomeStyle.title}
        </h1>
        <p className="text-sm text-[#CBD5E1]">{outcomeStyle.sub}</p>
        <p className="text-[11px] text-[#94A3B8]">{t.duel.clientNote}</p>
      </section>

      {/* Side-by-Side Comparison Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div
          className={`surface-card rounded-2xl p-4 sm:p-5 space-y-3 border ${
            outcome === 'win' ? 'border-[#10B981]/50' : 'border-white/[0.1]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#22D3EE]">{t.duel.youLabel}</span>
            {outcome === 'win' && <Trophy className="w-4 h-4 text-[#34D399]" aria-hidden="true" />}
          </div>
          <p dir="ltr" className="ltr-isolate font-mono text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tabular-nums">
            {playerScore} / {totalQ}
          </p>
          <div className="flex items-center justify-between text-xs text-[#94A3B8] pt-2 border-t border-white/[0.06] tabular-nums">
            <span>{t.duel.accuracyLabel}</span>
            <span dir="ltr" className="ltr-isolate font-mono font-semibold text-[#E2E8F0]">
              {playerPct}%
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-[#94A3B8] tabular-nums">
            <span>{t.duel.timeLabel}</span>
            <span dir="ltr" className="ltr-isolate font-mono font-semibold text-[#E2E8F0]">
              {formatDuelClock(playerElapsed)}
            </span>
          </div>
        </div>

        <div
          className={`surface-card rounded-2xl p-4 sm:p-5 space-y-3 border ${
            outcome === 'loss' ? 'border-[#F59E0B]/50' : 'border-white/[0.1]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span dir="auto" className="text-xs font-bold text-[#FBBF24] truncate">
              {payload.n}
            </span>
            {outcome === 'loss' && <Trophy className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />}
          </div>
          <p dir="ltr" className="ltr-isolate font-mono text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tabular-nums">
            {payload.sc} / {totalQ}
          </p>
          <div className="flex items-center justify-between text-xs text-[#94A3B8] pt-2 border-t border-white/[0.06] tabular-nums">
            <span>{t.duel.accuracyLabel}</span>
            <span dir="ltr" className="ltr-isolate font-mono font-semibold text-[#E2E8F0]">
              {challengerPct}%
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-[#94A3B8] tabular-nums">
            <span>{t.duel.timeLabel}</span>
            <span dir="ltr" className="ltr-isolate font-mono font-semibold text-[#E2E8F0]">
              {challengerTimeFormatted}
            </span>
          </div>
        </div>
      </div>

      {/* Question-by-Question Strip */}
      {payload.r && (
        <section className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#F8FAFC]">{t.duel.breakdownTitle}</h2>
            <div className="flex items-center gap-3 text-[11px] text-[#94A3B8]">
              <span className="text-[#22D3EE] font-semibold">{t.duel.youLabel}</span>
              <span dir="auto" className="text-[#FBBF24] font-semibold">
                {payload.n}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5" dir="ltr">
            {orderedAnswers.map((ans, idx) => {
              const youOk = ans.isCorrect;
              const themOk = payload.r?.[idx] === '1';
              return (
                <div
                  key={ans.questionId}
                  className="modal-inset rounded-lg border border-white/[0.08] bg-[#070B14]/75 p-1.5 text-center space-y-1"
                >
                  <span className="block font-mono text-[10px] text-[#64748B]">#{idx + 1}</span>
                  <div className="flex items-center justify-center gap-1">
                    {youOk ? (
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[#10B981]"
                        aria-label={`${t.duel.youLabel}: ${t.quiz.correct}`}
                      />
                    ) : (
                      <XCircle
                        className="w-3.5 h-3.5 text-[#EF4444]"
                        aria-label={`${t.duel.youLabel}: ${t.quiz.wrong}`}
                      />
                    )}
                    {themOk ? (
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[#34D399]/70"
                        aria-label={`${payload.n}: ${t.quiz.correct}`}
                      />
                    ) : (
                      <XCircle
                        className="w-3.5 h-3.5 text-[#F59E0B]/70"
                        aria-label={`${payload.n}: ${t.quiz.wrong}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => setRematchOpen(true)}
          className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
        >
          <Swords className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.duel.sendRematch}</span>
        </button>
        <button
          type="button"
          onClick={handlePlayAgain}
          className="active:scale-[0.97] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.12] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/50 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{t.duel.playAgain}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'home' })}
          className="active:scale-[0.97] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.1] bg-transparent text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180 shrink-0" aria-hidden="true" />
          <span>{t.duel.backToPath}</span>
        </button>
      </div>

      {/* Review Missed Questions */}
      {missedItems.length > 0 && (
        <div className="space-y-3">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setShowMissed((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE] hover:text-[#67E8F9] cursor-pointer"
            >
              {showMissed ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {showMissed ? t.duel.hideMissed : `${t.duel.reviewMissed} (${missedItems.length})`}
              </span>
            </button>
          </div>

          {showMissed && (
            <div className="space-y-2.5">
              {missedItems.map(({ q, idx }) => (
                <article
                  key={q.id}
                  className="cv-auto surface-card rounded-xl p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="ltr-isolate font-mono text-[11px] text-[#94A3B8]">
                      #{idx + 1} · {q.id}
                    </span>
                    <ReportQuestionButton
                      compact
                      onToast={onToast}
                      context={{
                        subjectTitle: displaySubjectTitle,
                        subjectId: subject.id,
                        questionId: q.id,
                        location: '1v1 Duel Review',
                        stem: q.prompt,
                      }}
                    />
                  </div>
                  <p dir={isRTL ? 'auto' : 'ltr'} className="text-xs sm:text-sm font-semibold text-[#F8FAFC] leading-relaxed">
                    <MathText text={q.prompt} />
                  </p>
                  <p className="text-xs text-[#34D399]">
                    {t.duel.correctAnswer}:{' '}
                    <span dir="ltr" className="ltr-isolate font-mono font-semibold">
                      {q.type === 'mcq' && q.options
                        ? q.options.find((o) => o.id === q.correctAnswer)?.text ?? q.correctAnswer
                        : q.correctAnswer}
                    </span>
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      <DuelShareModal
        open={rematchOpen}
        subjectId={subject.id}
        answers={orderedAnswers}
        elapsedSeconds={playerElapsed}
        onClose={() => setRematchOpen(false)}
        onToast={onToast}
      />
    </div>
  );
}
