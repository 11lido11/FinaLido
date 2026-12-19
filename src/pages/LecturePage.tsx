import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Clock,
  Play,
  Printer,
} from 'lucide-react';
import { getLessonByIds, getOrderedLessons } from '../data/registry';
import { getSkillStatus } from '../engine/assessmentEngine';
import { BlockRenderer } from '../components/BlockRenderer';
import { QuizRunner } from '../components/QuizRunner';
import { EmptyContentState } from '../components/EmptyContentState';
import { SubjectSidebar } from '../components/SubjectSidebar';
import { ProgressRing } from '../components/ProgressRing';
import { ReportIssueButton } from '../components/ReportIssueButton';
import { lessonKey, type StudentProgress } from '../types/progress';
import type { RouteView } from '../engine/router';

type LessonTab = 'explanation' | 'formulas' | 'errata' | 'examples' | 'quiz';

interface LecturePageProps {
  subjectId: string;
  lessonId: string;
  initialTab?: string;
  progress: StudentProgress;
  onUpdateProgress: (next: StudentProgress) => void;
  onRecordVaultAnswer?: (payload: {
    questionId: string;
    subjectId: string;
    skillId: string;
    isCorrect: boolean;
    userAnswer: string;
  }) => void;
  onToggleComplete: (subjectId: string, lessonId: string) => void;
  onToggleBookmark: (subjectId: string, lessonId: string) => void;
  onVisitLesson: (subjectId: string, lessonId: string, title: string, subjectTitle: string) => void;
  onTriggerRemediation: (subjectId: string, skillId: string, consecutiveWrong: number) => void;
  onNavigate: (route: RouteView) => void;
  onToast: (message: string, variant?: 'success' | 'info' | 'warning') => void;
  onCelebrate?: () => void;
}

