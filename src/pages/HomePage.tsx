import { useMemo } from 'react';
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Clock,
  Code2,
  Cpu,
  Flame,
  GraduationCap,
  Play,
  Search,
  Sigma,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import {
  getAllSubjects,
  getOrderedLessons,
  getSubjectById,
} from '../data/registry';
import { DashboardStrip } from '../components/DashboardStrip';
import { ProgressRing } from '../components/ProgressRing';
import { handleCardSpotlight } from '../utils/spotlight';
import { lessonKey, type StudentProgress } from '../types/progress';
import type { RouteView } from '../engine/router';

interface HomePageProps {
  progress: StudentProgress;
  vaultCount?: number;
  onNavigate: (route: RouteView) => void;
  onOpenCommandPalette: () => void;
  onOpenCreatorModal: () => void;
  onOpenSkillRemediation: (subjectId: string, skillId: string) => void;
  onToast?: (message: string, variant?: 'success' | 'info' | 'warning') => void;
}

function getSubjectTheme(subjectId: string, isActive: boolean) {
  if (subjectId === 'computer-programming-1') {
    return {
      icon: Code2,
      box: 'bg-[#3B82F6]/12 border-[#3B82F6]/30 text-[#60A5FA] ring-1 ring-[#3B82F6]/15',
      hoverBorder: 'hover:border-[#3B82F6]/45',
      progressBar: 'bg-gradient-to-r from-[#3B82F6] to-[#06B6D4]',
      glowDot: 'bg-[#3B82F6]',
    };
  }
  if (subjectId === 'intro-computing-tech') {
    return {
      icon: Cpu,
      box: 'bg-[#06B6D4]/12 border-[#06B6D4]/30 text-[#22D3EE] ring-1 ring-[#06B6D4]/15',
      hoverBorder: 'hover:border-[#06B6D4]/45',
      progressBar: 'bg-gradient-to-r from-[#06B6D4] to-[#10B981]',
      glowDot: 'bg-[#06B6D4]',
    };
  }
  if (subjectId === 'calculus') {
    return {
      icon: Sigma,
      box: isActive
        ? 'bg-[#10B981]/12 border-[#10B981]/30 text-[#34D399] ring-1 ring-[#10B981]/15'
        : 'bg-[#10B981]/8 border-[#10B981]/18 text-[#6EE7B7]/80',
      hoverBorder: isActive ? 'hover:border-[#10B981]/45' : 'hover:border-white/[0.18]',
      progressBar: 'bg-[#10B981]',
      glowDot: 'bg-[#10B981]',
    };
  }
  if (subjectId === 'physics') {
    return {
      icon: Flame,
      box: isActive
        ? 'bg-[#F59E0B]/12 border-[#F59E0B]/30 text-[#FBBF24] ring-1 ring-[#F59E0B]/15'
        : 'bg-[#F59E0B]/8 border-[#F59E0B]/18 text-[#FCD34D]/75',
      hoverBorder: isActive ? 'hover:border-[#F59E0B]/45' : 'hover:border-white/[0.18]',
      progressBar: 'bg-[#F59E0B]',
      glowDot: 'bg-[#F59E0B]',
    };
  }
  return {
    icon: BookOpen,
    box: 'bg-white/[0.04] border-white/[0.1] text-[#94A3B8]',
    hoverBorder: 'hover:border-white/[0.2]',
    progressBar: 'bg-[#06B6D4]',
    glowDot: 'bg-[#94A3B8]',
  };
}

function cleanStudentDescription(text: string): string {
  return text.replace(/\s*prepared as a modular JSON shell\.?/i, '.');
}

function formatArabicCount(count: number, one: string, few: string, many: string): string {
  if (count === 1) return one;
  if (count >= 3 && count <= 10) return `${count} ${few}`;
  return `${count} ${many}`;
}

