import { useMemo, useState } from 'react';
import { AlertTriangle, Play, RotateCcw, Timer } from 'lucide-react';
import { getAllSubjects, getOrderedLessons } from '../data/registry';
import {
  ALL_SECTIONS,
  filterQuestionsByDifficulty,
  filterQuestionsBySection,
  getSectionOptions,
  getWeakSkillIds,
  hasDifficultyMetadata,
  listQuestionSections,
  selectQuizQuestions,
  type DifficultyFilter,
  type QuestionOrder,
  type ShuffledQuestion,
} from '../engine/assessmentEngine';
import { QuizRunner } from '../components/QuizRunner';
import { SectionPicker } from '../components/SectionPicker';
import {
  buildAssessmentSessionKey,
  getQuizSessionSummary,
} from '../engine/quizSession';
import { useLanguage } from '../i18n/LanguageContext';
import type { StudentProgress } from '../types/progress';

interface AssessmentPageProps {
  initialMode?: 'subject' | 'lesson' | 'skill' | 'weak';
  initialSubjectId?: string;
  initialLessonId?: string;
  initialSkillId?: string;
  progress: StudentProgress;
  onUpdateProgress: (next: StudentProgress) => void;
  onRecordVaultAnswer?: (payload: {
    questionId: string;
    subjectId: string;
    skillId: string;
    isCorrect: boolean;
    userAnswer: string;
  }) => void;
  onOpenExamMode?: (subjectId?: string) => void;
  onTriggerRemediation: (
    subjectId: string,
    skillId: string,
    consecutiveWrong: number,
    questionId?: string
  ) => void;
  onToast?: (message: string, variant?: 'success' | 'info' | 'warning') => void;
  onCelebrate?: () => void;
}

