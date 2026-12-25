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
import {
  buildLectureSessionKey,
  getQuizSessionSummary,
} from '../engine/quizSession';
import { BlockRenderer } from '../components/BlockRenderer';
import { MathFormula, MathText } from '../components/MathText';
import { QuizRunner } from '../components/QuizRunner';
import { EmptyContentState } from '../components/EmptyContentState';
import { SubjectSidebar } from '../components/SubjectSidebar';
import { ProgressRing } from '../components/ProgressRing';
import { ReportIssueButton } from '../components/ReportIssueButton';
import { useLanguage } from '../i18n/LanguageContext';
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
  onTriggerRemediation: (
    subjectId: string,
    skillId: string,
    consecutiveWrong: number,
    questionId?: string
  ) => void;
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
  const { lang, isRTL, t } = useLanguage();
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
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [subjectId, lessonId, activeTab]);

  // Measure sliding underline indicator across lecture tabs (dir="ltr" flex-row-reverse keeps offsetLeft strictly accurate)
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
    const raf = requestAnimationFrame(updateIndicator);
    window.addEventListener('resize', updateIndicator, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateIndicator);
    };
  }, [activeTab, subjectId, lessonId, lang]);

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
          title={lang === 'ar' ? 'الدرس غير متاح' : 'Lesson unavailable'}
          description={
            lang === 'ar'
              ? 'الدرس ده مش موجود حالياً. ارجع للرئيسية وتصفح باقي المواد.'
              : 'This lesson could not be found. Head back home to browse available subjects.'
          }
          actionLabel={t.common.backToHome}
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

  const lectureSessionKey = buildLectureSessionKey(subject.id, lesson.id);
  const lectureQuizSummary = getQuizSessionSummary(lectureSessionKey, lessonQuestions);

  const tabs: Array<{ id: LessonTab; label: string; count?: number; resumeText?: string }> = [
    { id: 'explanation', label: t.lecture.tabBreakdown },
    {
      id: 'formulas',
      label: lang === 'ar' ? 'القوانين والملخص' : 'Formulas & Summary',
      count: lesson.formulas?.length ?? 0,
    },
    { id: 'errata', label: t.lecture.tabErrata, count: lesson.errata?.length ?? 0 },
    { id: 'examples', label: t.lecture.tabExamples, count: lesson.workedExamples?.length ?? 0 },
    {
      id: 'quiz',
      label: t.lecture.tabQuiz,
      count: lessonQuestions.length,
      resumeText: lectureQuizSummary
        ? t.quiz.progressBadge(lectureQuizSummary.answeredCount, lectureQuizSummary.totalCount)
        : undefined,
    },
  ];

  const activeTabLabel = tabs.find((tb) => tb.id === activeTab)?.label ?? t.lecture.tabBreakdown;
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
    <div dir={isRTL ? 'rtl' : 'ltr'} className="pb-20 pt-4">
      {/* Sleek glowing top scroll reading progress bar anchored strictly to viewport top */}
      {createPortal(
        <div
          aria-hidden="true"
          className="print-hide pointer-events-none fixed top-0 left-0 right-0 h-[3px] z-[60] bg-transparent"
        >
          <div
            className="reading-progress-bar h-full w-full bg-gradient-to-r from-[#3B82F6] via-[#06B6D4] to-[#10B981]"
            style={{ transform: `scaleX(${Math.max(0.02, scrollPct / 100)})` }}
          />
        </div>,
        document.body
      )}

      <div className="flex items-start gap-6">
        {/* Collapsible module sidebar */}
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
                <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                <span dir={isRTL ? 'rtl' : 'ltr'} className={isRTL ? '' : 'ltr-isolate'}>
                  {isRTL && subject.titleAr ? subject.titleAr : subject.title}
                </span>
              </button>

              <div className="print-hide flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  title={t.common.printPdf}
                  aria-label={t.common.printPdf}
                  className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-white/[0.1] bg-[#070B14]/80 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.common.printPdf}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleBookmark(subject.id, lesson.id);
                    onToast(
                      isBookmarked
                        ? lang === 'ar'
                          ? 'اتشال من المحفوظات'
                          : 'Removed from bookmarks'
                        : lang === 'ar'
                        ? 'اتحفظ الدرس في قائمتك'
                        : 'Saved to bookmarks',
                      'info'
                    );
                  }}
                  aria-pressed={isBookmarked}
                  className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    isBookmarked
                      ? 'border-[#06B6D4]/45 bg-[#06B6D4]/15 text-[#22D3EE]'
                      : 'border-white/[0.1] bg-[#070B14]/80 text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">
                    {isBookmarked
                      ? lang === 'ar'
                        ? 'محفوظ'
                        : 'Saved'
                      : lang === 'ar'
                      ? 'حفظ'
                      : 'Save'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleComplete(subject.id, lesson.id);
                    if (!isCompleted) {
                      onCelebrate?.();
                      onToast(t.lecture.markedCompleteToast, 'success');
                    } else {
                      onToast(t.lecture.unmarkedCompleteToast, 'info');
                    }
                  }}
                  aria-pressed={isCompleted}
                  className={`active:scale-[0.97] inline-flex items-center gap-1.5 px-3.5 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isCompleted
                      ? 'bg-[#10B981] text-[#070B14] shadow-[0_0_16px_-4px_rgba(16,185,129,0.65)] hover:bg-[#059669]'
                      : 'btn-primary-tech'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isCompleted ? t.lecture.completedBadge : t.lecture.markComplete}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
              <span dir="ltr" className="ltr-isolate">{mod.title}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3" aria-hidden="true" />
                <span className="font-mono ltr-isolate">{lesson.estimatedMinutes}</span>
                <span>{lang === 'ar' ? 'دقائق قراءة' : 'min read'}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#06B6D4]/30 bg-[#06B6D4]/10 text-[10px] font-semibold text-[#67E8F9]">
                {t.lecture.bilingualPill}
              </span>
            </div>

            <div className="space-y-1.5">
              <h1
                dir="ltr"
                className={`ltr-isolate font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight leading-tight ${
                  isRTL ? 'text-right' : 'text-left'
                }`}
              >
                {lesson.title}
              </h1>
              {lesson.titleAr && (
                <p dir="rtl" className={`text-base text-[#94A3B8] ${isRTL ? 'text-right' : 'text-left'}`}>
                  {lesson.titleAr}
                </p>
              )}
            </div>

            {/* Sliding animated underline tab bar — dir="ltr" keeps offsetLeft rock-solid in both AR and EN */}
            <div
              ref={tabListRef}
              dir="ltr"
              role="tablist"
              aria-label={lang === 'ar' ? 'أقسام الدرس' : 'Lesson sections'}
              className={`print-hide relative flex ${
                isRTL ? 'flex-row-reverse' : 'flex-row'
              } items-center justify-start gap-1 border-b border-white/[0.1] -mx-2 px-2 overflow-x-auto pt-2`}
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabBtnRefs.current[tab.id] = el;
                    }}
                    dir={isRTL ? 'rtl' : 'ltr'}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`active:scale-[0.97] relative inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active ? 'text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.resumeText ? (
                      <span
                        className="quiz-resume-banner quiz-resume-text ltr-isolate tabular-nums text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-md border border-[#06B6D4]/30 bg-[#06B6D4]/12 text-[#67E8F9]"
                      >
                        {tab.resumeText}
                      </span>
                    ) : typeof tab.count === 'number' && tab.count > 0 ? (
                      <span
                        className={`ltr-isolate tabular-nums text-[10px] font-mono px-1.5 py-0.5 rounded-md transition-colors ${
                          tab.id === 'errata'
                            ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                            : active
                            ? 'bg-[#06B6D4]/25 text-[#22D3EE]'
                            : 'bg-white/[0.06] text-[#94A3B8]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              {/* Single sliding underline highlight */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-gradient-to-r from-[#3B82F6] via-[#06B6D4] to-[#10B981] shadow-[0_0_10px_rgba(6,182,212,0.85)] ${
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
          <div key={activeTab} className="animate-panel-enter">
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
                  title={lang === 'ar' ? 'مفيش قوانين مضافة للدرس ده' : 'No formulas added yet'}
                  description={
                    lang === 'ar'
                      ? 'لو الدرس فيه قوانين أو ملخصات سريعة هتظهر هنا على طول.'
                      : 'Key formulas and summary rules for this lesson will appear here.'
                  }
                />
              ) : (
                lesson.formulas.map((f) => (
                  <div
                    key={f.id}
                    className="surface-card rounded-2xl p-5 sm:p-6 space-y-3"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 dir="ltr" className="ltr-isolate text-base font-bold text-[#F8FAFC]">
                        {f.title}
                      </h3>
                      {f.titleAr && (
                        <span className="text-xs text-[#94A3B8]">{f.titleAr}</span>
                      )}
                    </div>
                    <div
                      dir="ltr"
                      className="ltr-isolate rounded-xl border border-[#06B6D4]/25 bg-[#070B14] px-4 py-3.5 font-mono text-sm sm:text-base text-[#F8FAFC] overflow-x-auto text-left"
                    >
                      <MathFormula expression={f.expression} />
                    </div>
                    {(f.variables || f.note) && (
                      <div className="text-xs text-[#94A3B8] space-y-1">
                        {f.variables && (
                          <p dir="auto" className="text-[#CBD5E1] text-start">
  <MathText text={f.variables} />
</p>
                        )}
                        {f.note && (
                          <p className="leading-relaxed">
                            <MathText text={f.note} />
                          </p>
                        )}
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
                  title={t.lecture.noErrataTitle}
                  description={t.lecture.noErrataDesc}
                />
              ) : (
                lesson.errata.map((err) => (
                  <div
                    key={err.id}
                    className={`rounded-2xl border border-[#F59E0B]/35 ${
                      isRTL ? 'border-r-4 border-r-[#F59E0B]' : 'border-l-4 border-l-[#F59E0B]'
                    } bg-gradient-to-br from-[#F59E0B]/12 via-[#0F1624]/92 to-[#0F1624]/96 p-5 sm:p-6 space-y-4 shadow-lg shadow-black/20`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F59E0B]">
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span dir="ltr" className="ltr-isolate">{err.sourceRef}</span>
                    </div>
                    {/* Side-by-side Written vs Correct diff boxes */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 ltr-isolate" dir="ltr">
                      <div className="rounded-xl border border-[#EF4444]/35 bg-[#070B14] p-4 space-y-1.5 text-left">
                        <span
                          dir={isRTL ? 'rtl' : 'ltr'}
                          className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EF4444]/15 text-[#F87171]"
                        >
                          {lang === 'ar' ? '− المكتوب في السلايد' : '− Written in Slide'}
                        </span>
                        <p
                          dir="auto"
                          className={`text-start text-xs sm:text-sm text-[#FCA5A5] break-words leading-relaxed ${
                            /[\u0600-\u06FF]/.test(err.written) ? 'font-arabic' : 'font-mono'
                          }`}
                        >
                          <MathText text={err.written} />
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#10B981]/35 bg-[#070B14] p-4 space-y-1.5 text-left">
                        <span
                          dir={isRTL ? 'rtl' : 'ltr'}
                          className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#10B981]/15 text-[#34D399]"
                        >
                          {lang === 'ar' ? '+ التصحيح' : '+ Correct'}
                        </span>
                        <p
                          dir="auto"
                          className={`text-start text-xs sm:text-sm text-[#86EFAC] break-words leading-relaxed ${
                            /[\u0600-\u06FF]/.test(err.correct) ? 'font-arabic' : 'font-mono'
                          }`}
                        >
                          <MathText text={err.correct} />
                        </p>
                      </div>
                    </div>
                    <p dir="auto" className="text-sm text-[#E2E8F0] leading-relaxed">
                      <MathText text={err.note} />
                    </p>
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
                  title={t.lecture.noExamplesTitle}
                  description={t.lecture.noExamplesDesc}
                />
              ) : (
                lesson.workedExamples.map((ex) => {
                  const isOpen = Boolean(openSolutions[ex.id]);
                  return (
                    <div key={ex.id} className="surface-card rounded-2xl overflow-hidden">
                      <div className="p-5 sm:p-6 space-y-3">
                        <h3
                          dir="auto"
                          className="text-base font-bold text-[#F8FAFC] text-start"
                        >
                          {ex.title}
                        </h3>
                        <p dir="auto" className="text-sm text-[#E2E8F0] leading-relaxed text-start">
                          <MathText text={ex.prompt} />
                        </p>
                        <button
                          type="button"
                          onClick={() => toggleExample(ex.id)}
                          aria-expanded={isOpen}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-white/[0.1] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/50 transition-colors cursor-pointer"
                        >
                          <ChevronDown
                            className={`w-4 h-4 text-[#22D3EE] transition-transform duration-200 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {isOpen
                              ? lang === 'ar'
                                ? 'إخفاء الحل بالخطوات'
                                : 'Hide Step-by-Step Solution'
                              : lang === 'ar'
                              ? 'إظهار الحل بالخطوات'
                              : 'Show Step-by-Step Solution'}
                          </span>
                        </button>
                      </div>

                      {/* Smooth accordion expand */}
                      <div className="accordion-content" data-open={isOpen ? 'true' : 'false'}>
                        <div className="accordion-inner">
                          <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-white/[0.08] bg-[#070B14]/65 space-y-4">
                            <BlockRenderer
                              blocks={ex.steps}
                              language={language}
                              onCopied={(msg) => onToast(msg, 'success')}
                            />
                            <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-sm">
                              <span className="text-[#94A3B8]">
                                {lang === 'ar' ? 'الناتج النهائي' : 'Final Answer'}
                              </span>
                              <span
                                dir="auto"
                                className={`font-semibold text-[#34D399] px-3 py-1 rounded-lg bg-[#10B981]/12 border border-[#10B981]/30 ${
                                  /[\u0600-\u06FF]/.test(ex.finalAnswer)
                                    ? 'font-arabic'
                                    : 'ltr-isolate font-mono'
                                }`}
                              >
                                <MathText text={ex.finalAnswer} />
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
                sessionKey={lectureSessionKey}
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
          </div>

          {/* Subtle Report Issue footer */}
          <div className="print-hide flex items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
            <span className="text-[11px] text-[#64748B]">
              {lang === 'ar'
                ? 'لقيت غلطة أو خطوة محتاجة تعديل؟'
                : 'Spotted a typo or a step that needs fixing?'}
            </span>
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
            aria-label={lang === 'ar' ? 'التنقل بين الدروس' : 'Lesson navigation'}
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
                className={`surface-card-interactive inline-flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer ${
                  isRTL ? 'text-right' : 'text-left'
                }`}
              >
                <ArrowLeft className="w-4 h-4 text-[#22D3EE] shrink-0 rtl:rotate-180" aria-hidden="true" />
                <div>
                  <p className="text-[11px] text-[#94A3B8]">{t.lecture.prevLesson}</p>
                  <p dir="ltr" className="ltr-isolate text-xs font-semibold text-[#F8FAFC]">
                    {prevEntry.lesson.title}
                  </p>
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
                className={`surface-card-interactive inline-flex items-center justify-end gap-3 px-4 py-3 rounded-xl cursor-pointer ${
                  isRTL ? 'text-left' : 'text-right'
                }`}
              >
                <div>
                  <p className="text-[11px] text-[#94A3B8]">{t.lecture.nextLesson}</p>
                  <p dir="ltr" className="ltr-isolate text-xs font-semibold text-[#F8FAFC]">
                    {nextEntry.lesson.title}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#22D3EE] shrink-0 rtl:rotate-180" aria-hidden="true" />
              </button>
            )}
          </nav>
        </div>

        {/* Sticky outline, mastery rings & Mini-Quiz CTA panel */}
        <aside className="print-hide hidden xl:flex flex-col gap-4 w-64 shrink-0 sticky top-20">
          {/* Current lecture progress */}
          <div className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-medium text-[#94A3B8]">
                {lang === 'ar' ? 'تقدم الدرس' : 'Lesson Progress'}
              </p>
              <p
                className={`ltr-isolate font-mono text-lg font-bold text-[#F8FAFC] tabular-nums ${
                  isRTL ? 'text-right' : 'text-left'
                }`}
              >
                {readingPct}%
              </p>
              <p className="text-[11px] text-[#94A3B8]">
                {isCompleted
                  ? t.subject.completed
                  : lang === 'ar'
                  ? `فاتح: ${activeTabLabel}`
                  : `Viewing: ${activeTabLabel}`}
              </p>
            </div>
            <ProgressRing
              value={readingPct}
              size={48}
              strokeWidth={4.5}
              color={isCompleted ? '#10B981' : '#06B6D4'}
            />
          </div>

          {/* Quick jump links */}
          <div className="surface-card rounded-2xl p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#F8FAFC]">{t.lecture.tocTitle}</p>
            <nav className="space-y-1" aria-label={t.lecture.tocTitle}>
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`block w-full ${
                    isRTL ? 'text-right' : 'text-left'
                  } text-xs px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#06B6D4]/20 text-[#22D3EE] font-medium'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {headings.length > 0 && activeTab === 'explanation' && (
              <>
                <hr className="border-white/[0.08]" />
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
              <p className="text-xs font-semibold text-[#F8FAFC]">
                {lang === 'ar' ? 'مهارات مرتبطة' : 'Linked Skills'}
              </p>
              <div className="space-y-2">
                {lesson.skillIds.map((sid) => {
                  const metric = progress.skillMetrics[sid];
                  const status = getSkillStatus(metric);
                  const sk = subject.skills.find((x) => x.id === sid);
                  const color =
                    status === 'mastered'
                      ? '#10B981'
                      : status === 'needs_review'
                      ? '#F59E0B'
                      : status === 'in_progress'
                      ? '#06B6D4'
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
                      className={`w-full ${
                        isRTL ? 'text-right' : 'text-left'
                      } flex items-center gap-2.5 p-2 rounded-lg bg-[#070B14]/80 border border-white/[0.06] hover:border-[#06B6D4]/40 transition-colors cursor-pointer`}
                    >
                      <ProgressRing
                        value={metric?.masteryScore ?? 0}
                        size={30}
                        strokeWidth={3}
                        color={color}
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          dir="ltr"
                          className={`ltr-isolate text-[11px] font-medium text-[#F8FAFC] truncate ${
                            isRTL ? 'text-right' : 'text-left'
                          }`}
                        >
                          {sk?.name ?? sid}
                        </p>
                        <p className="text-[10px] text-[#94A3B8] truncate">
                          {status === 'mastered'
                            ? t.subject.mastered
                            : status === 'needs_review'
                            ? t.subject.needsReview
                            : t.subject.practiceSkill}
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
            <div className="rounded-2xl border border-[#06B6D4]/30 bg-gradient-to-br from-[#06B6D4]/14 via-[#0F1624] to-[#0F1624] p-4 space-y-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#F8FAFC]">{t.lecture.practiceCtaTitle}</p>
                <p className="text-[11px] text-[#CBD5E1]/85 leading-relaxed">
                  {lang === 'ar' ? (
                    lessonQuestions.length === 1 ? (
                      'سؤال واحد متلخبط مربوط مباشرة بالدرس ده.'
                    ) : lessonQuestions.length === 2 ? (
                      'سؤالين متلخبطين مربوطين مباشرة بالدرس ده.'
                    ) : lessonQuestions.length >= 3 && lessonQuestions.length <= 10 ? (
                      <>
                        <span className="font-mono ltr-isolate">{lessonQuestions.length}</span> أسئلة متلخبطة مربوطة مباشرة بالدرس ده.
                      </>
                    ) : (
                      <>
                        <span className="font-mono ltr-isolate">{lessonQuestions.length}</span> سؤال متلخبط مربوط مباشرة بالدرس ده.
                      </>
                    )
                  ) : (
                    <>
                      <span className="font-mono ltr-isolate">{lessonQuestions.length}</span> shuffled{' '}
                      {lessonQuestions.length === 1 ? 'question' : 'questions'} linked directly to this lecture.
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('quiz')}
                className="btn-primary-tech w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                <span>{t.lecture.practiceCtaBtn(lessonQuestions.length)}</span>
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
