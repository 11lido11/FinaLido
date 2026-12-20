import { ArrowRight, Calendar, Clock, PartyPopper } from 'lucide-react';
import {
  getExamLocalizedFields,
  getExamSummaryCounts,
  getNextExam,
  getUpcomingTimeline,
} from '../data/examSchedule';
import { useLanguage } from '../i18n/LanguageContext';
import { useNow } from '../hooks/useNow';
import { handleCardSpotlight } from '../utils/spotlight';
import type { RouteView } from '../engine/router';
import { CircularCountdown } from './CircularCountdown';

interface NextExamBannerProps {
  hiddenExamIds: readonly string[];
  onNavigate: (route: RouteView) => void;
}

export function NextExamBanner({ hiddenExamIds, onNavigate }: NextExamBannerProps) {
  const { lang, isRTL, t } = useLanguage();
  const nowMs = useNow(1000);
  const next = getNextExam(hiddenExamIds, nowMs, lang);
  const summary = getExamSummaryCounts(hiddenExamIds, nowMs);
  const timeline = next ? getUpcomingTimeline(hiddenExamIds, nowMs, next.entry.id, 4, lang) : [];

  if (summary.total === 0) {
    return (
      <section
        dir={isRTL ? 'rtl' : 'ltr'}
        aria-label={t.schedule.bannerNextExam}
        onMouseMove={handleCardSpotlight}
        className="surface-card spotlight-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#22D3EE]">
            {t.schedule.bannerNextExam}
          </p>
          <p className="text-sm sm:text-base font-semibold text-[#F8FAFC]">
            {t.schedule.bannerAllHiddenTitle}
          </p>
          <p className="text-xs text-[#94A3B8]">
            {t.schedule.bannerAllHiddenDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'schedule' })}
          className="active:scale-[0.97] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border border-[#06B6D4]/35 bg-[#06B6D4]/12 text-[#67E8F9] hover:border-[#06B6D4]/65 hover:bg-[#06B6D4]/18 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{t.schedule.fullScheduleCta}</span>
          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </section>
    );
  }

  if (!next || summary.allDone) {
    return (
      <section
        dir={isRTL ? 'rtl' : 'ltr'}
        aria-label={t.schedule.bannerCompleteKicker}
        onMouseMove={handleCardSpotlight}
        className="surface-card spotlight-card rounded-2xl p-5 sm:p-6 border-[#10B981]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[radial-gradient(circle_closest-side,rgba(16,185,129,0.14)_0%,transparent_100%)]"
        />
        <div className="relative flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-[#10B981]/14 border border-[#10B981]/30 flex items-center justify-center shrink-0">
            <PartyPopper className="w-5 h-5 text-[#34D399]" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#34D399]">
              {t.schedule.bannerCompleteKicker}
            </p>
            <p className="text-sm sm:text-base font-bold text-[#F8FAFC] mt-0.5">
              {t.schedule.bannerCompleteTitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'schedule' })}
          className="relative active:scale-[0.97] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border border-white/[0.1] bg-[#070B14]/80 text-[#E2E8F0] hover:border-[#10B981]/45 hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{t.schedule.fullScheduleCta}</span>
          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </section>
    );
  }

  const { entry, countdown } = next;
  const f = getExamLocalizedFields(entry, lang);

  return (
    <section
      dir={isRTL ? 'rtl' : 'ltr'}
      aria-label={t.schedule.bannerNextExam}
      onMouseMove={handleCardSpotlight}
      className="surface-card spotlight-card rounded-2xl p-5 sm:p-6 relative overflow-hidden space-y-5"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full opacity-[0.16]"
        style={{
          background: `radial-gradient(circle closest-side, ${countdown.accentColor} 0%, transparent 100%)`,
        }}
      />

      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.08em] border ${countdown.accentSoftBg} ${countdown.accentBorderClass} ${countdown.accentTextClass}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  countdown.urgency === 'critical' ? 'md:animate-pulse' : ''
                }`}
                style={{ backgroundColor: countdown.accentColor }}
                aria-hidden="true"
              />
              <span>
                {countdown.status === 'ongoing'
                  ? t.schedule.bannerInProgress
                  : t.schedule.bannerNextExam}
              </span>
            </span>

            <span dir="ltr" className="ltr-isolate font-mono text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#070B14] border border-white/[0.08] text-[#94A3B8]">
              {entry.code}
            </span>

            <span className="text-[11px] text-[#94A3B8] font-medium tabular-nums">
              {t.schedule.completedRatio(summary.completed, summary.total)}
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#F8FAFC] tracking-tight leading-snug">
              {f.subject}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[#CBD5E1]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
                <span>
                  {f.day}، {f.dateDisplay}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
                <span dir="ltr" className="ltr-isolate font-mono text-xs sm:text-[13px]">{f.timeDisplay}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'schedule' })}
              className="group/sched active:scale-[0.97] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border border-[#06B6D4]/35 bg-[#06B6D4]/12 text-[#67E8F9] hover:border-[#10B981]/55 hover:bg-[#10B981]/14 hover:text-[#6EE7B7] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{t.schedule.fullScheduleCta}</span>
              <ArrowRight
                className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-150 group-hover/sched:translate-x-0.5 rtl:group-hover/sched:-translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            {entry.linkedSubjectId && (
              <button
                type="button"
                onClick={() => onNavigate({ name: 'subject', subjectId: entry.linkedSubjectId! })}
                className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-white/[0.1] bg-[#070B14]/75 text-[#E2E8F0] hover:border-white/[0.22] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{t.schedule.studyQuizCta}</span>
                <ArrowRight className="w-3 h-3 rtl:rotate-180" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex justify-center lg:justify-end shrink-0">
          <CircularCountdown
            countdown={countdown}
            size="lg"
            showTickBoxes
            tickLayout="row"
            ariaLabel={`${f.subject}: ${countdown.label}`}
          />
        </div>
      </div>

      {timeline.length > 0 && (
        <div className="relative pt-4 border-t border-white/[0.07] flex items-center gap-2.5 overflow-x-auto pb-0.5 -mx-1 px-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B] whitespace-nowrap shrink-0 me-1">
            {t.schedule.upNext}
          </span>
          {timeline.map(({ entry: item, countdown: itemCd }) => {
            const itemFields = getExamLocalizedFields(item, lang);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate({ name: 'schedule' })}
                className="group/pill inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#070B14]/80 border border-white/[0.08] hover:border-[#06B6D4]/45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: itemCd.accentColor }}
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-[#E2E8F0] group-hover/pill:text-[#F8FAFC]">
                  {itemFields.shortName}
                </span>
                <span aria-hidden="true" className="text-[#64748B]">
                  ·
                </span>
                <span className={`text-[11px] font-semibold tabular-nums ${itemCd.accentTextClass}`}>
                  {itemCd.compactLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
