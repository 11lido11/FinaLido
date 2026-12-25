import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  FileText,
  Flame,
  MoonStar,
  Play,
  Printer,
  Sigma,
  Target,
  Timer,
} from 'lucide-react';
import { getOrderedLessons, getSubjectById } from '../data/registry';
import {
  getGroupForChildSubjectId,
  getGroupForLegacySubjectId,
} from '../data/subjectGroups';
import { getSkillStatus } from '../engine/assessmentEngine';
import type { MistakeVaultMap } from '../engine/mistakeVault';
import { formatRescueHoursLeft, getRescueWindowState } from '../engine/rescueMode';
import { useNow } from '../hooks/useNow';
import { EmptyContentState } from '../components/EmptyContentState';
import { SubjectSidebar } from '../components/SubjectSidebar';
import { ProgressRing } from '../components/ProgressRing';
import { hasMathDelimiters, isLikelyLatex, MathFormula, MathText } from '../components/MathText';
import { useLanguage } from '../i18n/LanguageContext';
import { lessonKey, type StudentProgress } from '../types/progress';
import type { RouteView } from '../engine/router';

type SubjectTab = 'lectures' | 'formulas' | 'errata' | 'skills';

interface SubjectPageProps {
  subjectId: string;
  progress: StudentProgress;
  vault?: MistakeVaultMap;
  hiddenExamIds?: readonly string[];
  onNavigate: (route: RouteView) => void;
}

