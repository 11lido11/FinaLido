import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Info,
  LayoutGrid,
  Printer,
  RotateCcw,
  Table2,
} from 'lucide-react';
import {
  EXAM_SCHEDULE,
  getExamCountdown,
  getExamLocalizedFields,
  getExamSummaryCounts,
  getNextExam,
  type ExamEntry,
} from '../data/examSchedule';
import { useLanguage } from '../i18n/LanguageContext';
import { useNow } from '../hooks/useNow';
import { handleCardSpotlight } from '../utils/spotlight';
import type { RouteView } from '../engine/router';
import { CircularCountdown } from '../components/CircularCountdown';

type ViewMode = 'cards' | 'table';
type FilterMode = 'all' | 'upcoming';

interface SchedulePageProps {
  hiddenExamIds: readonly string[];
  onToggleHideExam: (examId: string) => void;
  onShowAllHidden: () => void;
  onNavigate: (route: RouteView) => void;
}

export function SchedulePage({
  hiddenExamIds,
  onToggleHideExam,
  onShowAllHidden,
  onNavigate,
}: SchedulePageProps) {
  const { lang, isRTL, t } = useLanguage();
  const nowMs = useNow(1000);
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  const switchWrapRef = useRef<HTMLDivElement>(null);
  const cardsBtnRef = useRef<HTMLButtonElement>(null);
  const tableBtnRef = useRef<HTMLButtonElement>(null);
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  // Re-measure sliding pill inside dir="ltr" track whenever viewMode OR lang changes
  useLayoutEffect(() => {
    const update = () => {
      const btn = viewMode === 'cards' ? cardsBtnRef.current : tableBtnRef.current;
      if (!btn || !switchWrapRef.current) return;
      setPillStyle({ left: btn.offsetLeft, width: btn.offsetWidth, ready: true });
    };
    update();
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
    };
  }, [viewMode, lang]);

  const hiddenSet = useMemo(() => new Set(hiddenExamIds), [hiddenExamIds]);
  const summary = useMemo(() => getExamSummaryCounts(hiddenExamIds, nowMs), [hiddenExamIds, nowMs]);
  const nextExam = useMemo(() => getNextExam(hiddenExamIds, nowMs, lang), [hiddenExamIds, nowMs, lang]);

  const visibleEntries = useMemo(() => {
    return EXAM_SCHEDULE.map((entry) => ({
      entry,
      countdown: getExamCountdown(entry, nowMs, lang),
    })).filter(({ entry, countdown }) => {
      if (hiddenSet.has(entry.id)) return false;
      if (filterMode === 'upcoming' && countdown.status === 'done') return false;
      return true;
    });
  }, [hiddenSet, filterMode, nowMs, lang]);

  const allForPrint = useMemo(
    () =>
      EXAM_SCHEDULE.filter((e) => !hiddenSet.has(e.id)).map((entry) => ({
        entry,
        countdown: getExamCountdown(entry, nowMs, lang),
      })),
    [hiddenSet, nowMs, lang]
  );

  const renderStatusBadge = (entry: ExamEntry, status: string, urgency: string) => {
    if (status === 'done') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#10B981]/12 border border-[#10B981]/25 text-[#6EE7B7]">
          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
          <span>{t.schedule.statusDone}</span>
        </span>
      );
    }
    if (status === 'ongoing') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F43F5E]/15 border border-[#F43F5E]/40 text-[#FB7185]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F43F5E] animate-pulse" aria-hidden="true" />
          <span>{t.schedule.statusInProgress}</span>
        </span>
      );
    }
    if (nextExam?.entry.id === entry.id) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.06em] bg-[#06B6D4]/15 border border-[#06B6D4]/40 text-[#22D3EE]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#06B6D4]" aria-hidden="true" />
          <span>{t.schedule.statusNextUp}</span>
        </span>
      );
    }
    if (urgency === 'critical') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F43F5E]/12 border border-[#F43F5E]/35 text-[#FB7185]">
          <span>{t.schedule.statusSoon}</span>
        </span>
      );
    }
    return null;
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 pb-24 md:pb-16 pt-3 sm:pt-5 max-w-6xl mx-auto">
      {/* Dedicated Print Header & Clean Table */}
      <div className="print-only-schedule hidden" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="border-b-2 border-slate-300 pb-3 mb-4">
          <h1 className="text-xl font-bold text-slate-900">{t.schedule.printTitle}</h1>
          <p className="text-xs text-slate-600 mt-1">{t.schedule.printSubtitle}</p>
        </div>
        <table className={`w-full border-collapse text-xs ${isRTL ? 'text-right' : 'text-left'}`}>
          <thead>
            <tr className="border-b border-slate-400">
              <th className="py-2 px-2 font-bold">{t.schedule.tableSubject}</th>
              <th className="py-2 px-2 font-bold">{t.schedule.tableCode}</th>
              <th className="py-2 px-2 font-bold">{t.schedule.tableDate}</th>
              <th className="py-2 px-2 font-bold">{t.schedule.tableTime}</th>
              <th className="py-2 px-2 font-bold">{t.schedule.tableCountdown}</th>
            </tr>
          </thead>
          <tbody>
            {allForPrint.map(({ entry, countdown }) => {
              const f = getExamLocalizedFields(entry, lang);
              return (
                <tr key={entry.id} className="border-b border-slate-200">
                  <td className="py-2.5 px-2 font-semibold">
                    {f.subject}
                    {f.sameSlotNote && (
                      <div className="text-[10px] font-normal text-slate-600 mt-0.5">
                        {f.sameSlotNote}
                      </div>
                    )}
                  </td>
                  <td dir="ltr" className="ltr-isolate py-2.5 px-2 font-mono">
                    {entry.code}
                  </td>
                  <td className="py-2.5 px-2">
                    {f.day}{lang === 'ar' ? '، ' : ', '}{f.dateDisplay}
                  </td>
                  <td dir="ltr" className="ltr-isolate py-2.5 px-2 font-mono">
                    {f.timeDisplay}
                  </td>
                  <td className="py-2.5 px-2 font-semibold">{countdown.label}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-[10px] text-slate-500 mt-4">
          {t.schedule.footnote} · {t.schedule.originalCredit}
        </p>
      </div>

      {/* Screen UI */}
      <div className="print-hide space-y-6">
        <header
          onMouseMove={handleCardSpotlight}
          className="surface-card spotlight-card rounded-2xl p-5 sm:p-7 space-y-5 relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-12 w-72 h-72 rounded-full bg-[#06B6D4]/10 blur-3xl"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'home' })}
              className="active:scale-[0.97] inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
              <span>{t.common.backToHome}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/[0.1] bg-[#070B14] text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.common.printPdf}</span>
            </button>
          </div>

          <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="w-11 h-11 rounded-xl bg-[#06B6D4]/12 border border-[#06B6D4]/30 flex items-center justify-center shrink-0">
                <CalendarDays className="w-5 h-5 text-[#22D3EE]" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight">
                  {t.schedule.title}
                </h1>
                <p className="text-sm text-[#94A3B8]">{t.schedule.subtitle}</p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#070B14]/85 border border-white/[0.09] self-start sm:self-auto shrink-0">
              <CheckCircle2 className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#E2E8F0] tabular-nums">
                {t.schedule.completedBanner(summary.completed, summary.total)}
              </span>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="relative pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Sliding View Toggle inside dir="ltr" track */}
              <div
                ref={switchWrapRef}
                dir="ltr"
                role="tablist"
                aria-label={t.schedule.viewModeAria}
                className="ltr-isolate relative inline-flex items-center p-1 rounded-full bg-[#070B14] border border-white/[0.09]"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] shadow-[0_2px_10px_-2px_rgba(6,182,212,0.55)] ${
                    pillStyle.ready
                      ? 'opacity-100 transition-[transform,width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]'
                      : 'opacity-0'
                  }`}
                  style={{
                    width: pillStyle.width,
                    transform: `translate3d(${pillStyle.left}px, 0, 0)`,
                  }}
                />
                <button
                  ref={cardsBtnRef}
                  type="button"
                  dir={isRTL ? 'rtl' : 'ltr'}
                  role="tab"
                  aria-selected={viewMode === 'cards'}
                  onClick={() => setViewMode('cards')}
                  className={`relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === 'cards' ? 'text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.schedule.viewCards}</span>
                </button>
                <button
                  ref={tableBtnRef}
                  type="button"
                  dir={isRTL ? 'rtl' : 'ltr'}
                  role="tab"
                  aria-selected={viewMode === 'table'}
                  onClick={() => setViewMode('table')}
                  className={`relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === 'table' ? 'text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.schedule.viewTable}</span>
                </button>
              </div>

              <div
                role="group"
                aria-label={t.schedule.filterAria}
                className="inline-flex items-center p-1 rounded-full bg-[#070B14] border border-white/[0.08]"
              >
                <button
                  type="button"
                  aria-pressed={filterMode === 'all'}
                  onClick={() => setFilterMode('all')}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    filterMode === 'all'
                      ? 'bg-[#141D2F] text-[#F8FAFC] border border-white/[0.1]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] border border-transparent'
                  }`}
                >
                  {t.schedule.filterAll}
                </button>
                <button
                  type="button"
                  aria-pressed={filterMode === 'upcoming'}
                  onClick={() => setFilterMode('upcoming')}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    filterMode === 'upcoming'
                      ? 'bg-[#141D2F] text-[#F8FAFC] border border-white/[0.1]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] border border-transparent'
                  }`}
                >
                  {t.schedule.filterUpcoming}
                </button>
              </div>
            </div>

            {hiddenExamIds.length > 0 && (
              <button
                type="button"
                onClick={onShowAllHidden}
                title={t.schedule.restoreAllTitle}
                className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F59E0B]/12 border border-[#F59E0B]/35 text-[#FBBF24] hover:bg-[#F59E0B]/20 hover:border-[#F59E0B]/55 transition-all cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.schedule.showHidden(hiddenExamIds.length)}</span>
              </button>
            )}
          </div>
        </header>

        {visibleEntries.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 sm:p-10 text-center space-y-3">
            <p className="text-base font-bold text-[#F8FAFC]">
              {summary.allDone && filterMode === 'upcoming'
                ? t.schedule.emptyAllDone
                : t.schedule.emptyNoMatch}
            </p>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              {hiddenExamIds.length > 0
                ? t.schedule.emptyHiddenHint
                : t.schedule.emptyFilterHint}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {filterMode === 'upcoming' && (
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#141D2F] border border-white/[0.1] text-[#F8FAFC] hover:border-[#06B6D4]/45 cursor-pointer"
                >
                  {t.schedule.showAllExamsBtn}
                </button>
              )}
              {hiddenExamIds.length > 0 && (
                <button
                  type="button"
                  onClick={onShowAllHidden}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#F59E0B]/15 border border-[#F59E0B]/35 text-[#FBBF24] hover:bg-[#F59E0B]/22 cursor-pointer"
                >
                  {t.schedule.showHidden(hiddenExamIds.length)}
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleEntries.map(({ entry, countdown }, idx) => {
              const f = getExamLocalizedFields(entry, lang);
              const isNext = nextExam?.entry.id === entry.id;
              const isDone = countdown.status === 'done';
              const badge = renderStatusBadge(entry, countdown.status, countdown.urgency);

              return (
                <article
                  key={entry.id}
                  onMouseMove={handleCardSpotlight}
                  style={{ '--stagger': idx } as React.CSSProperties}
                  className={`group animate-stagger-item surface-card-interactive spotlight-card rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                    isNext
                      ? 'border-[#06B6D4]/45 ring-1 ring-[#06B6D4]/15'
                      : isDone
                      ? 'opacity-80'
                      : ''
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span dir="ltr" className="ltr-isolate font-mono text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#070B14] border border-white/[0.08] text-[#94A3B8]">
                          {entry.code}
                        </span>
                        {badge}
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleHideExam(entry.id)}
                        title={t.schedule.hideExamTitle}
                        aria-label={t.schedule.hideExamAria(f.subject)}
                        className="p-1.5 rounded-lg text-[#64748B] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center gap-4">
                      <CircularCountdown
                        countdown={countdown}
                        size="md"
                        ariaLabel={`${f.subject}: ${countdown.label}`}
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <h2 className="font-display text-base font-bold text-[#F8FAFC] leading-snug">
                          {f.subject}
                        </h2>
                        <p className={`text-xs font-semibold ${countdown.accentTextClass}`}>
                          {countdown.label}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#070B14]/70 border border-white/[0.06] p-3 space-y-1.5 text-xs text-[#CBD5E1]">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" aria-hidden="true" />
                        <span>
                          {f.day}{lang === 'ar' ? '، ' : ', '}{f.dateDisplay}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-[#34D399] shrink-0" aria-hidden="true" />
                        <span dir="ltr" className="ltr-isolate font-mono text-[11.5px]">
                          {f.timeDisplay}
                        </span>
                      </div>
                    </div>

                    {f.sameSlotNote && (
                      <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/28 text-[11px] text-[#FCD34D] leading-snug">
                        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#FBBF24]" aria-hidden="true" />
                        <span>{f.sameSlotNote}</span>
                      </div>
                    )}
                  </div>

                  {entry.linkedSubjectId && (
                    <div className="pt-3 border-t border-white/[0.07]">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ name: 'subject', subjectId: entry.linkedSubjectId! })
                        }
                        className="group/cta active:scale-[0.97] w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border border-[#06B6D4]/32 bg-[#06B6D4]/10 text-[#67E8F9] hover:border-[#10B981]/50 hover:bg-[#10B981]/14 hover:text-[#6EE7B7] transition-all cursor-pointer"
                      >
                        <span>{t.schedule.studyQuizCta}</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-150 group-hover/cta:translate-x-0.5 rtl:group-hover/cta:-translate-x-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className={`w-full min-w-[680px] border-collapse ${isRTL ? 'text-right' : 'text-left'}`}>
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#070B14]/70 text-[11px] font-bold uppercase tracking-[0.06em] text-[#94A3B8]">
                    <th className="py-3.5 px-5">{t.schedule.tableSubject}</th>
                    <th className="py-3.5 px-4">{t.schedule.tableCode}</th>
                    <th className="py-3.5 px-4">{t.schedule.tableDate}</th>
                    <th className="py-3.5 px-4">{t.schedule.tableTime}</th>
                    <th className="py-3.5 px-4">{t.schedule.tableCountdown}</th>
                    <th className={`py-3.5 px-4 ${isRTL ? 'text-left' : 'text-right'}`}>
                      {t.schedule.tableActions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {visibleEntries.map(({ entry, countdown }) => {
                    const f = getExamLocalizedFields(entry, lang);
                    const isNext = nextExam?.entry.id === entry.id;
                    return (
                      <tr
                        key={entry.id}
                        className={`transition-colors hover:bg-white/[0.03] ${
                          isNext ? 'bg-[#06B6D4]/[0.05]' : ''
                        }`}
                      >
                        <td className="py-4 px-5">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[#F8FAFC]">{f.subject}</span>
                              {renderStatusBadge(entry, countdown.status, countdown.urgency)}
                            </div>
                            {f.sameSlotNote && (
                              <p className="text-[11px] text-[#FCD34D] flex items-center gap-1">
                                <Info className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>{f.sameSlotNote}</span>
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span dir="ltr" className="ltr-isolate font-mono text-xs px-2 py-0.5 rounded-md bg-[#070B14] border border-white/[0.08] text-[#CBD5E1]">
                            {entry.code}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-xs sm:text-sm text-[#E2E8F0] whitespace-nowrap">
                          {f.day}{lang === 'ar' ? '، ' : ', '}{f.dateDisplay}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span dir="ltr" className="ltr-isolate font-mono text-xs text-[#CBD5E1]">
                            {f.timeDisplay}
                          </span>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${countdown.accentSoftBg} ${countdown.accentBorderClass} ${countdown.accentTextClass}`}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: countdown.accentColor }}
                              aria-hidden="true"
                            />
                            <span>{countdown.compactLabel}</span>
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-end gap-2">
                            {entry.linkedSubjectId && (
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate({ name: 'subject', subjectId: entry.linkedSubjectId! })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border border-[#06B6D4]/30 bg-[#06B6D4]/10 text-[#67E8F9] hover:border-[#10B981]/45 hover:text-[#6EE7B7] whitespace-nowrap cursor-pointer"
                              >
                                <span>{t.schedule.studyQuizCta}</span>
                                <ArrowRight className="w-3 h-3 rtl:rotate-180" aria-hidden="true" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onToggleHideExam(entry.id)}
                              title={t.schedule.hideExamTitle}
                              aria-label={t.schedule.hideExamAria(f.subject)}
                              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {hiddenExamIds.length > 0 && (
          <section
            aria-label={t.schedule.hiddenExamsAria}
            className="rounded-2xl border border-dashed border-white/[0.12] bg-[#0B111E]/75 p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
              <EyeOff className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
              <span className="font-semibold text-[#CBD5E1]">{t.schedule.hiddenExamsLabel}</span>
              {EXAM_SCHEDULE.filter((e) => hiddenSet.has(e.id)).map((entry) => {
                const f = getExamLocalizedFields(entry, lang);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    title={t.schedule.showExamTitle}
                    aria-label={t.schedule.showExamAria(f.subject)}
                    onClick={() => onToggleHideExam(entry.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070B14] border border-white/[0.1] text-[#E2E8F0] hover:border-[#06B6D4]/50 hover:text-[#67E8F9] transition-colors cursor-pointer"
                  >
                    <span>{f.subject}</span>
                    <Eye className="w-3 h-3 text-[#22D3EE]" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onShowAllHidden}
              className="text-xs font-semibold text-[#FBBF24] hover:text-[#FCD34D] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.schedule.showHidden(hiddenExamIds.length)}
            </button>
          </section>
        )}

        <footer className="pt-2 space-y-1.5 text-center sm:text-start">
          <p className="text-xs text-[#94A3B8] leading-relaxed">{t.schedule.footnote}</p>
          <p className="text-[11px] text-[#64748B]" dir="ltr">
            <span className="ltr-isolate">{t.schedule.originalCredit}</span>
          </p>
        </footer>
      </div>
    </div>
  );
}
