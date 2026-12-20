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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (!subject) {
    return (
      <div className="py-12 space-y-6">
        <EmptyContentState
          title="المادة غير موجودة"
          description="ملقيناش المادة دي. ارجع للرئيسية وتصفح المواد المتاحة."
          actionLabel="رجوع للرئيسية"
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
    <div dir="rtl" className="pb-20 pt-4">
      <div className="flex items-start gap-6">
        {/* Collapsible module sidebar */}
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
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>رجوع للرئيسية</span>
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
                {subject.status === 'active' ? 'متاح الآن' : 'قريباً'}
              </span>
              <span className="text-[#94A3B8] tabular-nums">
                <span className="font-mono ltr-isolate">{subject.modules.length}</span>{' '}
                {subject.modules.length === 1 ? 'جزء' : 'أجزاء'} ·{' '}
                <span className="font-mono ltr-isolate">{allLessons.length}</span> محاضرة
              </span>
            </div>

            <div className="space-y-1.5">
              <h1
                dir="ltr"
                className="ltr-isolate font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight text-right"
              >
                {subject.title}
              </h1>
              {subject.titleAr && (
                <p className="text-base text-[#94A3B8]">{subject.titleAr}</p>
              )}
              <p className="text-sm text-[#94A3B8] leading-relaxed max-w-2xl">
                {subject.description.replace(
                  /\s*prepared as a modular JSON shell\.?/i,
                  ' — المحاضرات بتتجهز وهتنزل قريباً.'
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
                        ابدأ كويز المادة (
                        <span className="font-mono ltr-isolate">{subject.questionBank.length}</span>{' '}
                        سؤال)
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'exam', subjectId: subject.id })}
                      className="active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.12] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/50 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Timer className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
                      <span>محاكي الامتحان</span>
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
                    <span>
                      مختبر <span dir="ltr" className="ltr-isolate">Computing Tech</span>
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Modules & Lessons */}
          <section aria-label="أجزاء ومحاضرات المادة" className="space-y-5">
            <h2 className="text-lg font-bold text-[#F8FAFC]">الأجزاء والمحاضرات</h2>

            {subject.modules.length === 0 ? (
              <EmptyContentState
                title={`${subject.title} — قريباً`}
                description="المحاضرات، حلول الشيتات، والكويزات للمادة دي بتتجهز وهتنزل هنا قريباً."
                actionLabel="تصفح المواد المتاحة"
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
                              className="ltr-isolate text-base font-bold text-[#F8FAFC] text-right"
                            >
                              {mod.title}
                            </h3>
                            {mod.titleAr && (
                              <p className="text-xs text-[#94A3B8]">{mod.titleAr}</p>
                            )}
                            {mod.description && (
                              <p className="text-xs text-[#94A3B8] pt-0.5">{mod.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="w-20 h-1.5 rounded-full bg-[#070B14] overflow-hidden hidden sm:block">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#06B6D4] to-[#10B981] progress-glow-emerald progress-fill-animated"
                                style={{ width: `${modPct}%` }}
                              />
                            </div>
                            <span className="ltr-isolate text-xs font-mono text-[#94A3B8] tabular-nums">
                              {modCompleted}/{mod.lessons.length}
                            </span>
                          </div>
                        </div>

                        <div className="p-4 sm:p-5">
                          {mod.lessons.length === 0 ? (
                            <EmptyContentState
                              compact
                              title="المحاضرات قريباً"
                              description="الشروحات والأمثلة المحلولة للجزء ده هتتضاف قريباً."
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
                                      className="group active:scale-[0.985] w-full text-right px-4 py-3.5 rounded-xl border border-white/[0.06] bg-[#070B14]/75 hover:border-[#06B6D4]/45 hover:bg-[#141D2F] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                                    >
                                      <div className="flex items-start gap-3 min-w-0">
                                        {isDone ? (
                                          <CheckCircle2
                                            className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5"
                                            aria-label="مكتمل"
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
                                            className="ltr-isolate text-sm font-semibold text-[#F8FAFC] text-right"
                                          >
                                            {lesson.title}
                                          </p>
                                          {lesson.titleAr && (
                                            <p className="text-xs text-[#94A3B8]">
                                              {lesson.titleAr}
                                            </p>
                                          )}
                                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                                            <span className="inline-flex items-center gap-1 tabular-nums">
                                              <Clock className="w-3 h-3" aria-hidden="true" />
                                              <span className="font-mono ltr-isolate">
                                                {lesson.estimatedMinutes}
                                              </span>
                                              <span>دقائق قراءة</span>
                                            </span>
                                            {lesson.errata && lesson.errata.length > 0 && (
                                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-[#F59E0B]">
                                                <span className="font-mono ltr-isolate">
                                                  {lesson.errata.length}
                                                </span>{' '}
                                                تصحيح سلايد
                                              </span>
                                            )}
                                            {isSaved && (
                                              <span className="inline-flex items-center gap-1 text-[#22D3EE] text-[11px]">
                                                <Bookmark className="w-3 h-3 fill-current" aria-hidden="true" />
                                                محفوظ
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE] shrink-0">
                                        <span>{isDone ? 'مراجعة' : 'افتح الدرس'}</span>
                                        <ArrowLeft
                                          className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-[3px]"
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

        {/* Sticky summary & skill mastery panel */}
        <aside className="hidden xl:flex flex-col gap-4 w-72 shrink-0 sticky top-20">
          <div className="surface-card rounded-2xl p-5 flex items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#94A3B8]">تقدم المادة</p>
              <p className="ltr-isolate font-mono text-xl font-bold text-[#F8FAFC] tabular-nums text-right">
                {pct}%
              </p>
              <p className="text-[11px] text-[#94A3B8] tabular-nums">
                <span className="font-mono ltr-isolate">
                  {completedLessons}/{allLessons.length}
                </span>{' '}
                مكتمل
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
                  خريطة المهارات (
                  <span className="font-mono ltr-isolate">
                    {masteredCount}/{subject.skills.length}
                  </span>
                  )
                </h2>
              </div>
              <div className="space-y-2 max-h-[55vh] overflow-y-auto pl-1">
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
                      className={`w-full text-right rounded-xl border p-2.5 flex items-center gap-3 transition-colors cursor-pointer ${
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
                          className="ltr-isolate text-xs font-semibold text-[#F8FAFC] truncate text-right"
                        >
                          {skill.name}
                        </p>
                        <p className="text-[10px] text-[#94A3B8] truncate">
                          {status === 'mastered'
                            ? 'متقنة'
                            : status === 'needs_review'
                            ? 'محتاجة مراجعة'
                            : status === 'in_progress'
                            ? 'قيد التقدم'
                            : 'لسه ما اتدربتش'}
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

      {/* Mobile / Tablet Skill Mastery Grid */}
      {subject.skills.length > 0 && (
        <section aria-label="خريطة المهارات" className="xl:hidden mt-8 space-y-3">
          <h2 className="text-base font-bold text-[#F8FAFC]">
            خريطة المهارات (
            <span className="font-mono ltr-isolate">
              {masteredCount}/{subject.skills.length}
            </span>
            )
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
                  className={`text-right rounded-xl border p-3.5 flex items-center gap-3 transition-colors cursor-pointer ${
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
                      className="ltr-isolate text-sm font-semibold text-[#F8FAFC] truncate text-right"
                    >
                      {skill.name}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] truncate">
                      {status === 'mastered'
                        ? 'متقنة'
                        : status === 'needs_review'
                        ? 'محتاجة مراجعة'
                        : status === 'in_progress'
                        ? 'قيد التقدم'
                        : 'اتدرب عليها'}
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
