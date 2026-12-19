import { useMemo, useState } from 'react';
import { AlertTriangle, Play, RotateCcw, Timer } from 'lucide-react';
import { getAllSubjects, getOrderedLessons } from '../data/registry';
import {
  getWeakSkillIds,
  selectQuizQuestions,
  type ShuffledQuestion,
} from '../engine/assessmentEngine';
import { QuizRunner } from '../components/QuizRunner';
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
  onTriggerRemediation: (subjectId: string, skillId: string, consecutiveWrong: number) => void;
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
  const [sessionActive, setSessionActive] = useState<boolean>(
    Boolean(initialMode && (initialMode === 'weak' || initialSkillId || initialLessonId || initialSubjectId))
  );

  const weakIds = getWeakSkillIds(progress);
  const weakKey = weakIds.slice().sort().join('|');
  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const lessonsForSubject = useMemo(
    () => (selectedSubject ? getOrderedLessons(selectedSubject) : []),
    [selectedSubject]
  );

  const resolvedSkillId = skillId || selectedSubject?.skills[0]?.id || '';
  const resolvedLessonId = lessonId || lessonsForSubject[0]?.lesson.id || '';

  // Preview pool count without reshuffling on every answer/sound toggle
  const previewGenerated = useMemo(() => {
    void weakKey;
    return selectQuizQuestions(subjects, progress, {
      mode,
      subjectId: mode === 'weak' ? undefined : subjectId,
      lessonId: mode === 'lesson' ? resolvedLessonId : undefined,
      skillId: mode === 'skill' ? resolvedSkillId : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjects, mode, subjectId, resolvedLessonId, resolvedSkillId, weakKey]);

  // Freeze the active quiz deck once started so mid-quiz progress updates NEVER reset it
  const [activeDeck, setActiveDeck] = useState<{
    subjectId: string;
    questions: ShuffledQuestion[];
  } | null>(() =>
    sessionActive && previewGenerated.questions.length > 0 ? previewGenerated : null
  );

  const startSession = () => {
    const fresh = selectQuizQuestions(subjects, progress, {
      mode,
      subjectId: mode === 'weak' ? undefined : subjectId,
      lessonId: mode === 'lesson' ? resolvedLessonId : undefined,
      skillId: mode === 'skill' ? resolvedSkillId : undefined,
    });
    setActiveDeck(fresh);
    setSessionActive(true);
  };

  const sessionLabel = useMemo(() => {
    if (mode === 'weak') return 'Weak Skills Review';
    if (mode === 'skill') {
      const sk = selectedSubject?.skills.find((x) => x.id === resolvedSkillId);
      return sk ? sk.name : 'Topic Practice';
    }
    if (mode === 'lesson') {
      const l = lessonsForSubject.find((x) => x.lesson.id === resolvedLessonId);
      return l ? l.lesson.title : 'Lesson Quiz';
    }
    return selectedSubject?.title ?? 'Subject Quiz';
  }, [mode, resolvedSkillId, resolvedLessonId, lessonsForSubject, selectedSubject]);

  return (
    <div className="space-y-8 pb-20 pt-4 max-w-4xl mx-auto">
      <header className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight">
            Smart Assessment Center
          </h1>
          <p className="text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
            Shuffled questions and answer choices every round. Missing the same concept twice in a row triggers a calm review checkpoint with a simplified explanation and a focused mini-quiz.
          </p>
        </div>
        {onOpenExamMode && !sessionActive && (
          <button
            type="button"
            onClick={() => onOpenExamMode(mode === 'weak' ? undefined : subjectId)}
            className="active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/[0.12] bg-[#0B0F19] text-xs font-semibold text-[#F8FAFC] hover:border-[#3B82F6]/55 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Timer className="w-4 h-4 text-[#60A5FA]" aria-hidden="true" />
            <span>Exam Mode</span>
          </button>
        )}
      </header>

      {!sessionActive ? (
        <div className="space-y-8">
          <div className="surface-card rounded-2xl p-6 sm:p-7 space-y-6">
            <div className="space-y-2.5">
              <label className="block text-sm font-semibold text-[#F8FAFC]">
                1. Choose Quiz Focus
              </label>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {(
                  [
                    { id: 'subject', label: 'By Subject' },
                    { id: 'lesson', label: 'By Lecture' },
                    { id: 'skill', label: 'By Specific Skill' },
                    { id: 'weak', label: `Weak Skills (${weakIds.length})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id)}
                    className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      mode === item.id
                        ? 'btn-primary-tech'
                        : 'border-slate-400/15 bg-[#101827]/75 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-slate-400/30'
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
                    Subject
                  </label>
                  <select
                    id="quiz-subject"
                    value={subjectId}
                    onChange={(e) => {
                      setSubjectId(e.target.value);
                      setLessonId('');
                      setSkillId('');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-400/20 bg-[#101827] text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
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
                      Lecture / Starter Lesson
                    </label>
                    <select
                      id="quiz-lesson"
                      value={resolvedLessonId}
                      onChange={(e) => setLessonId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-400/20 bg-[#101827] text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                    >
                      {lessonsForSubject.length === 0 ? (
                        <option value="">No lessons added yet</option>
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
                      Topic / Skill
                    </label>
                    <select
                      id="quiz-skill"
                      value={resolvedSkillId}
                      onChange={(e) => setSkillId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/[0.08] bg-[#0B0F19] text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
                    >
                      {selectedSubject && selectedSubject.skills.length > 0 ? (
                        selectedSubject.skills.map((sk) => (
                          <option key={sk.id} value={sk.id}>
                            {sk.name}
                          </option>
                        ))
                      ) : (
                        <option value="">No topics available yet</option>
                      )}
                    </select>
                  </div>
                )}
              </div>
            )}

            {mode === 'weak' && weakIds.length === 0 && (
              <div className="rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/8 p-4 flex items-center gap-3 text-sm text-[#CBD5E1]">
                <AlertTriangle className="w-4 h-4 text-[#22C55E] shrink-0" aria-hidden="true" />
                <span>
                  No weak skills are currently flagged. Answer incorrectly twice in a row on the same skill to see the interactive checkpoint in action.
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-400/12">
              <p className="text-xs text-[#94A3B8] tabular-nums">
                {previewGenerated.questions.length}{' '}
                {previewGenerated.questions.length === 1 ? 'question' : 'questions'} ready · Shuffled order &amp; options
              </p>
              <button
                type="button"
                disabled={previewGenerated.questions.length === 0}
                onClick={startSession}
                className="btn-primary-tech inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Start Shuffled Quiz</span>
              </button>
            </div>
          </div>

          {progress.quizHistory.length > 0 && (
            <section aria-label="Recent quiz history" className="space-y-3">
              <h2 className="text-base font-bold text-[#F8FAFC]">Recent Sessions</h2>
              <div className="surface-card rounded-2xl divide-y divide-slate-400/12 overflow-hidden">
                {progress.quizHistory.slice(0, 6).map((session) => (
                  <div
                    key={session.id}
                    className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#F8FAFC]">{session.label}</p>
                      <p className="text-xs text-[#94A3B8] capitalize">
                        {session.mode} · {new Date(session.completedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-xs font-semibold px-2.5 py-1 rounded-full tabular-nums ${
                        session.scorePercent >= 80
                          ? 'bg-[#22C55E]/12 border border-[#22C55E]/30 text-[#4ADE80]'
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
              Active Session · <strong className="text-[#F8FAFC]">{sessionLabel}</strong>
            </span>
            <button
              type="button"
              onClick={() => setSessionActive(false)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Change Quiz Setup</span>
            </button>
          </div>
          <QuizRunner
            questions={(activeDeck ?? previewGenerated).questions}
            subjectId={(activeDeck ?? previewGenerated).subjectId || subjectId}
            mode={mode}
            label={sessionLabel}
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
