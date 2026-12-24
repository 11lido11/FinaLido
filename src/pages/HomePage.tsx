import { useMemo } from 'react';
import {
  Archive,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock,
  Code2,
  Cpu,
  Flame,
  GraduationCap,
  MoonStar,
  Play,
  Search,
  Sigma,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import {
  getAllSubjects,
  getHomeStandaloneSubjects,
  getOrderedLessons,
  getSubjectById,
} from '../data/registry';
import {
  computeGroupStats,
  getAllSubjectGroups,
} from '../data/subjectGroups';
import { DashboardStrip } from '../components/DashboardStrip';
import { NextExamBanner } from '../components/NextExamBanner';
import { ProgressRing } from '../components/ProgressRing';
import { getExamCountdown, getExamForSubject, getExamLocalizedFields } from '../data/examSchedule';
import { formatRescueHoursLeft, getRescueWindowState } from '../engine/rescueMode';
import { useNow } from '../hooks/useNow';
import { useLanguage } from '../i18n/LanguageContext';
import { handleCardSpotlight } from '../utils/spotlight';
import { lessonKey, type StudentProgress } from '../types/progress';
import type { RouteView } from '../engine/router';

interface HomePageProps {
  progress: StudentProgress;
  vaultCount?: number;
  hiddenExamIds?: readonly string[];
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
    };
  }
  if (subjectId === 'intro-computing-tech') {
    return {
      icon: Cpu,
      box: 'bg-[#06B6D4]/12 border-[#06B6D4]/30 text-[#22D3EE] ring-1 ring-[#06B6D4]/15',
      hoverBorder: 'hover:border-[#06B6D4]/45',
      progressBar: 'bg-gradient-to-r from-[#06B6D4] to-[#10B981]',
    };
  }
  if (subjectId === 'calculus' || subjectId === 'math') {
    return {
      icon: Sigma,
      box: isActive
        ? 'bg-[#10B981]/12 border-[#10B981]/30 text-[#34D399] ring-1 ring-[#10B981]/15'
        : 'bg-[#10B981]/8 border-[#10B981]/18 text-[#6EE7B7]/80',
      hoverBorder: isActive ? 'hover:border-[#10B981]/45' : 'hover:border-white/[0.18]',
      progressBar: 'bg-[#10B981]',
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
    };
  }
  return {
    icon: BookOpen,
    box: 'bg-white/[0.04] border-white/[0.1] text-[#94A3B8]',
    hoverBorder: 'hover:border-white/[0.2]',
    progressBar: 'bg-[#06B6D4]',
  };
}

function cleanStudentDescription(text: string): string {
  return text.replace(/\s*prepared as a modular JSON shell\.?/i, '.');
}

