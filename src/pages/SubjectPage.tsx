import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Cpu,
  FileText,
  Play,
  Timer,
} from 'lucide-react';
import { getSubjectById } from '../data/registry';
import { getSkillStatus } from '../engine/assessmentEngine';
import { EmptyContentState } from '../components/EmptyContentState';
import { SubjectSidebar } from '../components/SubjectSidebar';
import { ProgressRing } from '../components/ProgressRing';
import { lessonKey, type StudentProgress } from '../types/progress';
import type { RouteView } from '../engine/router';

interface SubjectPageProps {
  subjectId: string;
  progress: StudentProgress;
  onNavigate: (route: RouteView) => void;
}

export function SubjectPage({ subjectId, progress, onNavigate }: SubjectPageProps) {
  const subject = getSubjectById(subjectId);
  const language = progress.preferences.language;
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (!subject) {
    return (
      <div className="py-12 space-y-6">
        <EmptyContentState
          title="Subject not found"
          description="We couldn't find that course. Return home to browse your active subjects."
          actionLabel="Back to Home"
          onAction={() => onNavigate({ name: 'home' })}
        />
      </div>
    );
  }

  const allLessons = subject.modules.flatMap((m) => m.lessons);
  const completedLessons = allLessons.filter((l) =>
    progress.completedLessonIds.includes(lessonKey(subject.id, l.id))
  ).length;
  const pct =
    allLessons.length > 0 ? Math.round((completedLessons / allLessons.length) * 100) : 0;

  const masteredCount = subject.skills.filter(
    (sk) => getSkillStatus(progress.skillMetrics[sk.id]) === 'mastered'
  ).length;

  return (
    <div className="pb-20 pt-4">
      <div className="flex items-start gap-6">
        {/* Left collapsible module sidebar (3-column IDE layout) */}
        <SubjectSidebar
          subject={subject}
          progress={progress}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onNavigate={onNavigate}
        />

        {/* Center content */}
        <div className="flex-1 min-w-0 space-y-8">
          <div className="surface-card rounded-2xl p-6 sm:p-7 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'home' })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Dashboard</span>
            </button>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {subject.code && (
                <span className="ltr-isolate font-mono font-semibold px-2 py-0.5 rounded-md bg-[#0B0F19] border border-white/[0.08] text-[#CBD5E1]">
                  {subject.code}
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                  subject.status === 'active'
                    ? 'bg-[#10B981]/12 border-[#10B981]/30 text-[#34D399]'
                    : 'bg-white/[0.04] border-white/[0.08] text-[#94A3B8]'
                }`}
              >
                {subject.status === 'active' ? 'Active' : 'Coming Soon'}
              </span>
              <span className="text-[#94A3B8] tabular-nums">
                {subject.modules.length} {subject.modules.length === 1 ? 'module' : 'modules'} ·{' '}
                {allLessons.length} {allLessons.length === 1 ? 'lesson' : 'lessons'}
              </span>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight">
                {subject.title}
              </h1>
              {language === 'bilingual' && subject.titleAr && (
                <p dir="rtl" className="text-base text-[#94A3B8] text-left font-arabic">
                  {subject.titleAr}
                </p>
              )}
              <p className="text-sm text-[#94A3B8] leading-relaxed max-w-2xl">
                {subject.description.replace(/\s*prepared as a modular JSON shell\.?/i, ' — lessons coming soon.')}
              </p>
            </div>

            {(subject.questionBank.length > 0 || subject.id === 'intro-computing-tech') && (
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                {subject.questionBank.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ name: 'assessment', mode: 'subject', subjectId: subject.id })
                      }
                      className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Start Subject Quiz ({subject.questionBank.length} Qs)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'exam', subjectId: subject.id })}
                      className="active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.12] bg-[#0B0F19] text-[#F8FAFC] hover:border-[#3B82F6]/50 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Timer className="w-3.5 h-3.5 text-[#60A5FA]" aria-hidden="true" />
                      <span>Exam Mode</span>
                    </button>
                  </>
                )}

                {subject.id === 'intro-computing-tech' && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'lab', tab: 'converter' })}
                    className="active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#10B981]/35 bg-[#10B981]/12 text-[#34D399] hover:border-[#10B981] transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Computing Tech Lab</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Modules & Lessons */}
          <section aria-label="Course modules" className="space-y-5">
            <h2 className="text-lg font-bold text-[#F8FAFC]">Parts &amp; Modules</h2>

            {subject.modules.length === 0 ? (
              <EmptyContentState
                title={`${subject.title} is coming soon`}
                description="Lessons, worked sheets, and practice quizzes for this course are being prepared."
                actionLabel="Explore Active Subjects"
                onAction={() => onNavigate({ name: 'home' })}
              />
            ) : (
              <div className="space-y-4">
                {[...subject.modules]
                  .sort((a, b) => a.order - b.order)
                  .map((mod, modIdx) => {
                    const modCompleted = mod.lessons.filter((l) =>
                      progress.completedLessonIds.includes(lessonKey(subject.id, l.id))
                    ).length;
                    const modPct =
                      mod.lessons.length > 0
                        ? Math.round((modCompleted / mod.lessons.length) * 100)
                        : 0;

                    return (
                      <div
                        key={mod.id}
                        style={{ '--stagger': modIdx } as React.CSSProperties}
                        className="animate-stagger-item surface-card rounded-2xl overflow-hidden"
                      >
                        <div className="px-6 py-4 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <h3 className="text-base font-bold text-[#F8FAFC]">{mod.title}</h3>
                            {language === 'bilingual' && mod.titleAr && (
                              <p dir="rtl" className="text-xs text-[#94A3B8] text-left font-arabic">
                                {mod.titleAr}
                              </p>
                            )}
                            {mod.description && (
                              <p className="text-xs text-[#94A3B8] pt-0.5">{mod.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="w-20 h-1.5 rounded-full bg-[#0B0F19] overflow-hidden hidden sm:block">
                              <div
                                className="h-full rounded-full bg-[#10B981] progress-glow-green progress-fill-animated"
                                style={{ width: `${modPct}%` }}
                              />
                            </div>
                            <span className="text-xs font-mono text-[#94A3B8] tabular-nums">
                              {modCompleted}/{mod.lessons.length}
                            </span>
                          </div>
                        </div>

                        <div className="p-4 sm:p-5">
                          {mod.lessons.length === 0 ? (
                            <EmptyContentState
                              compact
                              title="Lessons coming soon"
                              description="New lectures and worked examples for this module will appear here."
                            />
                          ) : (
                            <div className="space-y-2">
                              {[...mod.lessons]
                                .sort((a, b) => a.order - b.order)
                                .map((lesson) => {
                                  const key = lessonKey(subject.id, lesson.id);
                                  const isDone = progress.completedLessonIds.includes(key);
                                  const isSaved = progress.bookmarkedLessonIds.includes(key);
                                  return (
                                    <button
                                      key={lesson.id}
                                      type="button"
                                      onClick={() =>
                                        onNavigate({
                                          name: 'lesson',
                                          subjectId: subject.id,
                                          lessonId: lesson.id,
                                        })
                                      }
                                      className="group active:scale-[0.985] w-full text-left px-4 py-3.5 rounded-xl border border-white/[0.06] bg-[#0B0F19]/75 hover:border-[#3B82F6]/45 hover:bg-[#1A2336] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                                    >
                                      <div className="flex items-start gap-3 min-w-0">
                                        {isDone ? (
                                          <CheckCircle2
                                            className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5"
                                            aria-label="Completed"
                                          />
                                        ) : (
                                          <FileText
                                            className="w-5 h-5 text-[#3B82F6] shrink-0 mt-0.5"
                                            aria-hidden="true"
                                          />
                                        )}
                                        <div className="min-w-0 space-y-1">
                                          <p className="text-sm font-semibold text-[#F8FAFC]">
                                            {lesson.title}
                                          </p>
                                          {language === 'bilingual' && lesson.titleAr && (
                                            <p
                                              dir="rtl"
                                              className="text-xs text-[#94A3B8] text-left font-arabic"
                                            >
                                              {lesson.titleAr}
                                            </p>
                                          )}
                                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                                            <span className="capitalize">{lesson.type}</span>
                                            <span aria-hidden="true">·</span>
                                            <span className="inline-flex items-center gap-1 tabular-nums font-mono text-[11px]">
                                              <Clock className="w-3 h-3" aria-hidden="true" />
                                              {lesson.estimatedMinutes}m
                                            </span>
                                            {lesson.errata && lesson.errata.length > 0 && (
                                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-[#F59E0B]">
                                                {lesson.errata.length} errata
                                              </span>
                                            )}
                                            {isSaved && (
                                              <span className="inline-flex items-center gap-1 text-[#60A5FA] text-[11px]">
                                                <Bookmark className="w-3 h-3 fill-current" aria-hidden="true" />
                                                Saved
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#60A5FA] shrink-0">
                                        <span>{isDone ? 'Review' : 'Open'}</span>
                                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-[3px]" aria-hidden="true" />
                                      </span>
                                    </button>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </section>
        </div>

        {/* Right sticky summary & skill mastery panel */}
        <aside className="hidden xl:flex flex-col gap-4 w-72 shrink-0 sticky top-20">
          <div className="surface-card rounded-2xl p-5 flex items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#94A3B8]">Course Progress</p>
              <p className="text-xl font-bold text-[#F8FAFC] tabular-nums">{pct}%</p>
              <p className="text-[11px] text-[#94A3B8] tabular-nums">
                {completedLessons}/{allLessons.length} completed
              </p>
            </div>
            <ProgressRing
              value={pct}
              size={58}
              strokeWidth={5}
              color="#22C55E"
              showValue
            />
          </div>

          {subject.skills.length > 0 && (
            <div className="surface-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#F8FAFC]">
                  Skill Mastery ({masteredCount}/{subject.skills.length})
                </h2>
              </div>
              <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
                {subject.skills.map((skill) => {
                  const metric = progress.skillMetrics[skill.id];
                  const status = getSkillStatus(metric);
                  const ringColor =
                    status === 'mastered'
                      ? '#22C55E'
                      : status === 'needs_review'
                      ? '#F59E0B'
                      : status === 'in_progress'
                      ? '#3B82F6'
                      : '#475569';

                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() =>
                        onNavigate({
                          name: 'assessment',
                          mode: 'skill',
                          subjectId: subject.id,
                          skillId: skill.id,
                        })
                      }
                      className={`w-full text-left rounded-xl border p-2.5 flex items-center gap-3 transition-colors cursor-pointer ${
                        status === 'mastered'
                          ? 'border-[#10B981]/35 bg-[#10B981]/8'
                          : status === 'needs_review'
                          ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10'
                          : 'border-white/[0.06] bg-[#0B0F19]/70 hover:border-[#3B82F6]/40'
                      }`}
                    >
                      <ProgressRing
                        value={metric?.masteryScore ?? 0}
                        size={34}
                        strokeWidth={3.5}
                        color={ringColor}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                          {skill.name}
                        </p>
                        <p className="text-[10px] text-[#94A3B8] truncate">
                          {status === 'mastered'
                            ? 'Mastered'
                            : status === 'needs_review'
                            ? 'Needs review'
                            : status === 'in_progress'
                            ? 'In progress'
                            : 'Not started'}
                        </p>
                      </div>
                      {status === 'needs_review' && (
                        <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile / Tablet Skill Mastery Grid (shown below xl where right panel hides) */}
      {subject.skills.length > 0 && (
        <section aria-label="Skill mastery tracker" className="xl:hidden mt-8 space-y-3">
          <h2 className="text-base font-bold text-[#F8FAFC]">
            Skill Mastery Map ({masteredCount}/{subject.skills.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {subject.skills.map((skill) => {
              const metric = progress.skillMetrics[skill.id];
              const status = getSkillStatus(metric);
              const ringColor =
                status === 'mastered'
                  ? '#22C55E'
                  : status === 'needs_review'
                  ? '#F59E0B'
                  : status === 'in_progress'
                  ? '#3B82F6'
                  : '#475569';
              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() =>
                    onNavigate({
                      name: 'assessment',
                      mode: 'skill',
                      subjectId: subject.id,
                      skillId: skill.id,
                    })
                  }
                  className={`text-left rounded-xl border p-3.5 flex items-center gap-3 transition-colors cursor-pointer ${
                    status === 'mastered'
                      ? 'border-[#22C55E]/40 bg-[#22C55E]/10'
                      : status === 'needs_review'
                      ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10'
                      : 'surface-card hover:border-[#3B82F6]/45'
                  }`}
                >
                  <ProgressRing
                    value={metric?.masteryScore ?? 0}
                    size={38}
                    strokeWidth={4}
                    color={ringColor}
                    showValue
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#F8FAFC] truncate">{skill.name}</p>
                    <p className="text-[11px] text-[#94A3B8] truncate">
                      {status === 'mastered'
                        ? 'Mastered'
                        : status === 'needs_review'
                        ? 'Needs review'
                        : status === 'in_progress'
                        ? 'In progress'
                        : 'Practice topic'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
