import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Flame,
  MoonStar,
  Sigma,
  Zap,
} from 'lucide-react';
import { getOrderedLessons, getSubjectById } from '../data/registry';
import {
  getSubjectGroupById,
  isBranchSubjectActive,
} from '../data/subjectGroups';
import {
  getExamCountdown,
  getExamForSubject,
  getExamLocalizedFields,
} from '../data/examSchedule';
import { formatRescueHoursLeft, getRescueWindowState } from '../engine/rescueMode';
import { EmptyContentState } from '../components/EmptyContentState';
import { useNow } from '../hooks/useNow';
import { useLanguage } from '../i18n/LanguageContext';
import { handleCardSpotlight } from '../utils/spotlight';
import { lessonKey, type StudentProgress } from '../types/progress';
import type { RouteView } from '../engine/router';

interface SubjectGroupPageProps {
  groupId: string;
  progress: StudentProgress;
  hiddenExamIds?: readonly string[];
  onNavigate: (route: RouteView) => void;
}

export function SubjectGroupPage({
  groupId,
  progress,
  hiddenExamIds = [],
  onNavigate,
}: SubjectGroupPageProps) {
  const { lang, isRTL, t } = useLanguage();
  const nowMs = useNow(60_000);
  const group = getSubjectGroupById(groupId);

  if (!group) {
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

  const isMath = group.id === 'math';
  const GroupIcon = isMath ? Sigma : Flame;
  const accent = isMath
    ? {
        iconBox: 'bg-[#10B981]/12 border-[#10B981]/30 text-[#34D399] ring-1 ring-[#10B981]/15',
        iconBoxMuted: 'bg-[#10B981]/8 border-[#10B981]/20 text-[#6EE7B7]/85',
        activeBadge: 'bg-[#10B981]/12 border-[#10B981]/28 text-[#34D399]',
        hoverBorder: 'hover:border-[#10B981]/45',
        progressBar: 'bg-[#10B981]',
        quizBtn:
          'border-[#10B981]/35 bg-[#10B981]/10 text-[#6EE7B7] hover:border-[#10B981]/60 hover:bg-[#10B981]/16',
        arrowHover: 'group-hover:text-[#34D399]',
      }
    : {
        iconBox: 'bg-[#F59E0B]/12 border-[#F59E0B]/30 text-[#FBBF24] ring-1 ring-[#F59E0B]/15',
        iconBoxMuted: 'bg-[#F59E0B]/8 border-[#F59E0B]/20 text-[#FCD34D]/85',
        activeBadge: 'bg-[#F59E0B]/12 border-[#F59E0B]/28 text-[#FBBF24]',
        hoverBorder: 'hover:border-[#F59E0B]/45',
        progressBar: 'bg-[#F59E0B]',
        quizBtn:
          'border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#FDE68A] hover:border-[#F59E0B]/60 hover:bg-[#F59E0B]/16',
        arrowHover: 'group-hover:text-[#FBBF24]',
      };

  const branches = group.childIds
    .map((id) => getSubjectById(id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const activeBranches = branches.filter(isBranchSubjectActive).length;
  const linkedExam = getExamForSubject(group.legacySubjectId, hiddenExamIds);
  const examCd = linkedExam ? getExamCountdown(linkedExam, nowMs, lang) : null;
  const examFields = linkedExam ? getExamLocalizedFields(linkedExam, lang) : null;

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="pb-20 pt-4 space-y-8 max-w-5xl mx-auto">
      <div className="surface-card rounded-2xl p-6 sm:p-7 space-y-4">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'home' })}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
          <span>{t.common.backToHome}</span>
        </button>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <span
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                activeBranches > 0 ? accent.iconBox : accent.iconBoxMuted
              }`}
            >
              <GroupIcon className="w-6 h-6" aria-hidden="true" />
            </span>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  dir="ltr"
                  className="ltr-isolate font-mono font-semibold px-2 py-0.5 rounded-md bg-[#070B14] border border-white/[0.08] text-[#CBD5E1]"
                >
                  {group.code}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                    activeBranches > 0
                      ? accent.activeBadge
                      : 'bg-white/[0.04] border-white/[0.08] text-[#94A3B8]'
                  }`}
                >
                  {activeBranches > 0
                    ? t.branches.availableOf(activeBranches, group.childIds.length)
                    : t.common.comingSoon}
                </span>
                <span className="text-[#94A3B8] tabular-nums">
                  {t.branches.branchesCount(branches.length)}
                </span>
              </div>

              <h1
                dir="ltr"
                className={`ltr-isolate font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight ${
                  isRTL ? 'text-right' : 'text-left'
                }`}
              >
                {group.title}
              </h1>
              <p dir="rtl" className={`text-base text-[#94A3B8] ${isRTL ? 'text-right' : 'text-left'}`}>
                {group.titleAr}
              </p>
            </div>
          </div>

          {examCd && examFields && (
            <div
              title={`${examFields.day}${lang === 'ar' ? '، ' : ', '}${examFields.dateDisplay} · ${examFields.timeDisplay}`}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold shrink-0 ${examCd.accentSoftBg} ${examCd.accentBorderClass} ${examCd.accentTextClass}`}
            >
              <span>{t.subject.examCountdownLabel}</span>
              <span className="opacity-50">·</span>
              <span>{examCd.compactLabel}</span>
            </div>
          )}
        </div>

        <p dir="auto" className="text-sm text-[#94A3B8] leading-relaxed max-w-2xl">
          {isRTL ? group.descriptionAr : group.description}
        </p>
      </div>

      <section aria-label={t.branches.sectionLabel} className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[#F8FAFC]">{t.branches.sectionLabel}</h2>
          <p className="text-xs sm:text-sm text-[#94A3B8]">{t.branches.chooseBranchHint}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {branches.map((branch, idx) => {
            const orderedLessons = getOrderedLessons(branch);
            const totalLessons = orderedLessons.length;
            const totalQuestions = branch.questionBank.length;
            const completedLessons = orderedLessons.filter(({ lesson }) =>
              progress.completedLessonIds.includes(lessonKey(branch.id, lesson.id))
            ).length;
            const pct =
              totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
            const isActive = isBranchSubjectActive(branch);
            const branchRescueWin = getRescueWindowState(branch.id, nowMs, hiddenExamIds);

            return (
              <article
                key={branch.id}
                onMouseMove={handleCardSpotlight}
                onClick={() => onNavigate({ name: 'subject', subjectId: branch.id })}
                style={{ '--stagger': idx } as React.CSSProperties}
                className={`group animate-stagger-item spotlight-card h-full rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 cursor-pointer ${
                  isActive
                    ? `surface-card-interactive ${accent.hoverBorder}`
                    : 'card-interactive-dashed hover:border-white/[0.2]'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                        isActive ? accent.iconBox : accent.iconBoxMuted
                      }`}
                    >
                      <BookOpen className="w-5 h-5" aria-hidden="true" />
                    </span>

                    <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
                      {isActive && branchRescueWin.isActive && branchRescueWin.displayHours !== null && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate({ name: 'rescue', subjectId: branch.id });
                          }}
                          className="rescue-urgent-badge active:scale-[0.97] inline-flex items-center gap-1 text-[10.5px] font-bold px-2.5 py-0.5 rounded-full border border-[#F43F5E]/45 bg-[#F43F5E]/16 text-[#FB7185] hover:bg-[#F43F5E]/25 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <MoonStar className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>
                            {t.rescue.badgeWithHours(
                              formatRescueHoursLeft(branchRescueWin.displayHours, lang)
                            )}
                          </span>
                        </button>
                      )}
                      {branch.code && (
                        <span className="ltr-isolate font-mono text-[11px] px-2 py-0.5 rounded-md bg-[#070B14] border border-white/[0.08] text-[#94A3B8]">
                          {branch.code}
                        </span>
                      )}
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${
                          isActive
                            ? accent.activeBadge
                            : 'bg-white/[0.04] border-white/[0.08] text-[#94A3B8]'
                        }`}
                      >
                        {isActive ? t.branches.branchReady : t.common.comingSoon}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3
                      dir="ltr"
                      className={`ltr-isolate text-lg font-display font-bold leading-snug ${
                        isActive ? 'text-[#F8FAFC]' : 'text-[#E2E8F0]'
                      } ${isRTL ? 'text-right' : 'text-left'}`}
                    >
                      {branch.title}
                    </h3>
                    {branch.titleAr && (
                      <p
                        dir="rtl"
                        className={`text-xs text-[#94A3B8] ${isRTL ? 'text-right' : 'text-left'}`}
                      >
                        {branch.titleAr}
                      </p>
                    )}

                    {isActive && (
                      <p className="text-xs text-[#94A3B8] font-medium tabular-nums pt-0.5">
                        <span>{t.common.lessonsCount(totalLessons)}</span>
                        <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
                        <span>{t.common.questionsCount(totalQuestions)}</span>
                        <span aria-hidden="true" className="mx-1.5 opacity-50">·</span>
                        <span className="text-[#CBD5E1]">
                          <span dir="ltr" className="font-mono ltr-isolate">{pct}%</span>
                        </span>
                      </p>
                    )}

                    <p
                      dir="ltr"
                      className={`ltr-isolate text-xs sm:text-sm text-[#94A3B8] leading-relaxed line-clamp-2 pt-0.5 ${
                        isRTL ? 'text-right' : 'text-left'
                      }`}
                    >
                      {branch.description}
                    </p>
                  </div>
                </div>

                {isActive ? (
                  <div className="pt-3.5 border-t border-white/[0.07] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 flex-1 max-w-[155px] min-w-[60px]">
                      <div className="flex-1 h-1.5 rounded-full bg-[#070B14] overflow-hidden">
                        <div
                          className={`h-full rounded-full progress-fill-animated ${accent.progressBar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="ltr-isolate text-xs font-mono text-[#94A3B8] tabular-nums shrink-0">
                        {pct}%
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {totalQuestions > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate({
                              name: 'assessment',
                              mode: 'subject',
                              subjectId: branch.id,
                            });
                          }}
                          className={`active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${accent.quizBtn}`}
                        >
                          <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{t.home.quizButton}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigate({ name: 'subject', subjectId: branch.id });
                        }}
                        className={`active:scale-[0.97] inline-flex items-center gap-1 text-xs font-bold text-[#E2E8F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer ps-1 ${accent.arrowHover}`}
                      >
                        <span>{completedLessons > 0 ? t.common.continue : t.common.start}</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-150 group-hover:translate-x-[3px] rtl:group-hover:-translate-x-[3px]"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3.5 border-t border-white/[0.06] flex items-center justify-between gap-3">
                    <span className="text-xs text-[#64748B]">{t.branches.emptyBranchNote}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate({ name: 'subject', subjectId: branch.id });
                      }}
                      className="active:scale-[0.97] inline-flex items-center gap-1 text-xs font-medium text-[#94A3B8] group-hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0"
                    >
                      <span>{t.common.open}</span>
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
