import { useEffect, useState } from 'react';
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
import {
  getGroupForChildSubjectId,
  getGroupForLegacySubjectId,
} from '../data/subjectGroups';
import { getSkillStatus } from '../engine/assessmentEngine';
import { EmptyContentState } from '../components/EmptyContentState';
import { SubjectSidebar } from '../components/SubjectSidebar';
import { ProgressRing } from '../components/ProgressRing';
import { useLanguage } from '../i18n/LanguageContext';
import { lessonKey, type StudentProgress } from '../types/progress';
import type { RouteView } from '../engine/router';

interface SubjectPageProps {
  subjectId: string;
  progress: StudentProgress;
  onNavigate: (route: RouteView) => void;
}

export function SubjectPage({ subjectId, progress, onNavigate }: SubjectPageProps) {
  const { isRTL, t } = useLanguage();
  const legacyGroup = getGroupForLegacySubjectId(subjectId);
  const parentGroup = getGroupForChildSubjectId(subjectId);
  const subject = getSubjectById(subjectId);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (legacyGroup) {
      onNavigate({ name: 'group', groupId: legacyGroup.id });
    }
  }, [legacyGroup, onNavigate]);

  if (legacyGroup) {
    return null;
  }

  if (!subject) {
    return (
      <div className="py-12 space-y-6">
        <EmptyContentState
          title={t.emptyState.defaultTitle}
          description={t.emptyState.defaultDesc}
          actionLabel={t.common.backToHome}
          onAction={() => onNavigate({ name: 'home' })}
        />
      </div>
    );
  }

  const allLessons = subject.modules.flatMap((m) => m.lessons);
  const displayTitle = isRTL && subject.titleAr ? subject.titleAr : subject.title;
  const secondaryTitle = isRTL ? (subject.titleAr ? subject.title : null) : subject.titleAr;
  const displayDesc =
    isRTL && subject.descriptionAr ? subject.descriptionAr : subject.description;
  const completedLessons = allLessons.filter((l) =>
    progress.completedLessonIds.includes(lessonKey(subject.id, l.id))
  ).length;
  const pct =
    allLessons.length > 0 ? Math.round((completedLessons / allLessons.length) * 100) : 0;

  const masteredCount = subject.skills.filter(
    (sk) => getSkillStatus(progress.skillMetrics[sk.id]) === 'mastered'
  ).length;

  const skillStatusLabel = (status: string) => {
    if (status === 'mastered') return t.explore.statusMastered;
    if (status === 'needs_review') return t.explore.statusWeak;
    if (status === 'in_progress') return t.explore.statusLearning;
    return t.explore.statusNew;
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="pb-20 pt-4">
      <div className="flex items-start gap-6">
        <SubjectSidebar
          subject={subject}
          progress={progress}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onNavigate={onNavigate}
        />

        <div className="flex-1 min-w-0 space-y-8">
          <div className="surface-card rounded-2xl p-6 sm:p-7 space-y-4">
            <button
              type="button"
              onClick={() =>
                parentGroup
                  ? onNavigate({ name: 'group', groupId: parentGroup.id })
                  : onNavigate({ name: 'home' })
              }
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
              <span>
                {parentGroup
                  ? t.branches.backToGroup(isRTL ? parentGroup.titleAr : parentGroup.title)
                  : t.common.backToHome}
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {subject.code && (
                <span
                  dir="ltr"
                  className="ltr-isolate font-mono font-semibold px-2 py-0.5 rounded-md bg-[#070B14] border border-white/[0.08] text-[#CBD5E1]"
                >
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
                {subject.status === 'active' ? t.home.active : t.common.comingSoon}
              </span>
              <span className="text-[#94A3B8] tabular-nums">
                {t.common.lessonsCount(allLessons.length)}
              </span>
            </div>

            <div className="space-y-1.5">
              <h1
                dir={isRTL ? 'rtl' : 'ltr'}
                className={`font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight ${
                  isRTL ? 'text-right' : 'text-left ltr-isolate'
                }`}
              >
                {displayTitle}
              </h1>
              {secondaryTitle && (
                <p
                  dir={isRTL ? 'ltr' : 'rtl'}
                  className={`text-base text-[#94A3B8] ${
                    isRTL ? 'text-right ltr-isolate' : 'text-left'
                  }`}
                >
                  {secondaryTitle}
                </p>
              )}
              <p
                dir={isRTL ? 'rtl' : 'ltr'}
                className={`text-sm text-[#94A3B8] leading-relaxed max-w-2xl ${
                  isRTL ? 'text-right' : 'text-left'
                }`}
              >
                {displayDesc.replace(
                  /\s*prepared as a modular JSON shell\.?/i,
                  '.'
                )}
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
                      <span>
                        {t.subject.takeSubjectQuiz} ({t.common.questionsCount(subject.questionBank.length)})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'exam', subjectId: subject.id })}
                      className="active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.12] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/50 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Timer className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
                      <span>{t.subject.openExamMode}</span>
                    </button>
                  </>
                )}

                {subject.id === 'intro-computing-tech' && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'lab', tab: 'converter' })}
                    className="active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#10B981]/35 bg-[#10B981]/12 text-[#34D399] hover:border-[#10B981] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.subject.openLab}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <section aria-label={t.subject.lecturesSection} className="space-y-5">
            <h2 className="text-lg font-bold text-[#F8FAFC]">{t.subject.lecturesSection}</h2>

            {subject.modules.length === 0 ? (
              <EmptyContentState
                title={t.subject.comingSoonTitle}
                description={t.subject.comingSoonDesc}
                actionLabel={t.common.backToHome}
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
                            <h3
                              dir="ltr"
                              className={`ltr-isolate text-base font-bold text-[#F8FAFC] ${
                                isRTL ? 'text-right' : 'text-left'
                              }`}
                            >
                              {mod.title}
                            </h3>
                            {mod.titleAr && (
                              <p dir="rtl" className={`text-xs text-[#94A3B8] ${isRTL ? 'text-right' : 'text-left'}`}>
                                {mod.titleAr}
                              </p>
                            )}
                            {mod.description && (
                              <p dir="auto" className="text-xs text-[#94A3B8] pt-0.5">
                                {mod.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="w-20 h-1.5 rounded-full bg-[#070B14] overflow-hidden hidden sm:block">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#06B6D4] to-[#10B981] progress-fill-animated"
                                style={{ width: `${modPct}%` }}
                              />
                            </div>
                            <span dir="ltr" className="ltr-isolate text-xs font-mono text-[#94A3B8] tabular-nums">
                              {modCompleted}/{mod.lessons.length}
                            </span>
                          </div>
                        </div>

                        <div className="p-4 sm:p-5">
                          {mod.lessons.length === 0 ? (
                            <EmptyContentState
                              compact
                              title={t.common.comingSoon}
                              description={t.subject.comingSoonDesc}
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
                                      className={`group active:scale-[0.985] w-full ${
                                        isRTL ? 'text-right' : 'text-left'
                                      } px-4 py-3.5 rounded-xl border border-white/[0.06] bg-[#070B14]/75 hover:border-[#06B6D4]/45 hover:bg-[#141D2F] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer`}
                                    >
                                      <div className="flex items-start gap-3 min-w-0">
                                        {isDone ? (
                                          <CheckCircle2
                                            className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5"
                                            aria-label={t.subject.completed}
                                          />
                                        ) : (
                                          <FileText
                                            className="w-5 h-5 text-[#22D3EE] shrink-0 mt-0.5"
                                            aria-hidden="true"
                                          />
                                        )}
                                        <div className="min-w-0 space-y-1">
                                          <p
                                            dir="ltr"
                                            className={`ltr-isolate text-sm font-semibold text-[#F8FAFC] ${
                                              isRTL ? 'text-right' : 'text-left'
                                            }`}
                                          >
                                            {lesson.title}
                                          </p>
                                          {lesson.titleAr && (
                                            <p dir="rtl" className={`text-xs text-[#94A3B8] ${isRTL ? 'text-right' : 'text-left'}`}>
                                              {lesson.titleAr}
                                            </p>
                                          )}
                                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                                            <span className="inline-flex items-center gap-1 tabular-nums">
                                              <Clock className="w-3 h-3" aria-hidden="true" />
                                              <span>{t.common.minutesShort(lesson.estimatedMinutes)}</span>
                                            </span>
                                            {lesson.errata && lesson.errata.length > 0 && (
                                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-[#F59E0B]">
                                                {t.subject.hasErrata} ({lesson.errata.length})
                                              </span>
                                            )}
                                            {isSaved && (
                                              <span className="inline-flex items-center gap-1 text-[#22D3EE] text-[11px]">
                                                <Bookmark className="w-3 h-3 fill-current" aria-hidden="true" />
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE] shrink-0">
                                        <span>{isDone ? t.subject.completed : t.explore.openLesson}</span>
                                        <ArrowRight
                                          className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-150 group-hover:translate-x-[3px] rtl:group-hover:-translate-x-[3px]"
                                          aria-hidden="true"
                                        />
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

        <aside className="hidden xl:flex flex-col gap-4 w-72 shrink-0 sticky top-20">
          <div className="surface-card rounded-2xl p-5 flex items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#94A3B8]">{t.subject.courseProgress}</p>
              <p dir="ltr" className={`ltr-isolate font-mono text-xl font-bold text-[#F8FAFC] tabular-nums ${isRTL ? 'text-right' : 'text-left'}`}>
                {pct}%
              </p>
              <p className="text-[11px] text-[#94A3B8] tabular-nums inline-flex items-center gap-1.5">
                <span dir="ltr" className="font-mono ltr-isolate">
                  {completedLessons} / {allLessons.length}
                </span>
                <span>{isRTL ? 'مكتمل' : 'completed'}</span>
              </p>
            </div>
            <ProgressRing
              value={pct}
              size={58}
              strokeWidth={5}
              color="#10B981"
              showValue
            />
          </div>

          {subject.skills.length > 0 && (
            <div className="surface-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#F8FAFC]">
                  {t.subject.skillsSection}{' '}
                  <span dir="ltr" className="font-mono ltr-isolate text-[#94A3B8]">
                    ({masteredCount}/{subject.skills.length})
                  </span>
                </h2>
              </div>
              <div className="space-y-2 max-h-[55vh] overflow-y-auto pe-1">
                {subject.skills.map((skill) => {
                  const metric = progress.skillMetrics[skill.id];
                  const status = getSkillStatus(metric);
                  const ringColor =
                    status === 'mastered'
                      ? '#10B981'
                      : status === 'needs_review'
                      ? '#F59E0B'
                      : status === 'in_progress'
                      ? '#06B6D4'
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
                      className={`w-full ${isRTL ? 'text-right' : 'text-left'} rounded-xl border p-2.5 flex items-center gap-3 transition-colors cursor-pointer ${
                        status === 'mastered'
                          ? 'border-[#10B981]/35 bg-[#10B981]/8'
                          : status === 'needs_review'
                          ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10'
                          : 'border-white/[0.06] bg-[#070B14]/70 hover:border-[#06B6D4]/40'
                      }`}
                    >
                      <ProgressRing
                        value={metric?.masteryScore ?? 0}
                        size={34}
                        strokeWidth={3.5}
                        color={ringColor}
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          dir="ltr"
                          className={`ltr-isolate text-xs font-semibold text-[#F8FAFC] truncate ${
                            isRTL ? 'text-right' : 'text-left'
                          }`}
                        >
                          {skill.name}
                        </p>
                        <p className="text-[10px] text-[#94A3B8] truncate">
                          {skillStatusLabel(status)}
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

      {subject.skills.length > 0 && (
        <section aria-label={t.subject.skillsSection} className="xl:hidden mt-8 space-y-3">
          <h2 className="text-base font-bold text-[#F8FAFC]">
            {t.subject.skillsSection}{' '}
            <span dir="ltr" className="font-mono ltr-isolate text-[#94A3B8]">
              ({masteredCount}/{subject.skills.length})
            </span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {subject.skills.map((skill) => {
              const metric = progress.skillMetrics[skill.id];
              const status = getSkillStatus(metric);
              const ringColor =
                status === 'mastered'
                  ? '#10B981'
                  : status === 'needs_review'
                  ? '#F59E0B'
                  : status === 'in_progress'
                  ? '#06B6D4'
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
                  className={`${isRTL ? 'text-right' : 'text-left'} rounded-xl border p-3.5 flex items-center gap-3 transition-colors cursor-pointer ${
                    status === 'mastered'
                      ? 'border-[#10B981]/40 bg-[#10B981]/10'
                      : status === 'needs_review'
                      ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10'
                      : 'surface-card hover:border-[#06B6D4]/45'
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
                    <p
                      dir="ltr"
                      className={`ltr-isolate text-sm font-semibold text-[#F8FAFC] truncate ${
                        isRTL ? 'text-right' : 'text-left'
                      }`}
                    >
                      {skill.name}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] truncate">
                      {skillStatusLabel(status)}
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
