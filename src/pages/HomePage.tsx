import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Code2,
  Cpu,
  Flame,
  GraduationCap,
  Play,
  Search,
  Sigma,
  BookOpen,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  getAllSubjects,
  getOrderedLessons,
  getSubjectById,
} from '../data/registry';
import { DashboardStrip } from '../components/DashboardStrip';
import { ProgressRing } from '../components/ProgressRing';
import { CreatorModal } from '../components/CreatorModal';
import { handleCardSpotlight } from '../utils/spotlight';
import { lessonKey, type StudentProgress } from '../types/progress';
import type { RouteView } from '../engine/router';

interface HomePageProps {
  progress: StudentProgress;
  vaultCount?: number;
  onNavigate: (route: RouteView) => void;
  onOpenCommandPalette: () => void;
  onOpenSkillRemediation: (subjectId: string, skillId: string) => void;
  onToast?: (message: string, variant?: 'success' | 'info' | 'warning') => void;
}

function getSubjectIcon(subjectId: string, isActive: boolean) {
  if (subjectId === 'computer-programming-1') {
    return {
      icon: Code2,
      box: 'bg-[#3B82F6]/12 border-[#3B82F6]/22 text-[#60A5FA]',
    };
  }
  if (subjectId === 'intro-computing-tech') {
    return {
      icon: Cpu,
      box: 'bg-[#10B981]/12 border-[#10B981]/22 text-[#34D399]',
    };
  }
  if (subjectId === 'calculus') {
    return {
      icon: Sigma,
      box: isActive
        ? 'bg-[#3B82F6]/12 border-[#3B82F6]/22 text-[#60A5FA]'
        : 'bg-white/[0.04] border-white/[0.08] text-[#94A3B8]',
    };
  }
  if (subjectId === 'physics') {
    return {
      icon: Flame,
      box: isActive
        ? 'bg-[#F59E0B]/12 border-[#F59E0B]/22 text-[#FBBF24]'
        : 'bg-white/[0.04] border-white/[0.08] text-[#94A3B8]',
    };
  }
  return {
    icon: BookOpen,
    box: 'bg-white/[0.04] border-white/[0.08] text-[#94A3B8]',
  };
}

function cleanStudentDescription(text: string): string {
  return text.replace(/\s*prepared as a modular JSON shell\.?/i, ' — lessons coming soon.');
}

