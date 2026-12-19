import { useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { getAllSubjects, getQuestionById } from '../data/registry';
import type { MistakeVaultMap } from '../engine/mistakeVault';
import type { Question } from '../types/curriculum';
import type { StudentProgress } from '../types/progress';
import { QuizRunner } from '../components/QuizRunner';
import { ReportIssueButton } from '../components/ReportIssueButton';
import { handleCardSpotlight } from '../utils/spotlight';
import type { RouteView } from '../engine/router';

interface MistakeVaultPageProps {
  vault: MistakeVaultMap;
  progress: StudentProgress;
  onUpdateProgress: (next: StudentProgress) => void;
  onRecordVaultAnswer: (payload: {
    questionId: string;
    subjectId: string;
    skillId: string;
    isCorrect: boolean;
    userAnswer: string;
  }) => void;
  onClearVault: () => void;
  onTriggerRemediation: (subjectId: string, skillId: string, consecutiveWrong: number) => void;
  onNavigate: (route: RouteView) => void;
  onToast: (message: string, variant?: 'success' | 'info' | 'warning') => void;
  onCelebrate: () => void;
}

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

export function MistakeVaultPage({
  vault,
  progress,
  onUpdateProgress,
  onRecordVaultAnswer,
  onClearVault,
  onTriggerRemediation,
  onNavigate,
  onToast,
  onCelebrate,
}: MistakeVaultPageProps) {
  const subjects = getAllSubjects();
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [skillFilter, setSkillFilter] = useState<string>('all');
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});
  const [confirmClear, setConfirmClear] = useState(false);
  const [retryDeck, setRetryDeck] = useState<{
    label: string;
    subjectId: string;
    questions: Question[];
  } | null>(null);

  const enriched = useMemo(() => {
    return Object.values(vault)
      .map((entry) => {
        const found = getQuestionById(entry.questionId);
        if (!found) return null;
        const skill = found.subject.skills.find((s) => s.id === entry.skillId);
        return {
          entry,
          subject: found.subject,
          question: found.question,
          skillName: skill?.name ?? entry.skillId,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.entry.lastMissedAt.localeCompare(a.entry.lastMissedAt));
  }, [vault]);

  const subjectOptions = useMemo(() => {
    const ids = new Set(enriched.map((e) => e.subject.id));
    return subjects.filter((s) => ids.has(s.id));
  }, [enriched, subjects]);

  const skillOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of enriched) {
      if (subjectFilter === 'all' || item.subject.id === subjectFilter) {
        map.set(item.entry.skillId, item.skillName);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [enriched, subjectFilter]);

  const filtered = useMemo(() => {
    return enriched.filter((item) => {
      if (subjectFilter !== 'all' && item.subject.id !== subjectFilter) return false;
      if (skillFilter !== 'all' && item.entry.skillId !== skillFilter) return false;
      return true;
    });
  }, [enriched, subjectFilter, skillFilter]);

  if (retryDeck) {
    return (
      <div className="space-y-5 pb-20 pt-4 max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setRetryDeck(null)}
            className="active:scale-[0.97] inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Mistake Vault</span>
          </button>
          <span className="text-xs font-medium text-[#F59E0B]">{retryDeck.label}</span>
        </div>

        <QuizRunner
          questions={retryDeck.questions}
          subjectId={retryDeck.subjectId}
          mode="weak"
          label={retryDeck.label}
          progress={progress}
          onUpdateProgress={onUpdateProgress}
          onRecordVaultAnswer={onRecordVaultAnswer}
          onTriggerRemediation={onTriggerRemediation}
          onToast={onToast}
          onCelebrate={onCelebrate}
          onExit={() => setRetryDeck(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 pt-4 max-w-5xl mx-auto">
      <header
        onMouseMove={handleCardSpotlight}
        className="surface-card spotlight-card rounded-2xl p-6 sm:p-8 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="active:scale-[0.97] inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>

          {enriched.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  setRetryDeck({
                    label: `Mistake Vault (${enriched.length} Qs)`,
                    subjectId: enriched[0].subject.id,
                    questions: enriched.map((e) => e.question),
                  })
                }
                className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Retry All ({enriched.length})</span>
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[#EF4444]/35 bg-[#EF4444]/10 text-[#F87171] hover:border-[#EF4444] transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear Vault</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/15">
                  <span className="text-[11px] font-medium text-[#F8FAFC]">Clear all?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearVault();
                      setConfirmClear(false);
                      onToast('Mistake Vault cleared', 'warning');
                    }}
                    className="px-2 py-1 rounded-md text-[11px] font-semibold bg-[#EF4444] text-[#F8FAFC] cursor-pointer"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2 py-1 rounded-md text-[11px] font-medium border border-white/[0.12] text-[#CBD5E1] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-xl bg-[#F59E0B]/12 border border-[#F59E0B]/28 flex items-center justify-center shrink-0">
            <Archive className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight">
              Mistake Vault
            </h1>
            <p className="text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
              Every missed question collects here automatically. Get a vaulted question right{' '}
              <strong className="text-[#F8FAFC]">twice in a row</strong> and it graduates out.
            </p>
          </div>
        </div>
      </header>

      {enriched.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-[#10B981] mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#F8FAFC]">Your Mistake Vault is spotless</h2>
          <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
            Any question you miss in a Mini-Quiz, Subject Quiz, or Exam Mode will show up here for focused review.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'assessment' })}
            className="btn-primary-tech active:scale-[0.97] mt-2 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>Start Practice Quiz</span>
          </button>
        </div>
      ) : (
        <>
          {/* Filter Pills */}
          <div className="surface-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSubjectFilter('all');
                    setSkillFilter('all');
                  }}
                  className={`active:scale-[0.97] px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                    subjectFilter === 'all'
                      ? 'bg-[#3B82F6] border-[#3B82F6] text-[#F8FAFC]'
                      : 'border-white/[0.08] bg-[#0B0F19] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  All Subjects ({enriched.length})
                </button>
                {subjectOptions.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setSubjectFilter(sub.id);
                      setSkillFilter('all');
                    }}
                    className={`active:scale-[0.97] px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                      subjectFilter === sub.id
                        ? 'bg-[#3B82F6] border-[#3B82F6] text-[#F8FAFC]'
                        : 'border-white/[0.08] bg-[#0B0F19] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {sub.title}
                  </button>
                ))}
              </div>

              {filtered.length > 0 && filtered.length < enriched.length && (
                <button
                  type="button"
                  onClick={() =>
                    setRetryDeck({
                      label: `Filtered Vault (${filtered.length} Qs)`,
                      subjectId: filtered[0].subject.id,
                      questions: filtered.map((e) => e.question),
                    })
                  }
                  className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#3B82F6]/35 bg-[#3B82F6]/12 text-[#93C5FD] hover:border-[#3B82F6] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Retry Filtered ({filtered.length})</span>
                </button>
              )}
            </div>

            {skillOptions.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setSkillFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-all cursor-pointer ${
                    skillFilter === 'all'
                      ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#34D399]'
                      : 'border-white/[0.07] bg-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  All Skills
                </button>
                {skillOptions.map((sk) => (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => setSkillFilter(sk.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-all cursor-pointer ${
                      skillFilter === sk.id
                        ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#34D399]'
                        : 'border-white/[0.07] bg-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {sk.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Question Cards */}
          <div className="space-y-4">
            {filtered.map(({ entry, subject, question, skillName }, idx) => {
              const isRevealed = Boolean(revealedMap[entry.questionId]);
              return (
                <article
                  key={entry.questionId}
                  style={{ '--stagger': Math.min(idx, 6) } as React.CSSProperties}
                  className="animate-stagger-item surface-card rounded-2xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[#CBD5E1] font-medium">
                        {subject.title}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#3B82F6]/12 border border-[#3B82F6]/25 text-[#93C5FD] font-medium">
                        {skillName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                      <span className="text-[#F87171]">Missed {entry.wrongCount}×</span>
                      <span className="text-[#94A3B8]">·</span>
                      <span className="text-[#34D399]">
                        {entry.consecutiveCorrectAfterMiss}/2 to graduate
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-sm sm:text-base font-semibold text-[#F8FAFC] leading-relaxed">
                      {question.prompt}
                    </h3>
                    {question.codeSnippet && (
                      <pre
                        dir="ltr"
                        className="ltr-isolate rounded-xl border border-white/[0.08] bg-[#0B0F19] p-3.5 text-xs font-mono text-[#E2E8F0] overflow-x-auto"
                      >
                        <code>{question.codeSnippet}</code>
                      </pre>
                    )}
                  </div>

                  {/* Self-test toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedMap((prev) => ({
                          ...prev,
                          [entry.questionId]: !prev[entry.questionId],
                        }))
                      }
                      className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-white/[0.1] bg-[#0B0F19] text-[#E2E8F0] hover:border-[#3B82F6]/50 transition-all cursor-pointer"
                    >
                      {isRevealed ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
                          <span>Hide Answer</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-[#60A5FA]" aria-hidden="true" />
                          <span>Reveal Answer &amp; Explanation</span>
                        </>
                      )}
                    </button>

                    <ReportIssueButton
                      compact
                      context={{
                        subject: subject.title,
                        itemType: 'Quiz Question',
                        itemId: question.id,
                        title: question.prompt.slice(0, 70),
                      }}
                      onToast={onToast}
                    />
                  </div>

                  {isRevealed && (
                    <div className="animate-quiz-explanation rounded-xl border border-white/[0.08] bg-[#0B0F19]/85 p-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/8 p-3 space-y-1">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-[#F87171]">
                            Your last answer
                          </span>
                          <p dir="ltr" className="ltr-isolate font-mono text-[#FCA5A5] break-words">
                            {formatReadableAnswer(question, entry.lastWrongAnswer)}
                          </p>
                        </div>
                        <div className="rounded-lg border border-[#10B981]/30 bg-[#10B981]/8 p-3 space-y-1">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-[#34D399]">
                            Correct answer
                          </span>
                          <p dir="ltr" className="ltr-isolate font-mono text-[#86EFAC] break-words">
                            {formatReadableAnswer(question, question.correctAnswer)}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                        {question.explanation}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
