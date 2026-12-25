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
import { DifficultyBadge } from '../components/DifficultyBadge';
import { hasMathDelimiters, MathText } from '../components/MathText';
import { QuizRunner } from '../components/QuizRunner';
import { buildRetrySessionKey } from '../engine/quizSession';
import { ReportQuestionButton } from '../components/ReportQuestionButton';
import { handleCardSpotlight } from '../utils/spotlight';
import { useLanguage } from '../i18n/LanguageContext';
import type { RouteView } from '../engine/router';

interface MistakeVaultPageProps {
  vault: MistakeVaultMap;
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
  onClearVault: () => void;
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
  initialSubjectId,
  progress,
  onUpdateProgress,
  onRecordVaultAnswer,
  onClearVault,
  onTriggerRemediation,
  onNavigate,
  onToast,
  onCelebrate,
}: MistakeVaultPageProps) {
  const { lang, isRTL, t } = useLanguage();
  const subjects = getAllSubjects();
  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubjectId || 'all');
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
    if (subjectFilter !== 'all') ids.add(subjectFilter);
    return subjects.filter((s) => ids.has(s.id));
  }, [enriched, subjects, subjectFilter]);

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
      <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-5 pb-20 pt-4 max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setRetryDeck(null)}
            className="active:scale-[0.97] inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t.mistakes.backToList}</span>
          </button>
          <span className="text-xs font-medium text-[#F59E0B]">{retryDeck.label}</span>
        </div>

        <QuizRunner
          questions={retryDeck.questions}
          subjectId={retryDeck.subjectId}
          mode="weak"
          label={retryDeck.label}
          sessionKey={buildRetrySessionKey(
            'mistakes',
            retryDeck.questions.map((q) => q.id)
          )}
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
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 pb-20 pt-4 max-w-5xl mx-auto">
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
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t.common.backToHome}</span>
          </button>

          {enriched.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  setRetryDeck({
                    label: `${t.mistakes.title} (${enriched.length})`,
                    subjectId: enriched[0].subject.id,
                    questions: enriched.map((e) => e.question),
                  })
                }
                className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>
                  {t.mistakes.practiceAllDue} (<span className="font-mono ltr-isolate">{enriched.length}</span>)
                </span>
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[#EF4444]/35 bg-[#EF4444]/10 text-[#F87171] hover:border-[#EF4444] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.mistakes.clearAllBtn}</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/15">
                  <span className="text-[11px] font-medium text-[#F8FAFC]">
                    {lang === 'ar' ? 'نمسح الكل؟' : 'Clear all?'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearVault();
                      setConfirmClear(false);
                      onToast(t.mistakes.clearedToast, 'warning');
                    }}
                    className="px-2 py-1 rounded-md text-[11px] font-semibold bg-[#EF4444] text-[#F8FAFC] cursor-pointer"
                  >
                    {lang === 'ar' ? 'أيوه' : 'Yes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2 py-1 rounded-md text-[11px] font-medium border border-white/[0.12] text-[#CBD5E1] cursor-pointer"
                  >
                    {t.common.cancel}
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
              {t.mistakes.title}
            </h1>
            <p className="text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
              {t.mistakes.subtitle}
            </p>
          </div>
        </div>
      </header>

      {enriched.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-[#10B981] mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#F8FAFC]">{t.mistakes.emptyTitle}</h2>
          <p className="text-sm text-[#94A3B8] max-w-md mx-auto">{t.mistakes.emptyDesc}</p>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'assessment' })}
            className="btn-primary-tech active:scale-[0.97] mt-2 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>{t.mistakes.goToAssessment}</span>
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
                  className={`active:scale-[0.97] px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    subjectFilter === 'all'
                      ? 'bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] border-transparent text-[#F8FAFC]'
                      : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {t.mistakes.allSubjects} (<span className="font-mono ltr-isolate">{enriched.length}</span>)
                </button>
                {subjectOptions.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    dir="ltr"
                    onClick={() => {
                      setSubjectFilter(sub.id);
                      setSkillFilter('all');
                    }}
                    className={`ltr-isolate active:scale-[0.97] px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      subjectFilter === sub.id
                        ? 'bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] border-transparent text-[#F8FAFC]'
                        : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC]'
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
                      label:
                        lang === 'ar'
                          ? `مراجعة مفلترة (${filtered.length} سؤال)`
                          : `Filtered Review (${filtered.length})`,
                      subjectId: filtered[0].subject.id,
                      questions: filtered.map((e) => e.question),
                    })
                  }
                  className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#06B6D4]/35 bg-[#06B6D4]/12 text-[#22D3EE] hover:border-[#06B6D4] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>
                    {lang === 'ar' ? 'راجع المفلتر' : 'Practice filtered'} (
                    <span className="font-mono ltr-isolate">{filtered.length}</span>)
                  </span>
                </button>
              )}
            </div>

            {skillOptions.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setSkillFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                    skillFilter === 'all'
                      ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#34D399]'
                      : 'border-white/[0.07] bg-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {lang === 'ar' ? 'كل المهارات' : 'All skills'}
                </button>
                {skillOptions.map((sk) => (
                  <button
                    key={sk.id}
                    type="button"
                    dir="ltr"
                    onClick={() => setSkillFilter(sk.id)}
                    className={`ltr-isolate px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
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
          {filtered.length === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center space-y-3">
              <CheckCircle2 className="w-9 h-9 text-[#10B981] mx-auto" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#F8FAFC]">{t.mistakes.subjectEmptyTitle}</h2>
              <p className="text-sm text-[#94A3B8] max-w-md mx-auto">{t.mistakes.subjectEmptyDesc}</p>
              <button
                type="button"
                onClick={() => {
                  setSubjectFilter('all');
                  setSkillFilter('all');
                }}
                className="btn-primary-tech active:scale-[0.97] mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <span>{t.mistakes.showAllSubjects}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map(({ entry, subject, question, skillName }, idx) => {
              const isRevealed = Boolean(revealedMap[entry.questionId]);
              return (
                <article
                  key={entry.questionId}
                  style={{ '--stagger': Math.min(idx, 6) } as React.CSSProperties}
                  className="cv-auto animate-stagger-item surface-card rounded-2xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        dir={isRTL ? 'rtl' : 'ltr'}
                        className={`${
                          isRTL ? '' : 'ltr-isolate '
                        }px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[#CBD5E1] font-medium`}
                      >
                        {isRTL && subject.titleAr ? subject.titleAr : subject.title}
                      </span>
                      <span
                        dir="ltr"
                        className="ltr-isolate px-2 py-0.5 rounded-md bg-[#06B6D4]/12 border border-[#06B6D4]/25 text-[#22D3EE] font-medium"
                      >
                        {skillName}
                      </span>
                      <DifficultyBadge difficulty={question.difficulty} />
                    </div>
                    <div className="flex items-center gap-2 text-[11px] tabular-nums">
                      <span className="text-[#F87171]">{t.mistakes.wrongTimes(entry.wrongCount)}</span>
                      <span className="text-[#94A3B8]">·</span>
                      <span className="text-[#34D399]">
                        {t.mistakes.recoveryProgress(entry.consecutiveCorrectAfterMiss, 2)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h3
                      dir="ltr"
                      className="ltr-isolate text-sm sm:text-base font-semibold text-[#F8FAFC] leading-relaxed text-left"
                    >
                      <MathText text={question.prompt} />
                    </h3>
                    {question.codeSnippet && (
                      <pre
                        dir="ltr"
                        className="ltr-isolate rounded-xl border border-white/[0.08] bg-[#070B14] p-3.5 text-xs font-mono text-[#E2E8F0] overflow-x-auto text-left"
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
                      className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-white/[0.1] bg-[#070B14] text-[#E2E8F0] hover:border-[#06B6D4]/50 transition-colors cursor-pointer"
                    >
                      {isRevealed ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
                          <span>{lang === 'ar' ? 'إخفاء الإجابة' : 'Hide Answer'}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
                          <span>{lang === 'ar' ? 'إظهار الإجابة' : 'Show Answer'}</span>
                        </>
                      )}
                    </button>

                    <ReportQuestionButton
                      compact
                      context={{
                        subjectTitle: subject.title,
                        subjectId: subject.id,
                        questionId: question.id,
                        location: question.lessonId
                          ? `Mistake Vault · ${question.lessonId}`
                          : 'Mistake Vault',
                        stem: question.prompt,
                      }}
                      onToast={onToast}
                    />
                  </div>

                  {isRevealed && (
                    <div className="animate-quiz-explanation rounded-xl border border-white/[0.08] bg-[#070B14]/85 p-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/8 p-3 space-y-1">
                          <span className="text-[10px] font-semibold text-[#F87171]">
                            {t.mistakes.lastWrongLabel}
                          </span>
                          {(() => {
                            const formattedWrong = formatReadableAnswer(question, entry.lastWrongAnswer);
                            return (
                              <p
                                dir="ltr"
                                className={`ltr-isolate ${
                                  hasMathDelimiters(formattedWrong)
                                    ? 'overflow-x-auto'
                                    : 'font-mono break-words'
                                } text-[#FCA5A5] text-left leading-relaxed`}
                              >
                                <MathText text={formattedWrong} />
                              </p>
                            );
                          })()}
                        </div>
                        <div className="rounded-lg border border-[#10B981]/30 bg-[#10B981]/8 p-3 space-y-1">
                          <span className="text-[10px] font-semibold text-[#34D399]">
                            {t.quiz.correctAnswer}
                          </span>
                          {(() => {
                            const formattedCorrect = formatReadableAnswer(question, question.correctAnswer);
                            return (
                              <p
                                dir="ltr"
                                className={`ltr-isolate ${
                                  hasMathDelimiters(formattedCorrect)
                                    ? 'overflow-x-auto'
                                    : 'font-mono break-words'
                                } text-[#86EFAC] text-left leading-relaxed`}
                              >
                                <MathText text={formattedCorrect} />
                              </p>
                            );
                          })()}
                        </div>
                      </div>
                      <p dir="auto" className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                        <MathText text={question.explanation} />
                      </p>
                    </div>
                  )}
                </article>
              );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