export function AssessmentPage({
  initialMode,
  initialSubjectId,
  initialLessonId,
  initialSkillId,
  progress,
  onUpdateProgress,
  onRecordVaultAnswer,
  onOpenExamMode,
  onTriggerRemediation,
  onToast,
  onCelebrate,
}: AssessmentPageProps) {
  const { lang, isRTL, t } = useLanguage();
  const subjects = getAllSubjects();
  const activeSubjects = useMemo(
    () => subjects.filter((s) => s.questionBank.length > 0),
    [subjects]
  );

  const [mode, setMode] = useState<'subject' | 'lesson' | 'skill' | 'weak'>(
    initialMode ?? 'subject'
  );
  const [subjectId, setSubjectId] = useState<string>(
    initialSubjectId ?? activeSubjects[0]?.id ?? ''
  );
  const [lessonId, setLessonId] = useState<string>(initialLessonId ?? '');
  const [skillId, setSkillId] = useState<string>(initialSkillId ?? '');
  const [questionOrder, setQuestionOrder] = useState<QuestionOrder>('random');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [sectionFilter, setSectionFilter] = useState<string>(ALL_SECTIONS);
  const [sessionActive, setSessionActive] = useState<boolean>(() => {
    const requestedAutoStart = Boolean(
      initialMode && (initialMode === 'weak' || initialSkillId || initialLessonId || initialSubjectId)
    );
    if (!requestedAutoStart || initialMode === 'weak') return requestedAutoStart;
    // Deep links (lecture / skill / subject quizzes) still start right away, unless the pool
    // spans several sections: then the setup screen opens first so a section can be picked.
    const startSubjectId = initialSubjectId ?? activeSubjects[0]?.id ?? '';
    const startSubject = subjects.find((s) => s.id === startSubjectId);
    const scope = selectQuizQuestions(subjects, progress, {
      mode: initialMode ?? 'subject',
      subjectId: startSubjectId,
      lessonId:
        initialMode === 'lesson'
          ? initialLessonId || (startSubject ? getOrderedLessons(startSubject)[0]?.lesson.id : undefined)
          : undefined,
      skillId:
        initialMode === 'skill' ? initialSkillId || startSubject?.skills[0]?.id : undefined,
    });
    return listQuestionSections(scope.questions).length < 2;
  });

  const weakIds = getWeakSkillIds(progress);
  const weakKey = weakIds.slice().sort().join('|');
  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const lessonsForSubject = useMemo(
    () => (selectedSubject ? getOrderedLessons(selectedSubject) : []),
    [selectedSubject]
  );

  const resolvedSkillId = skillId || selectedSubject?.skills[0]?.id || '';
  const resolvedLessonId = lessonId || lessonsForSubject[0]?.lesson.id || '';

  const basePreview = useMemo(() => {
    void weakKey;
    return selectQuizQuestions(subjects, progress, {
      mode,
      subjectId: mode === 'weak' ? undefined : subjectId,
      lessonId: mode === 'lesson' ? resolvedLessonId : undefined,
      skillId: mode === 'skill' ? resolvedSkillId : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjects, mode, subjectId, resolvedLessonId, resolvedSkillId, weakKey]);

  const poolHasDifficulty = useMemo(
    () => hasDifficultyMetadata(basePreview.questions),
    [basePreview.questions]
  );

  const effectiveDifficultyFilter: DifficultyFilter =
    poolHasDifficulty ? difficultyFilter : 'all';

  // Section chips: unique sections of the current mode/subject/lecture/skill scope,
  // each with its question count under the active difficulty filter.
  const afterDifficulty = useMemo(
    () => filterQuestionsByDifficulty(basePreview.questions, effectiveDifficultyFilter),
    [basePreview.questions, effectiveDifficultyFilter]
  );
  // The previewed pool is shuffled, so keep chips in question-bank order (stable between renders).
  const canonicalSectionOrder = useMemo(
    () => listQuestionSections(subjects.flatMap((s) => s.questionBank)),
    [subjects]
  );
  const sectionOptions = useMemo(
    () => getSectionOptions(basePreview.questions, afterDifficulty, canonicalSectionOrder),
    [basePreview.questions, afterDifficulty, canonicalSectionOrder]
  );
  const effectiveSectionFilter =
    sectionFilter === ALL_SECTIONS || sectionOptions.some((o) => o.id === sectionFilter)
      ? sectionFilter
      : ALL_SECTIONS;

  const sectionScoped = useMemo(
    () => filterQuestionsBySection(basePreview.questions, effectiveSectionFilter),
    [basePreview.questions, effectiveSectionFilter]
  );

  const levelCounts = useMemo(() => {
    const counts = { easy: 0, medium: 0, hard: 0 };
    for (const q of sectionScoped) {
      if (q.difficulty === 'easy') counts.easy += 1;
      else if (q.difficulty === 'medium') counts.medium += 1;
      else if (q.difficulty === 'hard') counts.hard += 1;
    }
    return counts;
  }, [sectionScoped]);

  const previewGenerated = useMemo(() => {
    void weakKey;
    return selectQuizQuestions(subjects, progress, {
      mode,
      subjectId: mode === 'weak' ? undefined : subjectId,
      lessonId: mode === 'lesson' ? resolvedLessonId : undefined,
      skillId: mode === 'skill' ? resolvedSkillId : undefined,
      order: questionOrder,
      difficultyFilter: effectiveDifficultyFilter,
      sectionFilter: effectiveSectionFilter,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    subjects,
    mode,
    subjectId,
    resolvedLessonId,
    resolvedSkillId,
    weakKey,
    questionOrder,
    effectiveDifficultyFilter,
    effectiveSectionFilter,
  ]);

  const [activeDeck, setActiveDeck] = useState<{
    subjectId: string;
    questions: ShuffledQuestion[];
  } | null>(() =>
    sessionActive && previewGenerated.questions.length > 0 ? previewGenerated : null
  );

  const currentSessionKey = useMemo(
    () =>
      buildAssessmentSessionKey({
        mode,
        subjectId,
        lessonId: mode === 'lesson' ? resolvedLessonId : undefined,
        skillId: mode === 'skill' ? resolvedSkillId : undefined,
        sectionFilter: effectiveSectionFilter,
        difficultyFilter: effectiveDifficultyFilter,
        order: questionOrder,
      }),
    [
      mode,
      subjectId,
      resolvedLessonId,
      resolvedSkillId,
      effectiveSectionFilter,
      effectiveDifficultyFilter,
      questionOrder,
    ]
  );

  const savedSessionSummary = useMemo(() => {
    void sessionActive;
    void progress.updatedAt;
    return getQuizSessionSummary(currentSessionKey, previewGenerated.questions);
  }, [currentSessionKey, previewGenerated.questions, sessionActive, progress.updatedAt]);

  const startSession = () => {
    const fresh = selectQuizQuestions(subjects, progress, {
      mode,
      subjectId: mode === 'weak' ? undefined : subjectId,
      lessonId: mode === 'lesson' ? resolvedLessonId : undefined,
      skillId: mode === 'skill' ? resolvedSkillId : undefined,
      order: questionOrder,
      difficultyFilter: effectiveDifficultyFilter,
      sectionFilter: effectiveSectionFilter,
    });
    setActiveDeck(fresh);
    setSessionActive(true);
  };

  const sessionLabel = useMemo(() => {
    const base = (() => {
      if (mode === 'weak') return t.quiz.weakSkillsQuiz;
      if (mode === 'skill') {
        const sk = selectedSubject?.skills.find((x) => x.id === resolvedSkillId);
        return sk ? sk.name : lang === 'ar' ? 'تدريب مهارة' : 'Skill Practice';
      }
      if (mode === 'lesson') {
        const l = lessonsForSubject.find((x) => x.lesson.id === resolvedLessonId);
        return l ? l.lesson.title : t.quiz.lessonQuiz;
      }
      return selectedSubject?.title ?? t.quiz.subjectQuiz;
    })();
    if (effectiveSectionFilter === ALL_SECTIONS) return base;
    return `${base} · ${t.section.names[effectiveSectionFilter] ?? effectiveSectionFilter}`;
  }, [
    mode,
    resolvedSkillId,
    resolvedLessonId,
    lessonsForSubject,
    selectedSubject,
    effectiveSectionFilter,
    lang,
    t,
  ]);

  const modeLabels: Record<string, string> = {
    subject: lang === 'ar' ? 'مادة' : 'Subject',
    lesson: lang === 'ar' ? 'درس' : 'Lecture',
    skill: lang === 'ar' ? 'مهارة' : 'Skill',
    weak: lang === 'ar' ? 'مراجعة' : 'Review',
    remediation: lang === 'ar' ? 'تثبيت' : 'Remediation',
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-8 pb-20 pt-4 max-w-4xl mx-auto">
      <header className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight">
            {t.assessment.title}
          </h1>
          <p className="text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
            {t.assessment.subtitle}
          </p>
        </div>
        {onOpenExamMode && !sessionActive && (
          <button
            type="button"
            onClick={() => onOpenExamMode(mode === 'weak' ? undefined : subjectId)}
            className="active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/[0.12] bg-[#070B14] text-xs font-semibold text-[#F8FAFC] hover:border-[#06B6D4]/55 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Timer className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
            <span>{t.exam.title}</span>
          </button>
        )}
      </header>

      {!sessionActive ? (
        <div className="space-y-8">
          <div className="surface-card rounded-2xl p-6 sm:p-7 space-y-6">
            <div className="space-y-2.5">
              <label className="block text-sm font-semibold text-[#F8FAFC]">
                1. {t.assessment.filterMode}
              </label>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {(
                  [
                    { id: 'subject', label: lang === 'ar' ? 'حسب المادة' : 'By Subject' },
                    { id: 'lesson', label: lang === 'ar' ? 'حسب المحاضرة' : 'By Lecture' },
                    { id: 'skill', label: lang === 'ar' ? 'حسب المهارة' : 'By Skill' },
                    {
                      id: 'weak',
                      label:
                        lang === 'ar'
                          ? `المهارات الضعيفة (${weakIds.length})`
                          : `Weak Skills (${weakIds.length})`,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMode(item.id);
                      setDifficultyFilter('all');
                      setSectionFilter(ALL_SECTIONS);
                    }}
                    className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      mode === item.id
                        ? 'btn-primary-tech'
                        : 'border-white/[0.08] bg-[#070B14]/75 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.18]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {mode !== 'weak' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="quiz-subject" className="block text-xs font-medium text-[#94A3B8]">
                    {t.assessment.filterSubject}
                  </label>
                  <select
                    id="quiz-subject"
                    dir="ltr"
                    value={subjectId}
                    onChange={(e) => {
                      setSubjectId(e.target.value);
                      setLessonId('');
                      setSkillId('');
                      setDifficultyFilter('all');
                      setSectionFilter(ALL_SECTIONS);
                    }}
                    className="ltr-isolate w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-[#070B14] text-sm text-[#F8FAFC] focus:border-[#06B6D4] focus:outline-none text-left"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.questionBank.length} Qs)
                      </option>
                    ))}
                  </select>
                </div>

                {mode === 'lesson' && (
                  <div className="space-y-1.5">
                    <label htmlFor="quiz-lesson" className="block text-xs font-medium text-[#94A3B8]">
                      {lang === 'ar' ? 'المحاضرة' : 'Lecture'}
                    </label>
                    <select
                      id="quiz-lesson"
                      dir="ltr"
                      value={resolvedLessonId}
                      onChange={(e) => setLessonId(e.target.value)}
                      className="ltr-isolate w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-[#070B14] text-sm text-[#F8FAFC] focus:border-[#06B6D4] focus:outline-none text-left"
                    >
                      {lessonsForSubject.length === 0 ? (
                        <option value="">
                          {lang === 'ar' ? 'لسه مفيش دروس' : 'No lectures yet'}
                        </option>
                      ) : (
                        lessonsForSubject.map(({ lesson }) => (
                          <option key={lesson.id} value={lesson.id}>
                            {lesson.title}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                )}

                {mode === 'skill' && (
                  <div className="space-y-1.5">
                    <label htmlFor="quiz-skill" className="block text-xs font-medium text-[#94A3B8]">
                      {t.remediation.skillLabel}
                    </label>
                    <select
                      id="quiz-skill"
                      dir="ltr"
                      value={resolvedSkillId}
                      onChange={(e) => setSkillId(e.target.value)}
                      className="ltr-isolate w-full px-3.5 py-2.5 rounded-xl border border-white/[0.1] bg-[#070B14] text-sm text-[#F8FAFC] focus:border-[#06B6D4] focus:outline-none text-left"
                    >
                      {selectedSubject && selectedSubject.skills.length > 0 ? (
                        selectedSubject.skills.map((sk) => (
                          <option key={sk.id} value={sk.id}>
                            {sk.name}
                          </option>
                        ))
                      ) : (
                        <option value="">
                          {lang === 'ar' ? 'مفيش مهارات متاحة لسه' : 'No skills available yet'}
                        </option>
                      )}
                    </select>
                  </div>
                )}
              </div>
            )}

            <SectionPicker
              options={sectionOptions}
              totalCount={afterDifficulty.length}
              value={effectiveSectionFilter}
              onChange={setSectionFilter}
            />

            {mode === 'weak' && weakIds.length === 0 && (
              <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/8 p-4 flex items-center gap-3 text-sm text-[#CBD5E1]">
                <AlertTriangle className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
                <span>{t.assessment.weakQueueEmpty}</span>
              </div>
            )}

            {poolHasDifficulty && (
              <div className="space-y-4 pt-2 border-t border-white/[0.06]">
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#94A3B8]">
                    {t.quiz.orderLabel}
                  </span>
                  <div className="inline-flex flex-wrap gap-2">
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
                        className={`active:scale-[0.97] px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          questionOrder === opt.id
                            ? 'btn-primary-tech'
                            : 'border-white/[0.08] bg-[#070B14]/75 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.18]'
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
                          count: sectionScoped.length,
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
                              : 'border-white/[0.08] bg-[#070B14]/75 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.2]'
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

            {effectiveSectionFilter !== ALL_SECTIONS && previewGenerated.questions.length === 0 && (
              <p role="status" className="text-xs text-[#F59E0B]">
                {t.section.noneInSelection}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/[0.08]">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8] tabular-nums">
                <span>
                  {t.common.questionsCount(previewGenerated.questions.length)} ·{' '}
                  {poolHasDifficulty && questionOrder === 'leveled'
                    ? t.quiz.orderLeveled
                    : t.exam.shuffleLabel}
                </span>
                {savedSessionSummary && (
                  <span className="quiz-resume-banner quiz-resume-text inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#06B6D4]/30 bg-[#06B6D4]/10 text-[11px] font-semibold text-[#67E8F9] font-mono ltr-isolate">
                    {t.quiz.progressBadge(
                      savedSessionSummary.answeredCount,
                      savedSessionSummary.totalCount
                    )}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={previewGenerated.questions.length === 0}
                onClick={startSession}
                className="btn-primary-tech inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>{savedSessionSummary ? t.quiz.continueQuiz : t.assessment.startQuiz}</span>
              </button>
            </div>
          </div>

          {progress.quizHistory.length > 0 && (
            <section
              aria-label={lang === 'ar' ? 'آخر الجلسات' : 'Recent Sessions'}
              className="space-y-3"
            >
              <h2 className="text-base font-bold text-[#F8FAFC]">
                {lang === 'ar' ? 'آخر الجلسات' : 'Recent Sessions'}
              </h2>
              <div className="surface-card rounded-2xl divide-y divide-white/[0.08] overflow-hidden">
                {progress.quizHistory.slice(0, 6).map((session) => (
                  <div
                    key={session.id}
                    className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p
                        dir="ltr"
                        className={`ltr-isolate font-medium text-[#F8FAFC] ${
                          isRTL ? 'text-right' : 'text-left'
                        }`}
                      >
                        {session.label}
                      </p>
                      <p className="text-xs text-[#94A3B8]">
                        {modeLabels[session.mode] ?? session.mode} ·{' '}
                        <span className="ltr-isolate font-mono">
                          {new Date(session.completedAt).toLocaleDateString()}
                        </span>
                      </p>
                    </div>
                    <span
                      className={`ltr-isolate font-mono text-xs font-semibold px-2.5 py-1 rounded-full tabular-nums ${
                        session.scorePercent >= 80
                          ? 'bg-[#10B981]/12 border border-[#10B981]/30 text-[#34D399]'
                          : session.scorePercent >= 50
                          ? 'bg-[#F59E0B]/12 border border-[#F59E0B]/30 text-[#F59E0B]'
                          : 'bg-[#EF4444]/12 border border-[#EF4444]/30 text-[#F87171]'
                      }`}
                    >
                      {session.correct}/{session.total} ({session.scorePercent}%)
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#94A3B8]">
              {t.assessment.activeQuizHeader} ·{' '}
              <strong dir="ltr" className="ltr-isolate text-[#F8FAFC]">
                {sessionLabel}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setSessionActive(false)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.assessment.exitQuiz}</span>
            </button>
          </div>
          <QuizRunner
            questions={(activeDeck ?? previewGenerated).questions}
            subjectId={(activeDeck ?? previewGenerated).subjectId || subjectId}
            mode={mode}
            label={sessionLabel}
            order={questionOrder}
            sessionKey={currentSessionKey}
            progress={progress}
            onUpdateProgress={onUpdateProgress}
            onRecordVaultAnswer={onRecordVaultAnswer}
            onTriggerRemediation={onTriggerRemediation}
            onToast={onToast}
            onCelebrate={onCelebrate}
            onExit={() => {
              setSessionActive(false);
              setActiveDeck(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