export function HomePage({
  progress,
  vaultCount = 0,
  onNavigate,
  onOpenCommandPalette,
  onOpenCreatorModal,
  onOpenSkillRemediation,
  onToast,
}: HomePageProps) {
  const subjects = getAllSubjects();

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
    <div className="space-y-9 sm:space-y-10 pb-24 md:pb-16 pt-3 sm:pt-5">
      {/* Hero + Continue Studying Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Hero Card */}
        <div
          onMouseMove={handleCardSpotlight}
          className="lg:col-span-7 surface-card spotlight-card rounded-2xl p-5 sm:p-7 flex flex-col justify-between gap-6 relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-12 w-72 h-72 rounded-full bg-[#06B6D4]/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 w-60 h-60 rounded-full bg-[#10B981]/8 blur-3xl"
          />

          <div className="relative space-y-4">
            <div dir="rtl" className="flex items-center justify-start">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#06B6D4]/12 border border-[#06B6D4]/28 text-[#22D3EE]">
                <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>فاينل الترم الأول</span>
              </span>
            </div>

            <div className="space-y-3">
              <h1
                dir="ltr"
                className="ltr-isolate font-display text-2xl sm:text-3xl lg:text-[2.15rem] font-extrabold text-[#F8FAFC] leading-[1.18] tracking-[-0.025em] balance-text text-left"
              >
                Survive Term 1 Finals —{' '}
                <span className="bg-gradient-to-r from-[#38BDF8] via-[#22D3EE] to-[#34D399] bg-clip-text text-transparent">
                  one place, zero noise.
                </span>
              </h1>

              <p
                dir="rtl"
                className="text-sm sm:text-[15.5px] text-[#E2E8F0] leading-[1.75] text-right font-medium"
              >
                كل شرح المحاضرات، حلول الشيتات، وتدريبات سريعة في مكان واحد عشان تلم المنهج وتدخل الفاينل وإنت مطمّن.
              </p>

              <p
                dir="ltr"
                className="ltr-isolate text-xs text-[#94A3B8] leading-relaxed text-left"
              >
                Built for SIM first-year finals — organized, fast, distraction-free.
              </p>
            </div>
          </div>

          <div dir="rtl" className="relative flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="btn-primary-tech btn-shimmer active:scale-[0.97] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
              <span>ابدأ مذاكرة</span>
            </button>

            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-white/[0.1] bg-[#070B14]/75 text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
              <span>بحث سريع</span>
              <kbd className="ltr-isolate hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-[#0F1624] border border-white/[0.08] text-[10px] font-mono text-[#94A3B8]">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              dir="ltr"
              onClick={onOpenCreatorModal}
              className="ltr-isolate sparkles-btn active:scale-[0.97] inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium border border-[#06B6D4]/22 bg-[#06B6D4]/[0.06] text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/50 hover:bg-[#06B6D4]/12 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="sparkles-icon w-3.5 h-3.5 text-[#22D3EE] shrink-0" aria-hidden="true" />
              <span>Who made this peak?</span>
            </button>
          </div>
        </div>

        {/* Continue Studying Card */}
        <div
          dir="rtl"
          onMouseMove={handleCardSpotlight}
          className="lg:col-span-5 surface-card spotlight-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 relative overflow-hidden"
        >
          <div className="relative flex items-start justify-between gap-3.5">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-semibold text-[#22D3EE]">
                كمّل من مكان ما وقفت
              </p>
              {resumeTarget?.isResume ? (
                <>
                  <h2
                    dir="ltr"
                    className="ltr-isolate text-base sm:text-lg font-bold text-[#F8FAFC] leading-snug line-clamp-2 text-right"
                  >
                    {resumeTarget.lesson.title}
                  </h2>
                  <p dir="ltr" className="ltr-isolate text-xs text-[#94A3B8] truncate text-right">
                    {resumeTarget.subject.title}
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-base sm:text-lg font-bold text-[#F8FAFC] leading-snug">
                    جاهز تبدأ أول درس؟
                  </h2>
                  <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                    ابدأ أول درس دلوقتي عشان نسجّل تقدمك هنا أول بأول.
                  </p>
                </>
              )}
            </div>
            {resumeTarget && (
              <ProgressRing
                value={resumeTarget.pct}
                size={46}
                strokeWidth={4}
                color={resumeTarget.pct >= 100 ? '#10B981' : '#06B6D4'}
                trackColor="rgba(255,255,255,0.08)"
                showValue
                label={`${resumeTarget.pct}% نسبة إنجاز المادة`}
              />
            )}
          </div>

          {resumeTarget && (
            <div className="relative rounded-xl border border-white/[0.07] bg-[#070B14]/65 p-4 space-y-3.5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
                    <span>{resumeTarget.lesson.estimatedMinutes} دقائق قراءة</span>
                  </span>
                  <span className="text-[#E2E8F0] tabular-nums font-medium">
                    <span className="font-mono ltr-isolate">
                      {resumeTarget.doneCount}/{resumeTarget.totalCount}
                    </span>{' '}
                    مكتمل
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#0F1624] overflow-hidden">
                  <div
                    className={`h-full rounded-full progress-fill-animated ${
                      resumeTarget.pct >= 100
                        ? 'bg-[#10B981] progress-glow-green'
                        : 'bg-gradient-to-r from-[#2563EB] via-[#06B6D4] to-[#10B981] progress-glow-blue'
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
                  className="group/open active:scale-[0.97] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-[#141D2F] border border-white/[0.1] text-[#F8FAFC] hover:border-[#06B6D4]/55 hover:bg-[#19253D] transition-all cursor-pointer"
                >
                  <span>{resumeTarget.isResume ? 'كمّل الدرس' : 'ابدأ أول درس'}</span>
                  <ArrowLeft
                    className="w-3.5 h-3.5 transition-transform duration-150 group-hover/open:-translate-x-[3px]"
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
                  className="active:scale-[0.97] px-3.5 py-2.5 rounded-lg text-xs font-medium border border-white/[0.08] bg-transparent text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-white/[0.18] transition-all cursor-pointer whitespace-nowrap"
                >
                  خطة المادة
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4 Compact Animated Glass Stats Tiles + Remediation Banner */}
      <DashboardStrip
        progress={progress}
        onOpenSkillRemediation={onOpenSkillRemediation}
        onStartWeakQuiz={() => onNavigate({ name: 'assessment', mode: 'weak' })}
      />

      {/* NEW Compact Quick Tools Strip */}
      <section dir="rtl" aria-label="أدوات سريعة للمذاكرة" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onMouseMove={handleCardSpotlight}
          onClick={() => onNavigate({ name: 'exam' })}
          className="group spotlight-card surface-card-interactive rounded-2xl p-5 text-right flex items-start gap-3.5 h-full cursor-pointer"
        >
          <span className="w-11 h-11 rounded-xl bg-[#06B6D4]/12 border border-[#06B6D4]/30 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:shadow-[0_0_20px_-4px_rgba(6,182,212,0.5)]">
            <Timer className="w-5 h-5 text-[#22D3EE]" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-[15px] font-bold text-[#F8FAFC]">محاكي الامتحان</h3>
              <ArrowLeft
                className="w-3.5 h-3.5 text-[#64748B] group-hover:text-[#22D3EE] transition-all group-hover:-translate-x-0.5 shrink-0"
                aria-hidden="true"
              />
            </div>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              امتحان بوقت وتقرير نقاط ضعفك
            </p>
          </div>
        </button>

        <button
          type="button"
          onMouseMove={handleCardSpotlight}
          onClick={() => onNavigate({ name: 'mistakes' })}
          className="group spotlight-card surface-card-interactive rounded-2xl p-5 text-right flex items-start gap-3.5 h-full cursor-pointer hover:border-[#F59E0B]/40"
        >
          <span className="w-11 h-11 rounded-xl bg-[#F59E0B]/12 border border-[#F59E0B]/30 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:shadow-[0_0_20px_-4px_rgba(245,158,11,0.45)]">
            <Archive className="w-5 h-5 text-[#FBBF24]" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="text-sm sm:text-[15px] font-bold text-[#F8FAFC] truncate">
                  كراسة الغلطات
                </h3>
                {vaultCount > 0 && (
                  <span className="ltr-isolate px-2 py-0.5 rounded-full bg-[#F59E0B] text-[#070B14] font-mono text-[10px] font-bold tabular-nums leading-none shrink-0">
                    {vaultCount}
                  </span>
                )}
              </div>
              <ArrowLeft
                className="w-3.5 h-3.5 text-[#64748B] group-hover:text-[#FBBF24] transition-all group-hover:-translate-x-0.5 shrink-0"
                aria-hidden="true"
              />
            </div>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              كل سؤال غلطت فيه للمراجعة السريعة
            </p>
          </div>
        </button>

        <button
          type="button"
          onMouseMove={handleCardSpotlight}
          onClick={() => onNavigate({ name: 'lab', tab: 'converter' })}
          className="group spotlight-card surface-card-interactive rounded-2xl p-5 text-right flex items-start gap-3.5 h-full cursor-pointer hover:border-[#10B981]/45"
        >
          <span className="w-11 h-11 rounded-xl bg-[#10B981]/12 border border-[#10B981]/30 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:shadow-[0_0_20px_-4px_rgba(16,185,129,0.5)]">
            <Cpu className="w-5 h-5 text-[#34D399]" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-[15px] font-bold text-[#F8FAFC] truncate">
                مختبر <span dir="ltr" className="ltr-isolate font-display">Computing Tech</span>
              </h3>
              <ArrowLeft
                className="w-3.5 h-3.5 text-[#64748B] group-hover:text-[#34D399] transition-all group-hover:-translate-x-0.5 shrink-0"
                aria-hidden="true"
              />
            </div>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              تحويل أنظمة
              <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
              <span dir="ltr" className="ltr-isolate font-mono">2&apos;s Complement</span>
              <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
              <span dir="ltr" className="ltr-isolate font-mono">Huffman</span>
            </p>
          </div>
        </button>
      </section>

      {/* First-Year Subjects Grid */}
      <section dir="rtl" id="subjects-section" aria-label="مواد الترم الأول" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#F8FAFC] tracking-tight">
              مواد الترم الأول
            </h2>
            <p className="text-sm text-[#94A3B8] mt-0.5">
              اختار المادة وابدأ شرح أو كويز سريع
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'explore' })}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE] hover:text-[#67E8F9] transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>كل القوانين والملخصات</span>
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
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
            const theme = getSubjectTheme(subject.id, isActive);
            const SubjectIcon = theme.icon;

            if (!isActive) {
              return (
                <article
                  key={subject.id}
                  onMouseMove={handleCardSpotlight}
                  onClick={() => onNavigate({ name: 'subject', subjectId: subject.id })}
                  style={{ '--stagger': idx } as React.CSSProperties}
                  className={`group animate-stagger-item spotlight-card h-full rounded-2xl border border-dashed border-white/[0.11] bg-[#0B111E]/75 backdrop-blur-md p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all ${theme.hoverBorder} hover:-translate-y-0.5 cursor-pointer`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${theme.box}`}
                      >
                        <SubjectIcon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {subject.code && (
                          <span className="ltr-isolate font-mono text-[11px] px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.07] text-[#94A3B8]">
                            {subject.code}
                          </span>
                        )}
                        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[#94A3B8]">
                          قريباً
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <h3
                        dir="ltr"
                        className="ltr-isolate text-base sm:text-lg font-display font-bold text-[#E2E8F0] leading-snug text-right"
                      >
                        {subject.title}
                      </h3>
                      <p
                        dir="ltr"
                        className="ltr-isolate text-xs sm:text-sm text-[#94A3B8] leading-relaxed line-clamp-2 text-right"
                      >
                        {cleanStudentDescription(subject.description)}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-white/[0.06] flex items-center justify-between gap-3">
                    <span className="text-xs text-[#64748B]">بنجهّز المحاضرات والشيتات</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate({ name: 'subject', subjectId: subject.id });
                      }}
                      className="active:scale-[0.97] inline-flex items-center gap-1 text-xs font-medium text-[#94A3B8] group-hover:text-[#F8FAFC] transition-all cursor-pointer"
                    >
                      <span>معاينة</span>
                      <ArrowLeft
                        className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-[3px]"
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
                className={`group animate-stagger-item surface-card-interactive spotlight-card h-full rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 cursor-pointer ${theme.hoverBorder}`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${theme.box}`}
                    >
                      <SubjectIcon className="w-5 h-5" aria-hidden="true" />
                    </span>

                    <div className="flex items-center gap-2 shrink-0">
                      {subject.code && (
                        <span className="ltr-isolate font-mono text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#070B14] border border-white/[0.08] text-[#94A3B8]">
                          {subject.code}
                        </span>
                      )}
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-[#10B981]/12 border border-[#10B981]/28 text-[#34D399]">
                        متاح الآن
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3
                      dir="ltr"
                      className="ltr-isolate text-base sm:text-lg font-display font-bold text-[#F8FAFC] leading-snug text-right"
                    >
                      {subject.title}
                    </h3>
                    <p className="text-xs text-[#94A3B8] font-medium tabular-nums">
                      <span>{formatArabicCount(totalLessons, 'محاضرة', 'محاضرات', 'محاضرة')}</span>
                      <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
                      <span>
                        {formatArabicCount(subject.questionBank.length, 'سؤال', 'أسئلة', 'سؤال')}
                      </span>
                      <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
                      <span className="text-[#CBD5E1]">
                        <span className="font-mono ltr-isolate">{pct}%</span> منجز
                      </span>
                    </p>
                    <p
                      dir="ltr"
                      className="ltr-isolate text-xs sm:text-sm text-[#94A3B8] leading-relaxed line-clamp-2 pt-0.5 text-right"
                    >
                      {subject.description}
                    </p>
                  </div>
                </div>

                {/* Footer row: slim progress bar | كويز | ابدأ/كمّل */}
                <div className="pt-3.5 border-t border-white/[0.07] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-1 max-w-[155px] min-w-[60px]">
                    <div className="flex-1 h-1.5 rounded-full bg-[#070B14] overflow-hidden">
                      <div
                        className={`h-full rounded-full progress-fill-animated ${theme.progressBar} ${
                          pct > 0 ? 'progress-glow-green' : ''
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="ltr-isolate text-xs font-mono text-[#94A3B8] tabular-nums shrink-0">
                      {pct}%
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!hasQuestions}
                      title={
                        hasQuestions
                          ? `كويز سريع (${subject.questionBank.length} سؤال)`
                          : 'أسئلة الكويز قريباً'
                      }
                      aria-label={
                        hasQuestions
                          ? `ابدأ كويز ${subject.title}`
                          : `كويز ${subject.title} قريباً`
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!hasQuestions) {
                          onToast?.('أسئلة الكويز للمادة دي بتتجهز دلوقتي.', 'info');
                          return;
                        }
                        onNavigate({
                          name: 'assessment',
                          mode: 'subject',
                          subjectId: subject.id,
                        });
                      }}
                      className={`active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all whitespace-nowrap shrink-0 ${
                        hasQuestions
                          ? 'border-[#06B6D4]/35 bg-[#06B6D4]/10 text-[#67E8F9] hover:border-[#10B981]/55 hover:bg-[#10B981]/14 hover:text-[#6EE7B7] hover:shadow-[0_0_16px_-4px_rgba(16,185,129,0.5)] cursor-pointer'
                          : 'border-white/[0.06] bg-white/[0.02] text-[#64748B] opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>كويز</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate({ name: 'subject', subjectId: subject.id });
                      }}
                      className="active:scale-[0.97] inline-flex items-center gap-1 text-xs font-bold text-[#E2E8F0] group-hover:text-[#22D3EE] transition-all whitespace-nowrap shrink-0 cursor-pointer pr-1"
                    >
                      <span>{completedLessons > 0 ? 'كمّل' : 'ابدأ'}</span>
                      <ArrowLeft
                        className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-[3px]"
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
    </div>
  );
}