export function LecturePage({
  subjectId,
  lessonId,
  initialTab,
  progress,
  onUpdateProgress,
  onRecordVaultAnswer,
  onToggleComplete,
  onToggleBookmark,
  onVisitLesson,
  onTriggerRemediation,
  onNavigate,
  onToast,
  onCelebrate,
}: LecturePageProps) {
  const found = getLessonByIds(subjectId, lessonId);
  const language = progress.preferences.language;
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const validTab = (t?: string): LessonTab => {
    if (t === 'formulas' || t === 'errata' || t === 'examples' || t === 'quiz') return t;
    return 'explanation';
  };

  const [activeTab, setActiveTab] = useState<LessonTab>(() => validTab(initialTab));
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});
  const [scrollPct, setScrollPct] = useState(0);
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabBtnRefs = useRef<Partial<Record<LessonTab, HTMLButtonElement | null>>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useEffect(() => {
    setActiveTab(validTab(initialTab));
    setOpenSolutions({});
  }, [subjectId, lessonId, initialTab]);

  // Smooth glowing scroll reading progress bar at top edge of viewport
  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 24) {
        setScrollPct(100);
        return;
      }
      const ratio = Math.min(1, Math.max(0, scrollTop / docHeight));
      setScrollPct(Math.round(ratio * 100));
    };
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateScroll);
    };
    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [subjectId, lessonId, activeTab]);

  // Measure sliding underline indicator across lecture tabs
  useLayoutEffect(() => {
    const updateIndicator = () => {
      const btn = tabBtnRefs.current[activeTab];
      if (!btn || !tabListRef.current) return;
      setIndicator({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
      });
    };
    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeTab, subjectId, lessonId]);

  useEffect(() => {
    if (found) {
      onVisitLesson(found.subject.id, found.lesson.id, found.lesson.title, found.subject.title);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId, lessonId]);

  const lessonQuestions = useMemo(() => {
    if (!found) return [];
    const idSet = new Set(found.lesson.questionIds ?? []);
    return found.subject.questionBank.filter(
      (q) => q.lessonId === found.lesson.id || idSet.has(q.id)
    );
  }, [found]);

  if (!found) {
    return (
      <div className="py-12">
        <EmptyContentState
          title="Lesson not found"
          description="This lesson is currently unavailable. Return home to browse your courses."
          actionLabel="Back to Home"
          onAction={() => onNavigate({ name: 'home' })}
        />
      </div>
    );
  }

  const { subject, module: mod, lesson } = found;
  const key = lessonKey(subject.id, lesson.id);
  const isCompleted = progress.completedLessonIds.includes(key);
  const isBookmarked = progress.bookmarkedLessonIds.includes(key);

  const ordered = getOrderedLessons(subject);
  const currentIdx = ordered.findIndex((o) => o.lesson.id === lesson.id);
  const prevEntry = currentIdx > 0 ? ordered[currentIdx - 1] : null;
  const nextEntry = currentIdx >= 0 && currentIdx + 1 < ordered.length ? ordered[currentIdx + 1] : null;

  const tabs: Array<{ id: LessonTab; label: string; count?: number }> = [
    { id: 'explanation', label: 'Explanation' },
    { id: 'formulas', label: 'Formulas', count: lesson.formulas?.length ?? 0 },
    { id: 'errata', label: 'Errata', count: lesson.errata?.length ?? 0 },
    { id: 'examples', label: 'Examples', count: lesson.workedExamples?.length ?? 0 },
    { id: 'quiz', label: 'Mini-Quiz', count: lessonQuestions.length },
  ];

  const headings = lesson.blocks.filter((b) => b.type === 'heading');

  const toggleExample = (id: string) => {
    setOpenSolutions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const tabProgressMap: Record<LessonTab, number> = {
    explanation: 25,
    formulas: 50,
    errata: 70,
    examples: 85,
    quiz: 100,
  };
  const readingPct = isCompleted ? 100 : tabProgressMap[activeTab];

  return (
    <div className="pb-20 pt-4">
      {/* Sleek glowing top scroll reading progress bar anchored strictly to viewport top */}
      {createPortal(
        <div
          aria-hidden="true"
          className="print-hide pointer-events-none fixed top-0 left-0 right-0 h-[3px] z-[60] bg-transparent"
        >
          <div
            className="reading-progress-bar h-full w-full bg-gradient-to-r from-[#3B82F6] via-[#38BDF8] to-[#10B981]"
            style={{ transform: `scaleX(${Math.max(0.02, scrollPct / 100)})` }}
          />
        </div>,
        document.body
      )}

      <div className="flex items-start gap-6">
        {/* Left collapsible module sidebar */}
        <SubjectSidebar
          subject={subject}
          activeLessonId={lesson.id}
          progress={progress}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onNavigate={onNavigate}
        />

        {/* Center reading column */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Header card */}
          <header className="surface-card rounded-2xl p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ name: 'subject', subjectId: subject.id })}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{subject.title}</span>
              </button>

              <div className="print-hide flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Print or save clean PDF"
                  aria-label="Print or save PDF"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-400/20 bg-[#101827]/70 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#3B82F6]/45 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleBookmark(subject.id, lesson.id);
                    onToast(
                      isBookmarked ? 'Removed bookmark' : 'Lesson bookmarked',
                      'info'
                    );
                  }}
                  aria-pressed={isBookmarked}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    isBookmarked
                      ? 'border-[#3B82F6]/45 bg-[#2563EB]/15 text-[#93C5FD]'
                      : 'border-slate-400/20 bg-[#101827]/70 text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Bookmark'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleComplete(subject.id, lesson.id);
                    if (!isCompleted) {
                      onCelebrate?.();
                      onToast('Lesson complete! Great momentum.', 'success');
                    } else {
                      onToast('Marked lesson as incomplete', 'info');
                    }
                  }}
                  aria-pressed={isCompleted}
                  className={`active:scale-[0.97] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isCompleted
                      ? 'bg-[#22C55E] text-[#101827] shadow-[0_0_16px_-4px_rgba(34,197,94,0.65)] hover:bg-[#16A34A]'
                      : 'btn-primary-tech'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
              <span>{mod.title}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{lesson.type}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums font-mono text-[11px]">
                <Clock className="w-3 h-3" aria-hidden="true" />
                {lesson.estimatedMinutes} min
              </span>
              {lesson.isStarterDemo && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#2563EB]/15 border border-[#3B82F6]/30 text-[#93C5FD]">
                  Starter Demo
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight leading-tight">
                {lesson.title}
              </h1>
              {language === 'bilingual' && lesson.titleAr && (
                <p dir="rtl" className="text-base text-[#94A3B8] text-left font-arabic">
                  {lesson.titleAr}
                </p>
              )}
            </div>

            {/* Sliding animated underline tab bar */}
            <div
              ref={tabListRef}
              role="tablist"
              aria-label="Lesson sections"
              className="print-hide relative flex items-center gap-1 border-b border-slate-400/15 -mx-2 px-2 overflow-x-auto pt-2"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabBtnRefs.current[tab.id] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`active:scale-[0.97] relative inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active ? 'text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' && tab.count > 0 && (
                      <span
                        className={`tabular-nums text-[10px] font-mono px-1.5 py-0.5 rounded-md transition-colors ${
                          tab.id === 'errata'
                            ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                            : active
                            ? 'bg-[#2563EB]/25 text-[#93C5FD]'
                            : 'bg-slate-800/80 text-[#94A3B8]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Single sliding underline highlight */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-gradient-to-r from-[#3B82F6] to-[#38BDF8] shadow-[0_0_10px_rgba(59,130,246,0.85)] ${
                  indicator.ready
                    ? 'opacity-100 transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : 'opacity-0'
                }`}
                style={{
                  width: Math.max(0, indicator.width - 16),
                  transform: `translate3d(${indicator.left + 8}px, 0, 0)`,
                }}
              />
            </div>
          </header>

          {/* Active section content */}
          {activeTab === 'explanation' && (
            <div className="surface-card rounded-2xl p-6 sm:p-8">
              <BlockRenderer
                blocks={lesson.blocks}
                language={language}
                onCopied={(msg) => onToast(msg, 'success')}
              />
            </div>
          )}

          {activeTab === 'formulas' && (
            <div className="space-y-4">
              {!lesson.formulas || lesson.formulas.length === 0 ? (
                <EmptyContentState
                  compact
                  title="No formula cards for this lesson"
                  description="No quick-reference formulas are listed for this lesson yet."
                />
              ) : (
                lesson.formulas.map((f) => (
                  <div
                    key={f.id}
                    className="surface-card rounded-2xl p-5 sm:p-6 space-y-3"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-base font-bold text-[#F8FAFC]">{f.title}</h3>
                      {language === 'bilingual' && f.titleAr && (
                        <span dir="rtl" className="text-xs text-[#94A3B8] font-arabic">
                          {f.titleAr}
                        </span>
                      )}
                    </div>
                    <div
                      dir="ltr"
                      className="ltr-isolate rounded-xl border border-[#3B82F6]/25 bg-[#0B1120] px-4 py-3.5 font-mono text-sm sm:text-base text-[#F8FAFC] overflow-x-auto"
                    >
                      {f.expression}
                    </div>
                    {(f.variables || f.note) && (
                      <div className="text-xs text-[#94A3B8] space-y-1">
                        {f.variables && <p className="font-mono text-[#CBD5E1]">{f.variables}</p>}
                        {f.note && <p className="leading-relaxed">{f.note}</p>}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'errata' && (
            <div className="space-y-4">
              {!lesson.errata || lesson.errata.length === 0 ? (
                <EmptyContentState
                  compact
                  title="No errata alerts reported"
                  description="Any typos spotted in official slides or sheet PDFs will appear here with Written vs Correct comparisons."
                />
              ) : (
                lesson.errata.map((err) => (
                  <div
                    key={err.id}
                    className="rounded-2xl border border-[#F59E0B]/35 border-l-4 border-l-[#F59E0B] bg-gradient-to-br from-[#F59E0B]/12 via-[#1E293B]/90 to-[#1E293B]/95 p-5 sm:p-6 space-y-4 shadow-lg shadow-black/20"
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F59E0B]">
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{err.sourceRef}</span>
                    </div>
                    {/* Side-by-side Written vs Correct diff boxes */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 ltr-isolate" dir="ltr">
                      <div className="rounded-xl border border-[#EF4444]/35 bg-[#0B1120] p-4 space-y-1.5">
                        <span className="inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[#EF4444]/15 text-[#F87171]">
                          − Written
                        </span>
                        <p className="font-mono text-xs sm:text-sm text-[#FCA5A5] break-words leading-relaxed">
                          {err.written}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#22C55E]/35 bg-[#0B1120] p-4 space-y-1.5">
                        <span className="inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[#22C55E]/15 text-[#4ADE80]">
                          + Correct
                        </span>
                        <p className="font-mono text-xs sm:text-sm text-[#86EFAC] break-words leading-relaxed">
                          {err.correct}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-[#E2E8F0] leading-relaxed">{err.note}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'examples' && (
            <div className="space-y-4">
              {!lesson.workedExamples || lesson.workedExamples.length === 0 ? (
                <EmptyContentState
                  compact
                  title="No worked examples yet"
                  description="Worked examples for this lesson will appear here soon."
                />
              ) : (
                lesson.workedExamples.map((ex) => {
                  const isOpen = Boolean(openSolutions[ex.id]);
                  return (
                    <div key={ex.id} className="surface-card rounded-2xl overflow-hidden">
                      <div className="p-5 sm:p-6 space-y-3">
                        <h3 className="text-base font-bold text-[#F8FAFC]">{ex.title}</h3>
                        <p className="text-sm text-[#E2E8F0] leading-relaxed">{ex.prompt}</p>
                        <button
                          type="button"
                          onClick={() => toggleExample(ex.id)}
                          aria-expanded={isOpen}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-slate-400/20 bg-[#101827] text-[#F8FAFC] hover:border-[#3B82F6]/50 transition-colors cursor-pointer"
                        >
                          <ChevronDown
                            className={`w-4 h-4 text-[#60A5FA] transition-transform duration-200 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {isOpen ? 'Hide Step-by-Step Solution' : 'Reveal Step-by-Step Solution'}
                          </span>
                        </button>
                      </div>

                      {/* Smooth accordion expand */}
                      <div className="accordion-content" data-open={isOpen ? 'true' : 'false'}>
                        <div className="accordion-inner">
                          <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-slate-400/12 bg-[#0B1120]/60 space-y-4">
                            <BlockRenderer
                              blocks={ex.steps}
                              language={language}
                              onCopied={(msg) => onToast(msg, 'success')}
                            />
                            <div className="pt-3 border-t border-slate-400/15 flex items-center justify-between gap-2 text-sm">
                              <span className="text-[#94A3B8]">Final Answer</span>
                              <span className="font-mono font-semibold text-[#4ADE80] px-3 py-1 rounded-lg bg-[#22C55E]/12 border border-[#22C55E]/30">
                                {ex.finalAnswer}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'quiz' && (
            <div className="animate-page-enter">
              <QuizRunner
                questions={lessonQuestions}
                subjectId={subject.id}
                mode="lesson"
                label={lesson.title}
                progress={progress}
                onUpdateProgress={onUpdateProgress}
                onRecordVaultAnswer={onRecordVaultAnswer}
                onTriggerRemediation={onTriggerRemediation}
                onToast={onToast}
                onCelebrate={onCelebrate}
                compact
              />
            </div>
          )}

          {/* Subtle Report Issue footer */}
          <div className="print-hide flex items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
            <span className="text-[11px] text-[#64748B]">Spotted a typo or wrong step?</span>
            <ReportIssueButton
              compact
              context={{
                subject: subject.title,
                itemType: 'Lecture',
                itemId: lesson.id,
                title: lesson.title,
              }}
              onToast={onToast}
            />
          </div>

          {/* Previous / Next Navigation */}
          <nav
            aria-label="Lesson navigation"
            className="print-hide flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2"
          >
            {prevEntry ? (
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    name: 'lesson',
                    subjectId: subject.id,
                    lessonId: prevEntry.lesson.id,
                  })
                }
                className="surface-card-interactive inline-flex items-center gap-3 px-4 py-3 rounded-xl text-left cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-[11px] text-[#94A3B8]">Previous Lesson</p>
                  <p className="text-xs font-semibold text-[#F8FAFC]">{prevEntry.lesson.title}</p>
                </div>
              </button>
            ) : (
              <div />
            )}

            {nextEntry && (
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    name: 'lesson',
                    subjectId: subject.id,
                    lessonId: nextEntry.lesson.id,
                  })
                }
                className="surface-card-interactive inline-flex items-center justify-end gap-3 px-4 py-3 rounded-xl text-right cursor-pointer"
              >
                <div>
                  <p className="text-[11px] text-[#94A3B8]">Next Lesson</p>
                  <p className="text-xs font-semibold text-[#F8FAFC]">{nextEntry.lesson.title}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
              </button>
            )}
          </nav>
        </div>

        {/* Right sticky outline, mastery rings & Mini-Quiz CTA panel */}
        <aside className="print-hide hidden xl:flex flex-col gap-4 w-64 shrink-0 sticky top-20">
          {/* Current lecture progress */}
          <div className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-medium text-[#94A3B8]">Lecture Progress</p>
              <p className="text-lg font-bold text-[#F8FAFC] tabular-nums">{readingPct}%</p>
              <p className="text-[11px] text-[#94A3B8]">
                {isCompleted ? 'Marked complete' : `Viewing ${activeTab}`}
              </p>
            </div>
            <ProgressRing
              value={readingPct}
              size={48}
              strokeWidth={4.5}
              color={isCompleted ? '#22C55E' : '#3B82F6'}
            />
          </div>

          {/* Quick jump links */}
          <div className="surface-card rounded-2xl p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#F8FAFC]">On This Page</p>
            <nav className="space-y-1" aria-label="Lesson quick links">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`block w-full text-left text-xs px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#2563EB]/20 text-[#93C5FD] font-medium'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-slate-800/50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {headings.length > 0 && activeTab === 'explanation' && (
              <>
                <hr className="border-slate-400/12" />
                <ul className="space-y-1.5 text-[11px] text-[#94A3B8]">
                  {headings.map((h, i) => (
                    <li key={i} dir={h.dir} className="truncate">
                      {h.type === 'heading' ? h.text : ''}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {/* Linked skillId mastery rings */}
          {lesson.skillIds.length > 0 && (
            <div className="surface-card rounded-2xl p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#F8FAFC]">Linked Skills</p>
              <div className="space-y-2">
                {lesson.skillIds.map((sid) => {
                  const metric = progress.skillMetrics[sid];
                  const status = getSkillStatus(metric);
                  const sk = subject.skills.find((x) => x.id === sid);
                  const color =
                    status === 'mastered'
                      ? '#22C55E'
                      : status === 'needs_review'
                      ? '#F59E0B'
                      : status === 'in_progress'
                      ? '#3B82F6'
                      : '#475569';
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() =>
                        onNavigate({
                          name: 'assessment',
                          mode: 'skill',
                          subjectId: subject.id,
                          skillId: sid,
                        })
                      }
                      className="w-full text-left flex items-center gap-2.5 p-2 rounded-lg bg-[#0B0F19]/80 border border-white/[0.06] hover:border-[#3B82F6]/40 transition-colors cursor-pointer"
                    >
                      <ProgressRing
                        value={metric?.masteryScore ?? 0}
                        size={30}
                        strokeWidth={3}
                        color={color}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-[#F8FAFC] truncate">
                          {sk?.name ?? sid}
                        </p>
                        <p className="text-[10px] text-[#94A3B8] truncate">
                          {status === 'mastered'
                            ? 'Mastered'
                            : status === 'needs_review'
                            ? 'Needs review'
                            : 'Practice topic'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Take Mini-Quiz CTA Card */}
          {lessonQuestions.length > 0 && activeTab !== 'quiz' && (
            <div className="rounded-2xl border border-[#3B82F6]/30 bg-gradient-to-br from-[#3B82F6]/15 via-[#131A29] to-[#131A29] p-4 space-y-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#F8FAFC]">Ready to check yourself?</p>
                <p className="text-[11px] text-[#CBD5E1]/85 leading-relaxed">
                  {lessonQuestions.length} shuffled checkpoint questions linked directly to this lesson.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('quiz')}
                className="btn-primary-tech w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                <span>Take Mini-Quiz</span>
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