export function SubjectPage({
  subjectId,
  progress,
  vault = {},
  hiddenExamIds = [],
  onNavigate,
}: SubjectPageProps) {
  const { lang, isRTL, t } = useLanguage();
  const nowMs = useNow(60_000);
  const legacyGroup = getGroupForLegacySubjectId(subjectId);
  const parentGroup = getGroupForChildSubjectId(subjectId);
  const subject = getSubjectById(subjectId);
  const rescueWindow = useMemo(
    () => getRescueWindowState(subjectId, nowMs, hiddenExamIds),
    [subjectId, nowMs, hiddenExamIds]
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<SubjectTab>('lectures');

  useEffect(() => {
    setActiveTab('lectures');
  }, [subjectId]);

  useEffect(() => {
    if (legacyGroup) {
      onNavigate({ name: 'group', groupId: legacyGroup.id });
    }
  }, [legacyGroup, onNavigate]);

  const orderedLessons = useMemo(
    () => (subject ? getOrderedLessons(subject) : []),
    [subject]
  );

  const subjectFormulas = useMemo(
    () =>
      orderedLessons.flatMap(({ lesson }) =>
        (lesson.formulas ?? []).map((formula) => ({ lesson, formula }))
      ),
    [orderedLessons]
  );

  const subjectErrata = useMemo(
    () =>
      orderedLessons.flatMap(({ lesson }) =>
        (lesson.errata ?? []).map((errata) => ({ lesson, errata }))
      ),
    [orderedLessons]
  );

  const subjectMistakesCount = useMemo(() => {
    if (!subject) return 0;
    return Object.values(vault).filter((entry) => entry.subjectId === subject.id).length;
  }, [subject, vault]);

  const sortedModules = useMemo(() => {
    if (!subject) return [];
    return [...subject.modules]
      .sort((a, b) => a.order - b.order)
      .map((mod) => ({
        ...mod,
        sortedLessons: [...mod.lessons].sort((a, b) => a.order - b.order),
      }));
  }, [subject]);

  const allLessons = useMemo(
    () => (subject ? subject.modules.flatMap((m) => m.lessons) : []),
    [subject]
  );

  const skillLinkedLessonMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const { lesson } of orderedLessons) {
      for (const sid of lesson.skillIds) {
        if (!map.has(sid)) map.set(sid, lesson.id);
      }
    }
    return map;
  }, [orderedLessons]);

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
    if (status === 'mastered') return t.subject.statusMastered;
    if (status === 'needs_review') return t.subject.statusWeak;
    if (status === 'in_progress') return t.subject.statusLearning;
    return t.subject.statusNew;
  };

  const tabs: Array<{
    id: SubjectTab;
    label: string;
    count: number;
    icon: typeof BookOpen;
  }> = [
    { id: 'lectures', label: t.subject.tabLectures, count: allLessons.length, icon: BookOpen },
  ];
  if (subjectFormulas.length > 0) {
    tabs.push({ id: 'formulas', label: t.subject.tabFormulas, count: subjectFormulas.length, icon: Sigma });
  }
  if (subjectErrata.length > 0) {
    tabs.push({ id: 'errata', label: t.subject.tabErrata, count: subjectErrata.length, icon: AlertTriangle });
  }
  if (subject.skills.length > 0) {
    tabs.push({ id: 'skills', label: t.subject.tabSkills, count: subject.skills.length, icon: Target });
  }

  const effectiveTab: SubjectTab = tabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : 'lectures';
  const isPrintableRefTab = effectiveTab === 'formulas' || effectiveTab === 'errata';

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="pb-24 md:pb-20 pt-4">
      <div className="flex items-start gap-6">
        <SubjectSidebar
          subject={subject}
          progress={progress}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onNavigate={onNavigate}
        />

        <div className="flex-1 min-w-0 space-y-6">
          <div className={`surface-card rounded-2xl p-6 sm:p-7 space-y-4 ${isPrintableRefTab ? 'print-hide' : ''}`}>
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

            {(subject.questionBank.length > 0 ||
              subject.id === 'intro-computing-tech' ||
              allLessons.length > 0) && (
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

                {(allLessons.length > 0 || subject.questionBank.length > 0) && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'rescue', subjectId: subject.id })}
                    className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-[#F59E0B]/30 bg-[#F59E0B]/[0.08] text-[#FBBF24] hover:border-[#F59E0B]/60 hover:bg-[#F59E0B]/14 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <MoonStar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.rescue.manualButton}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 48-Hour Auto-Activated Night-Before Rescue Mode Banner */}
          {rescueWindow.isActive && rescueWindow.displayHours !== null && (
            <section
              aria-label={t.rescue.bannerTitle}
              className="print-hide rescue-banner rounded-2xl border border-[#F43F5E]/40 bg-gradient-to-br from-[#F43F5E]/15 via-[#F59E0B]/10 to-[#0F1624]/95 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/16 flex items-center justify-center text-[#FB7185] shrink-0">
                  <Flame className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm sm:text-base font-extrabold text-[#F8FAFC]">
                      {t.rescue.bannerTitle}
                    </h2>
                    <span className="rescue-urgent-badge inline-flex items-center px-2 py-0.5 rounded-full border border-[#F43F5E]/40 bg-[#F43F5E]/20 text-[#FDA4AF] text-[10.5px] font-bold">
                      {formatRescueHoursLeft(rescueWindow.displayHours, lang)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                    {t.rescue.bannerDesc(formatRescueHoursLeft(rescueWindow.displayHours, lang))}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'rescue', subjectId: subject.id })}
                className="active:scale-[0.97] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#F43F5E] text-white hover:bg-[#E11D48] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_6px_20px_-8px_rgba(244,63,94,0.75)]"
              >
                <MoonStar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.rescue.bannerCta}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 shrink-0" aria-hidden="true" />
              </button>
            </section>
          )}

          {/* Subject Section Tabs + Mistakes Shortcut */}
          {(tabs.length > 1 || subjectMistakesCount > 0 || subject.questionBank.length > 0) && (
            <div className="print-hide flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div
                role="tablist"
                aria-label={t.subject.tabsAria}
                className="inline-flex items-center gap-1 p-1 rounded-xl border border-white/[0.08] bg-[#0F1624]/85 overflow-x-auto max-w-full"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = effectiveTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? tab.id === 'errata'
                            ? 'bg-[#F59E0B]/15 border-[#F59E0B]/40 text-[#FBBF24]'
                            : 'bg-[#06B6D4]/15 border-[#06B6D4]/40 text-[#22D3EE]'
                          : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{tab.label}</span>
                      <span
                        dir="ltr"
                        className={`ltr-isolate font-mono text-[10px] px-1.5 py-0.5 rounded tabular-nums leading-none ${
                          isActive
                            ? 'bg-white/[0.08] text-current'
                            : 'bg-[#070B14] text-[#94A3B8]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {(subjectMistakesCount > 0 || subject.questionBank.length > 0) && (
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'mistakes', subjectId: subject.id })}
                  className={`active:scale-[0.97] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto ${
                    subjectMistakesCount > 0
                      ? 'border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#FBBF24] hover:border-[#F59E0B]/60'
                      : 'border-white/[0.08] bg-[#0F1624]/80 text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45'
                  }`}
                >
                  <Archive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.subject.mistakesShortcut}</span>
                  <span
                    dir="ltr"
                    className={`ltr-isolate font-mono text-[10px] px-1.5 py-0.5 rounded-full tabular-nums leading-none ${
                      subjectMistakesCount > 0
                        ? 'bg-[#F59E0B] text-[#070B14] font-bold'
                        : 'bg-[#070B14] text-[#94A3B8]'
                    }`}
                  >
                    {subjectMistakesCount}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Tab Panel: Lectures */}
          {effectiveTab === 'lectures' && (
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
                  {sortedModules.map((mod, modIdx) => {
                      const modCompleted = mod.sortedLessons.filter((l) =>
                        progress.completedLessonIds.includes(lessonKey(subject.id, l.id))
                      ).length;
                      const modPct =
                        mod.sortedLessons.length > 0
                          ? Math.round((modCompleted / mod.sortedLessons.length) * 100)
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
                                {modCompleted}/{mod.sortedLessons.length}
                              </span>
                            </div>
                          </div>

                          <div className="p-4 sm:p-5">
                            {mod.sortedLessons.length === 0 ? (
                              <EmptyContentState
                                compact
                                title={t.common.comingSoon}
                                description={t.subject.comingSoonDesc}
                              />
                            ) : (
                              <div className="space-y-2">
                                {mod.sortedLessons.map((lesson) => {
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
                                          <span>{isDone ? t.subject.completed : t.subject.openLesson}</span>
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
          )}

          {/* Tab Panel: Formulas (Compact Grid + Print Only This Subject's Sheet) */}
          {effectiveTab === 'formulas' && subjectFormulas.length > 0 && (
            <section aria-label={t.subject.formulasSheetTitle} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h2 className="text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
                    <Sigma className="w-4.5 h-4.5 text-[#22D3EE] shrink-0" aria-hidden="true" />
                    <span>{t.subject.formulasSheetTitle}</span>
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    <span dir={isRTL ? 'rtl' : 'ltr'} className={isRTL ? '' : 'ltr-isolate'}>
                      {displayTitle}
                    </span>
                    <span className="mx-1.5 opacity-50">·</span>
                    <span dir="ltr" className="ltr-isolate font-mono tabular-nums">
                      {subjectFormulas.length}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="print-hide active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.1] bg-[#0F1624] text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.common.printPdf}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 items-stretch">
                {subjectFormulas.map(({ lesson, formula }) => (
                  <article
                    key={formula.id}
                    className="cv-auto surface-card rounded-xl p-3.5 sm:p-4 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-2 min-w-0">
                      <h3
                        dir="ltr"
                        className={`ltr-isolate text-xs sm:text-sm font-bold text-[#F8FAFC] leading-snug ${
                          isRTL ? 'text-right' : 'text-left'
                        }`}
                      >
                        {formula.title}
                      </h3>
                      <div
                        dir="ltr"
                        className={`ltr-isolate rounded-lg border border-[#06B6D4]/25 bg-[#070B14] px-3 py-2 ${
                          isLikelyLatex(formula.expression) || hasMathDelimiters(formula.expression)
                            ? ''
                            : 'font-mono '
                        }text-xs sm:text-[13px] text-[#F8FAFC] overflow-x-auto text-left`}
                      >
                        <MathFormula expression={formula.expression} />
                      </div>
                      {formula.note && (
                        <p dir="auto" className="text-[11.5px] text-[#94A3B8] leading-relaxed">
                          <MathText text={formula.note} />
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          name: 'lesson',
                          subjectId: subject.id,
                          lessonId: lesson.id,
                          tab: 'formulas',
                        })
                      }
                      className="print-hide inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#22D3EE] hover:text-[#67E8F9] self-start cursor-pointer pt-0.5"
                    >
                      <span>{t.subject.openLesson}</span>
                      <ArrowRight className="w-3 h-3 rtl:rotate-180" aria-hidden="true" />
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Tab Panel: Slide Errata */}
          {effectiveTab === 'errata' && subjectErrata.length > 0 && (
            <section aria-label={t.subject.errataSheetTitle} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h2 className="text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
                    <AlertTriangle className="w-4.5 h-4.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
                    <span>{t.subject.errataSheetTitle}</span>
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    <span dir={isRTL ? 'rtl' : 'ltr'} className={isRTL ? '' : 'ltr-isolate'}>
                      {displayTitle}
                    </span>
                    <span className="mx-1.5 opacity-50">·</span>
                    <span dir="ltr" className="ltr-isolate font-mono tabular-nums">
                      {subjectErrata.length}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="print-hide active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.1] bg-[#0F1624] text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.common.printPdf}</span>
                </button>
              </div>

              <div className="space-y-3.5">
                {subjectErrata.map(({ lesson, errata }) => (
                  <article
                    key={errata.id}
                    className={`cv-auto rounded-2xl border border-[#F59E0B]/35 ${
                      isRTL ? 'border-r-4 border-r-[#F59E0B]' : 'border-l-4 border-l-[#F59E0B]'
                    } bg-gradient-to-br from-[#F59E0B]/12 via-[#0F1624]/92 to-[#0F1624]/96 p-4 sm:p-5 space-y-3`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#F59E0B]">
                        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span dir="ltr" className="ltr-isolate">{errata.sourceRef}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({
                            name: 'lesson',
                            subjectId: subject.id,
                            lessonId: lesson.id,
                            tab: 'errata',
                          })
                        }
                        className="print-hide inline-flex items-center gap-1 text-xs font-semibold text-[#22D3EE] hover:text-[#67E8F9] cursor-pointer"
                      >
                        <span>{t.subject.openLesson}</span>
                        <ArrowRight className="w-3 h-3 rtl:rotate-180" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 ltr-isolate" dir="ltr">
                      <div className="rounded-xl border border-[#EF4444]/35 bg-[#070B14] p-3 text-left">
                        <span
                          dir={isRTL ? 'rtl' : 'ltr'}
                          className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EF4444]/15 text-[#F87171]"
                        >
                          {t.subject.errataWrittenLabel}
                        </span>
                        <p
                          className={`${
                            hasMathDelimiters(errata.written)
                              ? 'overflow-x-auto'
                              : 'font-mono break-words'
                          } text-xs text-[#FCA5A5] mt-2 leading-relaxed`}
                        >
                          <MathText text={errata.written} />
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#10B981]/35 bg-[#070B14] p-3 text-left">
                        <span
                          dir={isRTL ? 'rtl' : 'ltr'}
                          className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#10B981]/15 text-[#34D399]"
                        >
                          {t.subject.errataCorrectionLabel}
                        </span>
                        <p
                          className={`${
                            hasMathDelimiters(errata.correct)
                              ? 'overflow-x-auto'
                              : 'font-mono break-words'
                          } text-xs text-[#86EFAC] mt-2 leading-relaxed`}
                        >
                          <MathText text={errata.correct} />
                        </p>
                      </div>
                    </div>

                    <p dir="auto" className="text-xs sm:text-sm text-[#E2E8F0] leading-relaxed">
                      <MathText text={errata.note} />
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Tab Panel: Skills */}
          {effectiveTab === 'skills' && subject.skills.length > 0 && (
            <section aria-label={t.subject.skillsSheetTitle} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Target className="w-4.5 h-4.5 text-[#34D399] shrink-0" aria-hidden="true" />
                  <span>{t.subject.skillsSheetTitle}</span>
                  <span dir="ltr" className="font-mono ltr-isolate text-sm text-[#94A3B8]">
                    ({masteredCount}/{subject.skills.length})
                  </span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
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
                  const linkedLessonId = skillLinkedLessonMap.get(skill.id);
                  return (
                    <div
                      key={skill.id}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                        status === 'mastered'
                          ? 'border-[#10B981]/40 bg-[#10B981]/10'
                          : status === 'needs_review'
                          ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10'
                          : 'surface-card hover:border-[#06B6D4]/45'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ProgressRing
                          value={metric?.masteryScore ?? 0}
                          size={40}
                          strokeWidth={4}
                          color={ringColor}
                          showValue
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p
                            dir="ltr"
                            className={`ltr-isolate text-sm font-semibold text-[#F8FAFC] leading-snug ${
                              isRTL ? 'text-right' : 'text-left'
                            }`}
                          >
                            {skill.name}
                          </p>
                          <p className="text-[11px] text-[#94A3B8]">
                            {skillStatusLabel(status)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({
                              name: 'assessment',
                              mode: 'skill',
                              subjectId: subject.id,
                              skillId: skill.id,
                            })
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE] hover:text-[#67E8F9] cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                          <span>{t.subject.practiceSkill}</span>
                        </button>

                        {linkedLessonId && (
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({
                                name: 'lesson',
                                subjectId: subject.id,
                                lessonId: linkedLessonId,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
                          >
                            <span>{t.subject.openLesson}</span>
                            <ArrowRight className="w-3 h-3 rtl:rotate-180" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {effectiveTab === 'lectures' && (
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

          {effectiveTab === 'lectures' && subject.skills.length > 0 && (
            <div className="surface-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#F8FAFC]">
                  {t.subject.skillsSection}{' '}
                  <span dir="ltr" className="font-mono ltr-isolate text-[#94A3B8]">
                    ({masteredCount}/{subject.skills.length})
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('skills')}
                  className="text-[11px] font-semibold text-[#22D3EE] hover:underline cursor-pointer"
                >
                  {t.common.all}
                </button>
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
        )}
      </div>
    </div>
  );
}