export function HomePage({
  progress,
  vaultCount = 0,
  onNavigate,
  onOpenCommandPalette,
  onOpenSkillRemediation,
  onToast,
}: HomePageProps) {
  const subjects = getAllSubjects();
  const language = progress.preferences.language;
  const [creatorOpen, setCreatorOpen] = useState(false);

  const firstActiveEntry = useMemo(() => {
    for (const s of subjects) {
      if (s.status === 'active') {
        const ordered = getOrderedLessons(s);
        if (ordered.length > 0) {
          return { subject: s, lesson: ordered[0].lesson };
        }
      }
    }
    return null;
  }, [subjects]);

  const resumeTarget = useMemo(() => {
    if (progress.lastLesson) {
      const sub = getSubjectById(progress.lastLesson.subjectId);
      if (sub) {
        const ordered = getOrderedLessons(sub);
        const match = ordered.find((o) => o.lesson.id === progress.lastLesson!.lessonId);
        if (match) {
          const done = ordered.filter(({ lesson }) =>
            progress.completedLessonIds.includes(lessonKey(sub.id, lesson.id))
          ).length;
          return {
            isResume: true,
            subject: sub,
            lesson: match.lesson,
            doneCount: done,
            totalCount: ordered.length,
            pct: ordered.length > 0 ? Math.round((done / ordered.length) * 100) : 0,
          };
        }
      }
    }

    if (firstActiveEntry) {
      const ordered = getOrderedLessons(firstActiveEntry.subject);
      const done = ordered.filter(({ lesson }) =>
        progress.completedLessonIds.includes(lessonKey(firstActiveEntry.subject.id, lesson.id))
      ).length;
      return {
        isResume: false,
        subject: firstActiveEntry.subject,
        lesson: firstActiveEntry.lesson,
        doneCount: done,
        totalCount: ordered.length,
        pct: ordered.length > 0 ? Math.round((done / ordered.length) * 100) : 0,
      };
    }

    return null;
  }, [progress.lastLesson, progress.completedLessonIds, firstActiveEntry]);

  const handlePrimaryStart = () => {
    if (progress.preferences.studyMode === 'explore') {
      onNavigate({ name: 'explore' });
      return;
    }
    if (resumeTarget) {
      onNavigate({
        name: 'lesson',
        subjectId: resumeTarget.subject.id,
        lessonId: resumeTarget.lesson.id,
      });
    } else {
      onNavigate({ name: 'subject', subjectId: 'computer-programming-1' });
    }
  };

  return (
    <div className="space-y-6 sm:space-y-7 pb-16 pt-2 sm:pt-4">
      {/* Compact Hero + Continue Card */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        {/* Hero Card */}
        <div
          onMouseMove={handleCardSpotlight}
          className="md:col-span-7 surface-card spotlight-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5 relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-16 w-64 h-64 rounded-full bg-[#3B82F6]/12 blur-3xl"
          />

          <div className="relative space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#3B82F6]/12 border border-[#3B82F6]/25 text-[#60A5FA]">
                <GraduationCap className="w-3 h-3" aria-hidden="true" />
                Term 1 Finals
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold text-[#F8FAFC] leading-[1.15] tracking-[-0.025em] balance-text">
                Survive Term 1 Finals — one place, zero noise.
              </h1>
              <p className="text-sm text-[#94A3B8] leading-relaxed max-w-xl">
                Lecture breakdowns, sheet solutions, and quick practice built specifically for SIM first-year finals.
              </p>
              {language === 'bilingual' && (
                <p
                  dir="rtl"
                  className="text-xs sm:text-sm text-[#94A3B8] text-left font-arabic leading-relaxed"
                >
                  مكان واحد متجمع فيه شرح المحاضرات، حلول الشيتات، وتدريبات سريعة عشان تلم الفاينل من غير تشتيت.
                </p>
              )}
            </div>
          </div>

          <div className="relative flex flex-wrap items-center gap-2.5 pt-0.5">
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="btn-primary-tech btn-shimmer active:scale-[0.97] inline-flex items-center gap-2 px-4.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
              <span>
                {progress.preferences.studyMode === 'explore'
                  ? 'Open Explore'
                  : 'Start Learning'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="active:scale-[0.97] inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium border border-white/[0.09] bg-[#0B0F19]/80 text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#3B82F6]/40 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
              <span>Quick Search</span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-[#131A29] border border-white/[0.08] text-[10px] font-mono text-[#94A3B8]">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setCreatorOpen(true)}
              className="sparkles-btn active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium border border-white/[0.07] bg-white/[0.025] text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#3B82F6]/35 hover:bg-[#3B82F6]/10 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="sparkles-icon w-3.5 h-3.5 text-[#60A5FA] shrink-0" aria-hidden="true" />
              <span>Who made this peak?</span>
            </button>
          </div>
        </div>

        {/* Continue Where You Left Off Card (tightened vertical rhythm) */}
        <div
          onMouseMove={handleCardSpotlight}
          className="md:col-span-5 surface-card spotlight-card rounded-2xl p-6 sm:p-7 flex flex-col justify-center gap-5 relative overflow-hidden"
        >
          <div className="relative flex items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3B82F6]">
                {resumeTarget?.isResume ? 'Continue Studying' : 'Start Here'}
              </p>
              <h2 className="text-base sm:text-lg font-bold text-[#F8FAFC] leading-snug line-clamp-2">
                {resumeTarget?.lesson.title ?? 'Explore SIM Curriculum'}
              </h2>
              {resumeTarget && (
                <p className="text-xs text-[#94A3B8] truncate">
                  {resumeTarget.subject.title}
                </p>
              )}
            </div>
            {resumeTarget && (
              <ProgressRing
                value={resumeTarget.pct}
                size={46}
                strokeWidth={4}
                color={resumeTarget.pct >= 100 ? '#10B981' : '#3B82F6'}
                trackColor="rgba(255,255,255,0.08)"
                showValue
                label={`${resumeTarget.pct}% subject progress`}
              />
            )}
          </div>

          {resumeTarget && (
            <div className="relative rounded-xl border border-white/[0.06] bg-[#0B0F19]/55 p-4 space-y-3.5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {resumeTarget.lesson.estimatedMinutes} min read
                  </span>
                  <span className="font-mono text-[#F8FAFC] tabular-nums">
                    {resumeTarget.doneCount}/{resumeTarget.totalCount} done
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#131A29] overflow-hidden">
                  <div
                    className={`h-full rounded-full progress-fill-animated ${
                      resumeTarget.pct >= 100
                        ? 'bg-[#10B981] progress-glow-green'
                        : 'bg-[#3B82F6] progress-glow-blue'
                    }`}
                    style={{ width: `${resumeTarget.pct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      name: 'lesson',
                      subjectId: resumeTarget.subject.id,
                      lessonId: resumeTarget.lesson.id,
                    })
                  }
                  className="group/open active:scale-[0.97] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#131A29] border border-white/[0.09] text-[#F8FAFC] hover:border-[#3B82F6]/45 hover:bg-[#192338] transition-all cursor-pointer"
                >
                  <span>{resumeTarget.isResume ? 'Resume Lesson' : 'Open Lesson'}</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform duration-150 group-hover/open:translate-x-[3px]"
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      name: 'subject',
                      subjectId: resumeTarget.subject.id,
                    })
                  }
                  className="active:scale-[0.97] px-3.5 py-2 rounded-lg text-xs font-medium border border-white/[0.07] bg-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.16] transition-all cursor-pointer whitespace-nowrap"
                >
                  Syllabus
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Compact Single Horizontal Stats Strip */}
      <DashboardStrip
        progress={progress}
        vaultCount={vaultCount}
        onOpenSkillRemediation={onOpenSkillRemediation}
        onStartWeakQuiz={() => onNavigate({ name: 'assessment', mode: 'weak' })}
        onOpenMistakeVault={() => onNavigate({ name: 'mistakes' })}
        onOpenExamMode={() => onNavigate({ name: 'exam' })}
      />

      {/* First-Year Subjects Grid (Visible immediately without excessive scrolling) */}
      <section id="subjects-section" aria-label="SIM subjects" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#F8FAFC] tracking-tight">
              First-Year Subjects
            </h2>
            <p className="text-sm text-[#94A3B8] mt-0.5">
              Your first-year courses, structured for fast exam prep.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'explore' })}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3B82F6] hover:text-[#60A5FA] transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Formulas &amp; Errata</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subjects.map((subject, idx) => {
            const orderedLessons = getOrderedLessons(subject);
            const totalLessons = orderedLessons.length;
            const completedLessons = orderedLessons.filter(({ lesson }) =>
              progress.completedLessonIds.includes(lessonKey(subject.id, lesson.id))
            ).length;
            const pct =
              totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
            const isActive = subject.status === 'active';
            const hasQuestions = subject.questionBank.length > 0;
            const { icon: SubjectIcon, box: iconBoxClass } = getSubjectIcon(subject.id, isActive);

            const metaParts: string[] = [];
            if (subject.modules.length > 0) {
              metaParts.push(
                `${subject.modules.length} ${subject.modules.length === 1 ? 'Module' : 'Modules'}`
              );
            }
            if (subject.skills.length > 0) {
              metaParts.push(
                `${subject.skills.length} ${subject.skills.length === 1 ? 'Skill' : 'Skills'}`
              );
            }

            if (!isActive) {
              return (
                <article
                  key={subject.id}
                  onMouseMove={handleCardSpotlight}
                  onClick={() => onNavigate({ name: 'subject', subjectId: subject.id })}
                  style={{ '--stagger': idx } as React.CSSProperties}
                  className="group animate-stagger-item spotlight-card rounded-2xl border border-dashed border-white/[0.11] bg-[#0E1422] p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all hover:border-white/[0.2] hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconBoxClass}`}
                      >
                        <SubjectIcon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {subject.code && (
                          <span className="ltr-isolate font-mono text-[11px] px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.07] text-[#94A3B8]">
                            {subject.code}
                          </span>
                        )}
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.07] text-[#94A3B8]">
                          Coming Soon
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-base sm:text-lg font-bold text-[#E2E8F0] leading-snug">
                        {subject.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed line-clamp-2">
                        {cleanStudentDescription(subject.description)}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-white/[0.06] flex items-center justify-between gap-3">
                    <span className="text-xs text-[#94A3B8]">Lessons being prepared</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate({ name: 'subject', subjectId: subject.id });
                      }}
                      className="active:scale-[0.97] inline-flex items-center gap-1 text-xs font-medium text-[#94A3B8] group-hover:text-[#F8FAFC] transition-all cursor-pointer"
                    >
                      <span>Preview</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-[3px]"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </article>
              );
            }

            return (
              <article
                key={subject.id}
                onMouseMove={handleCardSpotlight}
                onClick={() => onNavigate({ name: 'subject', subjectId: subject.id })}
                style={{ '--stagger': idx } as React.CSSProperties}
                className="group animate-stagger-item surface-card-interactive spotlight-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 cursor-pointer"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${iconBoxClass}`}
                    >
                      <SubjectIcon className="w-5 h-5" aria-hidden="true" />
                    </span>

                    {/* Max 2 subtle badges per card */}
                    <div className="flex items-center gap-2 shrink-0">
                      {subject.code && (
                        <span className="ltr-isolate font-mono text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#0B0F19] border border-white/[0.08] text-[#94A3B8]">
                          {subject.code}
                        </span>
                      )}
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#10B981]/12 border border-[#10B981]/25 text-[#34D399]">
                        Active
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-base sm:text-lg font-bold text-[#F8FAFC] leading-snug">
                      {subject.title}
                    </h3>
                    {metaParts.length > 0 && (
                      <p className="text-xs text-[#94A3B8] font-medium">
                        {metaParts.join(' · ')}
                      </p>
                    )}
                    <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed line-clamp-2 pt-0.5">
                      {subject.description}
                    </p>
                  </div>
                </div>

                {/* Sleek bottom footer row: slim progress bar + % | Quiz | Continue → */}
                <div className="pt-3.5 border-t border-white/[0.06] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-1 max-w-[160px] min-w-[70px]">
                    <div className="flex-1 h-1.5 rounded-full bg-[#0B0F19] overflow-hidden">
                      <div
                        className={`h-full rounded-full progress-fill-animated ${
                          pct > 0 ? 'bg-[#10B981] progress-glow-green' : 'bg-[#10B981]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono text-[#94A3B8] tabular-nums shrink-0">
                      {pct}%
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!hasQuestions}
                      title={
                        hasQuestions
                          ? `Quick shuffled quiz (${subject.questionBank.length} questions)`
                          : 'No quiz questions added yet'
                      }
                      aria-label={
                        hasQuestions
                          ? `Start ${subject.title} quiz`
                          : `${subject.title} quiz coming soon`
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!hasQuestions) {
                          onToast?.('Quiz questions for this subject are coming soon.', 'info');
                          return;
                        }
                        onNavigate({
                          name: 'assessment',
                          mode: 'subject',
                          subjectId: subject.id,
                        });
                      }}
                      className={`active:scale-[0.97] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap shrink-0 ${
                        hasQuestions
                          ? 'border-[#3B82F6]/30 bg-[#3B82F6]/10 text-[#93C5FD] hover:border-[#10B981]/50 hover:bg-[#10B981]/12 hover:text-[#6EE7B7] hover:shadow-[0_0_16px_-4px_rgba(16,185,129,0.45)] cursor-pointer'
                          : 'border-white/[0.06] bg-white/[0.02] text-[#64748B] opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Quiz</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate({ name: 'subject', subjectId: subject.id });
                      }}
                      className="active:scale-[0.97] inline-flex items-center gap-1 text-xs font-semibold text-[#CBD5E1] group-hover:text-[#3B82F6] transition-all whitespace-nowrap shrink-0 cursor-pointer pl-1"
                    >
                      <span>Continue</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-[3px]"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <CreatorModal open={creatorOpen} onClose={() => setCreatorOpen(false)} />
    </div>
  );
}