export function HomePage({
  progress,
  vaultCount = 0,
  hiddenExamIds = [],
  onNavigate,
  onOpenCommandPalette,
  onOpenCreatorModal,
  onOpenSkillRemediation,
  onToast,
}: HomePageProps) {
  const { lang, isRTL, t } = useLanguage();
  const subjects = getAllSubjects();
  const homeStandaloneSubjects = getHomeStandaloneSubjects();
  const subjectGroups = getAllSubjectGroups();
  const nowMs = useNow(60_000);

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
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-9 sm:space-y-10 pb-24 md:pb-16 pt-3 sm:pt-5">
      {/* Hero + Continue Studying Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Hero Card */}
        <div
          onMouseMove={handleCardSpotlight}
          style={{ '--stagger': 0 } as React.CSSProperties}
          className="animate-stagger-item lg:col-span-7 surface-card spotlight-card rounded-2xl p-5 sm:p-7 flex flex-col justify-between gap-6 relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-36 -right-20 w-88 h-88 rounded-full bg-[radial-gradient(circle_closest-side,rgba(6,182,212,0.13)_0%,transparent_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 -left-24 w-72 h-72 rounded-full bg-[radial-gradient(circle_closest-side,rgba(16,185,129,0.11)_0%,transparent_100%)]"
          />

          <div className="relative space-y-4">
            <div className="flex items-center justify-start">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#06B6D4]/12 border border-[#06B6D4]/28 text-[#22D3EE]">
                <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.hero.badge}</span>
              </span>
            </div>

            <div className="space-y-3">
              {lang === 'ar' ? (
                <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.15rem] font-extrabold text-[#F8FAFC] leading-[1.3] tracking-[-0.015em] balance-text">
                  لمّ فاينل الترم الأول —{' '}
                  <span className="bg-gradient-to-r from-[#38BDF8] via-[#22D3EE] to-[#34D399] bg-clip-text text-transparent">
                    مكان واحد، صفر تشتيت.
                  </span>
                </h1>
              ) : (
                <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.15rem] font-extrabold text-[#F8FAFC] leading-[1.18] tracking-[-0.025em] balance-text">
                  Survive Term 1 Finals —{' '}
                  <span className="bg-gradient-to-r from-[#38BDF8] via-[#22D3EE] to-[#34D399] bg-clip-text text-transparent">
                    one place, zero noise.
                  </span>
                </h1>
              )}

              <p className="text-sm sm:text-[15.5px] text-[#E2E8F0] leading-[1.75] font-medium max-w-2xl">
                {t.hero.subtitle}
              </p>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="btn-primary-tech btn-shimmer active:scale-[0.97] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
              <span>{t.hero.primaryCta}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-white/[0.1] bg-[#070B14]/75 text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
              <span>{t.nav.search}</span>
              <kbd className="ltr-isolate hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-[#0F1624] border border-white/[0.08] text-[10px] font-mono text-[#94A3B8]">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onOpenCreatorModal}
              className="sparkles-btn active:scale-[0.97] inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium border border-[#06B6D4]/22 bg-[#06B6D4]/[0.06] text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/50 hover:bg-[#06B6D4]/12 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="sparkles-icon w-3.5 h-3.5 text-[#22D3EE] shrink-0" aria-hidden="true" />
              <span>{t.hero.creatorButton}</span>
            </button>
          </div>
        </div>

        {/* Continue Studying Card */}
        <div
          onMouseMove={handleCardSpotlight}
          style={{ '--stagger': 1 } as React.CSSProperties}
          className="animate-stagger-item lg:col-span-5 surface-card spotlight-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 relative overflow-hidden"
        >
          <div className="relative flex items-start justify-between gap-3.5">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-semibold text-[#22D3EE]">{t.hero.continueKicker}</p>
              {resumeTarget?.isResume ? (
                <>
                  <h2
                    dir="ltr"
                    className={`ltr-isolate text-base sm:text-lg font-bold text-[#F8FAFC] leading-snug line-clamp-2 ${
                      isRTL ? 'text-right' : 'text-left'
                    }`}
                  >
                    {resumeTarget.lesson.title}
                  </h2>
                  <p
                    dir={isRTL ? 'rtl' : 'ltr'}
                    className={`text-xs text-[#94A3B8] truncate ${
                      isRTL ? 'text-right' : 'text-left ltr-isolate'
                    }`}
                  >
                    {isRTL && resumeTarget.subject.titleAr
                      ? resumeTarget.subject.titleAr
                      : resumeTarget.subject.title}
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-base sm:text-lg font-bold text-[#F8FAFC] leading-snug">
                    {isRTL ? 'جاهز تبدأ أول درس؟' : 'Ready to start your first lecture?'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                    {isRTL
                      ? 'ابدأ أول درس دلوقتي عشان نسجّل تقدمك هنا أول بأول.'
                      : 'Open your first lecture so we can track your progress here.'}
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
                label={`${resumeTarget.pct}%`}
              />
            )}
          </div>

          {resumeTarget && (
            <div className="relative rounded-xl border border-white/[0.07] bg-[#070B14]/65 p-4 space-y-3.5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
                    <span>{t.common.minutesShort(resumeTarget.lesson.estimatedMinutes)}</span>
                  </span>
                  <span className="text-[#E2E8F0] tabular-nums font-medium inline-flex items-center gap-1.5">
                    <span dir="ltr" className="font-mono ltr-isolate">
                      {resumeTarget.doneCount} / {resumeTarget.totalCount}
                    </span>
                    <span>{isRTL ? 'مكتمل' : 'completed'}</span>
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
                  className="group/open active:scale-[0.97] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-[#141D2F] border border-white/[0.1] text-[#F8FAFC] hover:border-[#06B6D4]/55 hover:bg-[#19253D] transition-colors cursor-pointer"
                >
                  <span>{resumeTarget.isResume ? t.hero.continueLabel : t.subject.startFirst}</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-150 group-hover/open:translate-x-[3px] rtl:group-hover/open:-translate-x-[3px]"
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
                  className="active:scale-[0.97] px-3.5 py-2.5 rounded-lg text-xs font-medium border border-white/[0.08] bg-transparent text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-white/[0.18] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t.home.openSubject}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Stats Strip + Remediation Banner */}
      <div style={{ '--stagger': 2 } as React.CSSProperties} className="animate-stagger-item">
        <DashboardStrip
          progress={progress}
          onOpenSkillRemediation={onOpenSkillRemediation}
          onStartWeakQuiz={() => onNavigate({ name: 'assessment', mode: 'weak' })}
        />
      </div>

      {/* Next Exam Countdown Spotlight */}
      <div style={{ '--stagger': 3 } as React.CSSProperties} className="animate-stagger-item">
        <NextExamBanner hiddenExamIds={hiddenExamIds} onNavigate={onNavigate} />
      </div>

      {/* Quick Tools Strip (All 4 global study tools) */}
      <section aria-label={t.quickTools.sectionTitle} className="space-y-3">
        <h2 className="text-sm sm:text-base font-bold text-[#F8FAFC] tracking-tight">
          {t.quickTools.sectionTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onMouseMove={handleCardSpotlight}
            onClick={() => onNavigate({ name: 'schedule' })}
            style={{ '--stagger': 4 } as React.CSSProperties}
            className={`group animate-stagger-item spotlight-card surface-card-interactive rounded-2xl p-4 sm:p-5 ${
              isRTL ? 'text-right' : 'text-left'
            } flex items-start gap-3 h-full cursor-pointer hover:border-[#3B82F6]/45`}
          >
            <span className="w-10 h-10 rounded-xl bg-[#3B82F6]/12 border border-[#3B82F6]/30 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:shadow-[0_0_20px_-4px_rgba(59,130,246,0.5)]">
              <CalendarDays className="w-4.5 h-4.5 text-[#60A5FA]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#F8FAFC] truncate">
                  {t.quickTools.scheduleTitle}
                </h3>
                <ArrowRight
                  className="w-3.5 h-3.5 rtl:rotate-180 text-[#64748B] group-hover:text-[#60A5FA] transition-[color,transform] group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 shrink-0"
                  aria-hidden="true"
                />
              </div>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{t.quickTools.scheduleDesc}</p>
            </div>
          </button>

          <button
            type="button"
            onMouseMove={handleCardSpotlight}
            onClick={() => onNavigate({ name: 'exam' })}
            style={{ '--stagger': 5 } as React.CSSProperties}
            className={`group animate-stagger-item spotlight-card surface-card-interactive rounded-2xl p-4 sm:p-5 ${
              isRTL ? 'text-right' : 'text-left'
            } flex items-start gap-3 h-full cursor-pointer`}
          >
            <span className="w-10 h-10 rounded-xl bg-[#06B6D4]/12 border border-[#06B6D4]/30 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:shadow-[0_0_20px_-4px_rgba(6,182,212,0.5)]">
              <Timer className="w-4.5 h-4.5 text-[#22D3EE]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#F8FAFC] truncate">
                  {t.quickTools.examTitle}
                </h3>
                <ArrowRight
                  className="w-3.5 h-3.5 rtl:rotate-180 text-[#64748B] group-hover:text-[#22D3EE] transition-[color,transform] group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 shrink-0"
                  aria-hidden="true"
                />
              </div>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{t.quickTools.examDesc}</p>
            </div>
          </button>

          <button
            type="button"
            onMouseMove={handleCardSpotlight}
            onClick={() => onNavigate({ name: 'mistakes' })}
            style={{ '--stagger': 6 } as React.CSSProperties}
            className={`group animate-stagger-item spotlight-card surface-card-interactive rounded-2xl p-4 sm:p-5 ${
              isRTL ? 'text-right' : 'text-left'
            } flex items-start gap-3 h-full cursor-pointer hover:border-[#F59E0B]/40`}
          >
            <span className="w-10 h-10 rounded-xl bg-[#F59E0B]/12 border border-[#F59E0B]/30 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:shadow-[0_0_20px_-4px_rgba(245,158,11,0.45)]">
              <Archive className="w-4.5 h-4.5 text-[#FBBF24]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="text-sm font-bold text-[#F8FAFC] truncate">
                    {t.quickTools.mistakesTitle}
                  </h3>
                  {vaultCount > 0 && (
                    <span className="ltr-isolate px-1.5 py-0.5 rounded-full bg-[#F59E0B] text-[#070B14] font-mono text-[10px] font-bold tabular-nums leading-none shrink-0">
                      {vaultCount}
                    </span>
                  )}
                </div>
                <ArrowRight
                  className="w-3.5 h-3.5 rtl:rotate-180 text-[#64748B] group-hover:text-[#FBBF24] transition-[color,transform] group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 shrink-0"
                  aria-hidden="true"
                />
              </div>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                {vaultCount > 0 ? t.quickTools.mistakesDue(vaultCount) : t.quickTools.mistakesZero}
              </p>
            </div>
          </button>

          <button
            type="button"
            onMouseMove={handleCardSpotlight}
            onClick={() => onNavigate({ name: 'lab', tab: 'converter' })}
            style={{ '--stagger': 7 } as React.CSSProperties}
            className={`group animate-stagger-item spotlight-card surface-card-interactive rounded-2xl p-4 sm:p-5 ${
              isRTL ? 'text-right' : 'text-left'
            } flex items-start gap-3 h-full cursor-pointer hover:border-[#10B981]/45`}
          >
            <span className="w-10 h-10 rounded-xl bg-[#10B981]/12 border border-[#10B981]/30 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:shadow-[0_0_20px_-4px_rgba(16,185,129,0.5)]">
              <Cpu className="w-4.5 h-4.5 text-[#34D399]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#F8FAFC] truncate">
                  {t.quickTools.labTitle}
                </h3>
                <ArrowRight
                  className="w-3.5 h-3.5 rtl:rotate-180 text-[#64748B] group-hover:text-[#34D399] transition-[color,transform] group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 shrink-0"
                  aria-hidden="true"
                />
              </div>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{t.quickTools.labDesc}</p>
            </div>
          </button>
        </div>
      </section>

      {/* First-Year Subjects Grid */}
      <section id="subjects-section" aria-label={t.home.subjectsTitle} className="space-y-5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#F8FAFC] tracking-tight">
            {t.home.subjectsTitle}
          </h2>
          <p className="text-sm text-[#94A3B8] mt-0.5">{t.home.subjectsSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {homeStandaloneSubjects.map((subject, idx) => {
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
            const linkedExam = getExamForSubject(subject.id, hiddenExamIds);
            const examCd = linkedExam ? getExamCountdown(linkedExam, nowMs, lang) : null;
            const examFields = linkedExam ? getExamLocalizedFields(linkedExam, lang) : null;
            const rescueWin = getRescueWindowState(subject.id, nowMs, hiddenExamIds);
            const displayTitle = isRTL && subject.titleAr ? subject.titleAr : subject.title;
            const displayDesc =
              isRTL && subject.descriptionAr ? subject.descriptionAr : subject.description;

            if (!isActive) {
              return (
                <article
                  key={subject.id}
                  onMouseMove={handleCardSpotlight}
                  onClick={() => onNavigate({ name: 'subject', subjectId: subject.id })}
                  style={{ '--stagger': idx } as React.CSSProperties}
                  className={`group animate-stagger-item spotlight-card card-interactive-dashed h-full rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 ${theme.hoverBorder} cursor-pointer`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${theme.box}`}
                      >
                        <SubjectIcon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
                        {examCd && examFields && (
                          <span
                            title={`${examFields.day}${lang === 'ar' ? '، ' : ', '}${examFields.dateDisplay} · ${examFields.timeDisplay}`}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${examCd.accentSoftBg} ${examCd.accentBorderClass} ${examCd.accentTextClass}`}
                          >
                            {examCd.compactLabel}
                          </span>
                        )}
                        {subject.code && (
                          <span className="ltr-isolate font-mono text-[11px] px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.07] text-[#94A3B8]">
                            {subject.code}
                          </span>
                        )}
                        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[#94A3B8]">
                          {t.common.comingSoon}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <h3
                        dir={isRTL ? 'rtl' : 'ltr'}
                        className={`text-base sm:text-lg font-display font-bold text-[#E2E8F0] leading-snug ${
                          isRTL ? 'text-right' : 'text-left ltr-isolate'
                        }`}
                      >
                        {displayTitle}
                      </h3>
                      <p
                        dir={isRTL ? 'rtl' : 'ltr'}
                        className={`text-xs sm:text-sm text-[#94A3B8] leading-relaxed line-clamp-2 ${
                          isRTL ? 'text-right' : 'text-left ltr-isolate'
                        }`}
                      >
                        {cleanStudentDescription(displayDesc)}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-white/[0.06] flex items-center justify-between gap-3">
                    <span className="text-xs text-[#64748B]">{t.subject.comingSoonTitle}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate({ name: 'subject', subjectId: subject.id });
                      }}
                      className="active:scale-[0.97] inline-flex items-center gap-1 text-xs font-medium text-[#94A3B8] group-hover:text-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      <span>{t.common.open}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-150 group-hover:translate-x-[3px] rtl:group-hover:-translate-x-[3px]"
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

                    <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
                      {rescueWin.isActive && rescueWin.displayHours !== null ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate({ name: 'rescue', subjectId: subject.id });
                          }}
                          className="rescue-urgent-badge active:scale-[0.97] inline-flex items-center gap-1 text-[10.5px] font-bold px-2.5 py-0.5 rounded-full border border-[#F43F5E]/45 bg-[#F43F5E]/16 text-[#FB7185] hover:bg-[#F43F5E]/25 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <MoonStar className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>
                            {t.rescue.badgeWithHours(
                              formatRescueHoursLeft(rescueWin.displayHours, lang)
                            )}
                          </span>
                        </button>
                      ) : (
                        examCd && examFields && (
                          <span
                            title={`${examFields.day}${lang === 'ar' ? '، ' : ', '}${examFields.dateDisplay} · ${examFields.timeDisplay}`}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${examCd.accentSoftBg} ${examCd.accentBorderClass} ${examCd.accentTextClass}`}
                          >
                            {examCd.compactLabel}
                          </span>
                        )
                      )}
                      {subject.code && (
                        <span className="ltr-isolate font-mono text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#070B14] border border-white/[0.08] text-[#94A3B8]">
                          {subject.code}
                        </span>
                      )}
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-[#10B981]/12 border border-[#10B981]/28 text-[#34D399]">
                        {t.home.active}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3
                      dir={isRTL ? 'rtl' : 'ltr'}
                      className={`text-base sm:text-lg font-display font-bold text-[#F8FAFC] leading-snug ${
                        isRTL ? 'text-right' : 'text-left ltr-isolate'
                      }`}
                    >
                      {displayTitle}
                    </h3>
                    <p className="text-xs text-[#94A3B8] font-medium tabular-nums">
                      <span>{t.common.lessonsCount(totalLessons)}</span>
                      <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
                      <span>{t.common.questionsCount(subject.questionBank.length)}</span>
                      <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
                      <span className="text-[#CBD5E1]">
                        <span dir="ltr" className="font-mono ltr-isolate">{pct}%</span>
                      </span>
                    </p>
                    <p
                      dir={isRTL ? 'rtl' : 'ltr'}
                      className={`text-xs sm:text-sm text-[#94A3B8] leading-relaxed line-clamp-2 pt-0.5 ${
                        isRTL ? 'text-right' : 'text-left ltr-isolate'
                      }`}
                    >
                      {displayDesc}
                    </p>
                  </div>
                </div>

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
                          ? `${t.common.quiz} (${t.common.questionsCount(subject.questionBank.length)})`
                          : t.common.comingSoon
                      }
                      aria-label={`${t.common.quiz} ${displayTitle}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!hasQuestions) {
                          onToast?.(t.quiz.noQuestionsDesc, 'info');
                          return;
                        }
                        onNavigate({
                          name: 'assessment',
                          mode: 'subject',
                          subjectId: subject.id,
                        });
                      }}
                      className={`active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                        hasQuestions
                          ? 'border-[#06B6D4]/35 bg-[#06B6D4]/10 text-[#67E8F9] hover:border-[#10B981]/55 hover:bg-[#10B981]/14 hover:text-[#6EE7B7] hover:shadow-[0_0_16px_-4px_rgba(16,185,129,0.5)] cursor-pointer'
                          : 'border-white/[0.06] bg-white/[0.02] text-[#64748B] opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{t.home.quizButton}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate({ name: 'subject', subjectId: subject.id });
                      }}
                      className="active:scale-[0.97] inline-flex items-center gap-1 text-xs font-bold text-[#E2E8F0] group-hover:text-[#22D3EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer ps-1"
                    >
                      <span>{completedLessons > 0 ? t.common.continue : t.common.start}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-150 group-hover:translate-x-[3px] rtl:group-hover:-translate-x-[3px]"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {subjectGroups.map((group, gIdx) => {
            const stats = computeGroupStats(group, subjects, progress.completedLessonIds);
            const isActive = stats.status === 'active';
            const theme = getSubjectTheme(group.id, isActive);
            const GroupIcon = theme.icon;
            const linkedExam = getExamForSubject(group.legacySubjectId, hiddenExamIds);
            const examCd = linkedExam ? getExamCountdown(linkedExam, nowMs, lang) : null;
            const examFields = linkedExam ? getExamLocalizedFields(linkedExam, lang) : null;
            const groupRescueWin = getRescueWindowState(group.legacySubjectId, nowMs, hiddenExamIds);
            const activeChildBranches = group.childIds
              .map((id) => getSubjectById(id))
              .filter((s): s is NonNullable<typeof s> => Boolean(s && s.status === 'active'));
            const rescueTargetSubjectId =
              activeChildBranches.length === 1 ? activeChildBranches[0].id : null;
            const branchPreview =
              group.id === 'math' ? t.branches.mathPreview : t.branches.physicsPreview;

            return (
              <article
                key={group.id}
                onMouseMove={handleCardSpotlight}
                onClick={() => onNavigate({ name: 'group', groupId: group.id })}
                style={{ '--stagger': homeStandaloneSubjects.length + gIdx } as React.CSSProperties}
                className={`group animate-stagger-item spotlight-card h-full rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 cursor-pointer ${
                  isActive
                    ? `surface-card-interactive ${theme.hoverBorder}`
                    : `card-interactive-dashed ${theme.hoverBorder}`
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${theme.box}`}
                    >
                      <GroupIcon className="w-5 h-5" aria-hidden="true" />
                    </span>

                    <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
                      {isActive && groupRescueWin.isActive && groupRescueWin.displayHours !== null ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (rescueTargetSubjectId) {
                              onNavigate({ name: 'rescue', subjectId: rescueTargetSubjectId });
                            } else {
                              onNavigate({ name: 'group', groupId: group.id });
                            }
                          }}
                          className="rescue-urgent-badge active:scale-[0.97] inline-flex items-center gap-1 text-[10.5px] font-bold px-2.5 py-0.5 rounded-full border border-[#F43F5E]/45 bg-[#F43F5E]/16 text-[#FB7185] hover:bg-[#F43F5E]/25 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <MoonStar className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>
                            {t.rescue.badgeWithHours(
                              formatRescueHoursLeft(groupRescueWin.displayHours, lang)
                            )}
                          </span>
                        </button>
                      ) : (
                        examCd && examFields && (
                          <span
                            title={`${examFields.day}${lang === 'ar' ? '، ' : ', '}${examFields.dateDisplay} · ${examFields.timeDisplay}`}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${examCd.accentSoftBg} ${examCd.accentBorderClass} ${examCd.accentTextClass}`}
                          >
                            {examCd.compactLabel}
                          </span>
                        )
                      )}
                      <span className="ltr-isolate font-mono text-[11px] px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.07] text-[#94A3B8]">
                        {group.code}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${
                          isActive
                            ? 'bg-[#10B981]/12 border-[#10B981]/28 text-[#34D399]'
                            : 'bg-white/[0.04] border-white/[0.08] text-[#94A3B8]'
                        }`}
                      >
                        {isActive ? t.home.active : t.common.comingSoon}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3
                      dir={isRTL ? 'rtl' : 'ltr'}
                      className={`text-base sm:text-lg font-display font-bold leading-snug ${
                        isActive ? 'text-[#F8FAFC]' : 'text-[#E2E8F0]'
                      } ${isRTL ? 'text-right' : 'text-left ltr-isolate'}`}
                    >
                      {isRTL ? group.titleAr : group.title}
                    </h3>

                    <p className="text-xs text-[#94A3B8] font-medium tabular-nums">
                      <span dir="ltr" className="ltr-isolate font-mono text-[#CBD5E1]">
                        {branchPreview}
                      </span>
                      {isActive && (
                        <>
                          <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
                          <span>{t.common.lessonsCount(stats.totalLessons)}</span>
                          <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
                          <span>{t.common.questionsCount(stats.totalQuestions)}</span>
                        </>
                      )}
                    </p>

                    <p
                      dir={isRTL ? 'rtl' : 'ltr'}
                      className={`text-xs sm:text-sm text-[#94A3B8] leading-relaxed line-clamp-2 ${
                        isRTL ? 'text-right' : 'text-left'
                      }`}
                    >
                      {isRTL ? group.descriptionAr : group.description}
                    </p>
                  </div>
                </div>

                {isActive ? (
                  <div className="pt-3.5 border-t border-white/[0.07] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 flex-1 max-w-[155px] min-w-[60px]">
                      <div className="flex-1 h-1.5 rounded-full bg-[#070B14] overflow-hidden">
                        <div
                          className={`h-full rounded-full progress-fill-animated ${theme.progressBar}`}
                          style={{ width: `${stats.completionPct}%` }}
                        />
                      </div>
                      <span className="ltr-isolate text-xs font-mono text-[#94A3B8] tabular-nums shrink-0">
                        {stats.completionPct}%
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate({ name: 'group', groupId: group.id });
                      }}
                      className="active:scale-[0.97] inline-flex items-center gap-1 text-xs font-bold text-[#E2E8F0] group-hover:text-[#22D3EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer ps-1"
                    >
                      <span>{t.branches.openBranches}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-150 group-hover:translate-x-[3px] rtl:group-hover:-translate-x-[3px]"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                ) : (
                  <div className="pt-3.5 border-t border-white/[0.06] flex items-center justify-between gap-3">
                    <span className="text-xs text-[#64748B]">
                      {t.branches.branchesCount(group.childIds.length)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate({ name: 'group', groupId: group.id });
                      }}
                      className="active:scale-[0.97] inline-flex items-center gap-1 text-xs font-medium text-[#94A3B8] group-hover:text-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      <span>{t.branches.openBranches}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-150 group-hover:translate-x-[3px] rtl:group-hover:-translate-x-[3px]"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
