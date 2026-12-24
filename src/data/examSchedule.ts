export type ScheduleLang = 'ar' | 'en';

export interface ExamEntry {
  id: string;
  code: string;
  subject: string;
  subjectAr: string;
  subjectEn: string;
  shortName: string;
  shortNameAr: string;
  shortNameEn: string;
  day: string;
  dayAr: string;
  dayEn: string;
  dateDisplay: string;
  dateDisplayAr: string;
  dateDisplayEn: string;
  timeDisplay: string;
  timeDisplayAr: string;
  timeDisplayEn: string;
  startIso: string;
  endIso: string;
  linkedSubjectId?: string;
  sameSlotNote?: string;
  sameSlotNoteAr?: string;
  sameSlotNoteEn?: string;
}

export type ExamStatus = 'upcoming' | 'ongoing' | 'done';

export type ExamUrgency = 'safe' | 'soon' | 'urgent' | 'critical' | 'done';

export interface ExamCountdownState {
  status: ExamStatus;
  urgency: ExamUrgency;
  /** Exact calendar day difference in Africa/Cairo timezone (>= 0 for upcoming/ongoing, < 0 when past day) */
  calendarDaysLeft: number;
  /** Remaining duration broken down for live ticking boxes */
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** Remaining milliseconds until start (or 0 if ongoing/done) */
  msRemaining: number;
  /** 0..100 fill relative to a 30-day window (closer exams look fuller; done = 100) */
  ringProgress: number;
  /** Localized full label, e.g. "4 days left" / "فاضل 4 أيام" */
  label: string;
  /** Localized compact badge label, e.g. "4d left" / "فاضل 4 أيام" */
  compactLabel: string;
  /** Center ring sub-caption */
  subLabel: string;
  /** Primary stroke/accent color matching FINALIDO palette */
  accentColor: string;
  /** Optional secondary color for gradient accents */
  accentSoftBg: string;
  /** Border tint color class */
  accentBorderClass: string;
  /** Text tint color class */
  accentTextClass: string;
}

export const CAIRO_TIMEZONE = 'Africa/Cairo';
export const COUNTDOWN_WINDOW_DAYS = 30;
export const HIDDEN_EXAMS_STORAGE_KEY = 'finalido_v1_hidden_exams';

/**
 * Single source of truth for the official Term 1 Final Exam Schedule
 * (Faculty of Science — SIM, First Year, Alexandria University).
 * All timestamps use explicit Egypt Standard Time (+02:00 / Africa/Cairo).
 */
export const EXAM_SCHEDULE: ExamEntry[] = [
  {
    id: 'self-management',
    code: '049900018',
    subject: 'Self Management SIM',
    subjectEn: 'Self Management SIM',
    subjectAr: 'إدارة الذات (Self Management SIM)',
    shortName: 'Self Mgmt',
    shortNameEn: 'Self Mgmt',
    shortNameAr: 'إدارة الذات',
    day: 'Thursday',
    dayEn: 'Thursday',
    dayAr: 'الخميس',
    dateDisplay: 'Dec 24, 2026',
    dateDisplayEn: 'Dec 24, 2026',
    dateDisplayAr: '24 ديسمبر 2026',
    timeDisplay: '11:30 AM – 1:30 PM',
    timeDisplayEn: '11:30 AM – 1:30 PM',
    timeDisplayAr: '11:30 AM – 1:30 PM',
    startIso: '2026-12-24T11:30:00+02:00',
    endIso: '2026-12-24T13:30:00+02:00',
    linkedSubjectId: 'self-management',
  },
  {
    id: 'english-sim',
    code: '040000002',
    subject: 'English Language SIM',
    subjectEn: 'English Language SIM',
    subjectAr: 'اللغة الإنجليزية (English SIM)',
    shortName: 'English',
    shortNameEn: 'English',
    shortNameAr: 'إنجليزي',
    day: 'Sunday',
    dayEn: 'Sunday',
    dayAr: 'الأحد',
    dateDisplay: 'Dec 27, 2026',
    dateDisplayEn: 'Dec 27, 2026',
    dateDisplayAr: '27 ديسمبر 2026',
    timeDisplay: '11:30 AM – 1:30 PM',
    timeDisplayEn: '11:30 AM – 1:30 PM',
    timeDisplayAr: '11:30 AM – 1:30 PM',
    startIso: '2026-12-27T11:30:00+02:00',
    endIso: '2026-12-27T13:30:00+02:00',
    linkedSubjectId: 'english-sim',
  },
  {
    id: 'psychology-sim',
    code: '040000056',
    subject: 'Introduction to Psychology SIM',
    subjectEn: 'Introduction to Psychology SIM',
    subjectAr: 'مقدمة علم النفس (Psychology SIM)',
    shortName: 'Psychology',
    shortNameEn: 'Psychology',
    shortNameAr: 'علم النفس',
    day: 'Monday',
    dayEn: 'Monday',
    dayAr: 'الإثنين',
    dateDisplay: 'Dec 28, 2026',
    dateDisplayEn: 'Dec 28, 2026',
    dateDisplayAr: '28 ديسمبر 2026',
    timeDisplay: '11:30 AM – 1:30 PM',
    timeDisplayEn: '11:30 AM – 1:30 PM',
    timeDisplayAr: '11:30 AM – 1:30 PM',
    startIso: '2026-12-28T11:30:00+02:00',
    endIso: '2026-12-28T13:30:00+02:00',
    linkedSubjectId: 'psychology',
  },
  {
    id: 'intro-computing-tech',
    code: '04170103',
    subject: 'Introduction to Computing Technology',
    subjectEn: 'Introduction to Computing Technology',
    subjectAr: 'مقدمة تكنولوجيا الحاسوب',
    shortName: 'Computing Tech',
    shortNameEn: 'Computing Tech',
    shortNameAr: 'تكنولوجيا الحاسوب',
    day: 'Thursday',
    dayEn: 'Thursday',
    dayAr: 'الخميس',
    dateDisplay: 'Dec 31, 2026',
    dateDisplayEn: 'Dec 31, 2026',
    dateDisplayAr: '31 ديسمبر 2026',
    timeDisplay: '2:00 PM – 4:00 PM',
    timeDisplayEn: '2:00 PM – 4:00 PM',
    timeDisplayAr: '2:00 PM – 4:00 PM',
    startIso: '2026-12-31T14:00:00+02:00',
    endIso: '2026-12-31T16:00:00+02:00',
    linkedSubjectId: 'intro-computing-tech',
  },
  {
    id: 'math-0',
    code: '04170100',
    subject: 'Mathematics (0)',
    subjectEn: 'Mathematics (0)',
    subjectAr: 'رياضيات (0) — Math (0)',
    shortName: 'Math (0)',
    shortNameEn: 'Math (0)',
    shortNameAr: 'رياضيات (0)',
    day: 'Sunday',
    dayEn: 'Sunday',
    dayAr: 'الأحد',
    dateDisplay: 'Jan 3, 2027',
    dateDisplayEn: 'Jan 3, 2027',
    dateDisplayAr: '3 يناير 2027',
    timeDisplay: '11:30 AM – 1:30 PM',
    timeDisplayEn: '11:30 AM – 1:30 PM',
    timeDisplayAr: '11:30 AM – 1:30 PM',
    startIso: '2027-01-03T11:30:00+02:00',
    endIso: '2027-01-03T13:30:00+02:00',
    sameSlotNote: 'Same slot as Mathematics (1) — depending on your registration',
    sameSlotNoteEn: 'Same slot as Mathematics (1) — depending on your registration',
    sameSlotNoteAr: 'نفس موعد رياضيات (1) — حسب تسجيلك',
  },
  {
    id: 'math-1',
    code: '04170101',
    subject: 'Mathematics (1)',
    subjectEn: 'Mathematics (1)',
    subjectAr: 'رياضيات (1) — Math (1)',
    shortName: 'Math (1)',
    shortNameEn: 'Math (1)',
    shortNameAr: 'رياضيات (1)',
    day: 'Sunday',
    dayEn: 'Sunday',
    dayAr: 'الأحد',
    dateDisplay: 'Jan 3, 2027',
    dateDisplayEn: 'Jan 3, 2027',
    dateDisplayAr: '3 يناير 2027',
    timeDisplay: '11:30 AM – 1:30 PM',
    timeDisplayEn: '11:30 AM – 1:30 PM',
    timeDisplayAr: '11:30 AM – 1:30 PM',
    startIso: '2027-01-03T11:30:00+02:00',
    endIso: '2027-01-03T13:30:00+02:00',
    linkedSubjectId: 'calculus',
    sameSlotNote: 'Same slot as Mathematics (0) — depending on your registration',
    sameSlotNoteEn: 'Same slot as Mathematics (0) — depending on your registration',
    sameSlotNoteAr: 'نفس موعد رياضيات (0) — حسب تسجيلك',
  },
  {
    id: 'computer-programming',
    code: '04170108',
    subject: 'Computer Programming',
    subjectEn: 'Computer Programming',
    subjectAr: 'برمجة الحاسوب (Java)',
    shortName: 'Programming',
    shortNameEn: 'Programming',
    shortNameAr: 'برمجة',
    day: 'Tuesday',
    dayEn: 'Tuesday',
    dayAr: 'الثلاثاء',
    dateDisplay: 'Jan 5, 2027',
    dateDisplayEn: 'Jan 5, 2027',
    dateDisplayAr: '5 يناير 2027',
    timeDisplay: '11:30 AM – 1:30 PM',
    timeDisplayEn: '11:30 AM – 1:30 PM',
    timeDisplayAr: '11:30 AM – 1:30 PM',
    startIso: '2027-01-05T11:30:00+02:00',
    endIso: '2027-01-05T13:30:00+02:00',
    linkedSubjectId: 'computer-programming-1',
  },
  {
    id: 'physics-1',
    code: '04170105',
    subject: 'Physics (1)',
    subjectEn: 'Physics (1)',
    subjectAr: 'فيزياء (1) — Physics (1)',
    shortName: 'Physics (1)',
    shortNameEn: 'Physics (1)',
    shortNameAr: 'فيزياء (1)',
    day: 'Monday',
    dayEn: 'Monday',
    dayAr: 'الإثنين',
    dateDisplay: 'Jan 11, 2027',
    dateDisplayEn: 'Jan 11, 2027',
    dateDisplayAr: '11 يناير 2027',
    timeDisplay: '9:00 AM – 11:00 AM',
    timeDisplayEn: '9:00 AM – 11:00 AM',
    timeDisplayAr: '9:00 AM – 11:00 AM',
    startIso: '2027-01-11T09:00:00+02:00',
    endIso: '2027-01-11T11:00:00+02:00',
    linkedSubjectId: 'physics',
  },
];

export function getExamLocalizedFields(entry: ExamEntry, lang: ScheduleLang) {
  return {
    subject: lang === 'ar' ? entry.subjectAr : entry.subjectEn,
    shortName: lang === 'ar' ? entry.shortNameAr : entry.shortNameEn,
    day: lang === 'ar' ? entry.dayAr : entry.dayEn,
    dateDisplay: lang === 'ar' ? entry.dateDisplayAr : entry.dateDisplayEn,
    timeDisplay: lang === 'ar' ? entry.timeDisplayAr : entry.timeDisplayEn,
    sameSlotNote: lang === 'ar' ? entry.sameSlotNoteAr : entry.sameSlotNoteEn,
  };
}

export function formatArabicDaysLeft(days: number): string {
  if (days <= 0) return 'النهاردة!';
  if (days === 1) return 'بكرا!';
  if (days === 2) return 'فاضل يومين';
  if (days <= 10) return `فاضل ${days} أيام`;
  return `فاضل ${days} يوم`;
}

const cairoDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: CAIRO_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Returns the UTC epoch milliseconds corresponding to midnight (00:00)
 * of the given instant's calendar date in Africa/Cairo timezone.
 */
export function getCairoDaySerial(dateMs: number): number {
  const parts = cairoDateFormatter.formatToParts(new Date(dateMs));
  const year = Number(parts.find((p) => p.type === 'year')?.value ?? '1970');
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? '1');
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? '1');
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

/**
 * Exact calendar day difference between `nowMs` and `targetMs` in Africa/Cairo timezone.
 */
export function getCairoCalendarDaysDiff(nowMs: number, targetMs: number): number {
  return getCairoDaySerial(targetMs) - getCairoDaySerial(nowMs);
}

export function getUrgencyStyle(urgency: ExamUrgency): {
  accentColor: string;
  accentSoftBg: string;
  accentBorderClass: string;
  accentTextClass: string;
} {
  switch (urgency) {
    case 'safe':
      return {
        accentColor: '#10B981',
        accentSoftBg: 'bg-[#10B981]/12',
        accentBorderClass: 'border-[#10B981]/30',
        accentTextClass: 'text-[#34D399]',
      };
    case 'soon':
      return {
        accentColor: '#06B6D4',
        accentSoftBg: 'bg-[#06B6D4]/12',
        accentBorderClass: 'border-[#06B6D4]/30',
        accentTextClass: 'text-[#22D3EE]',
      };
    case 'urgent':
      return {
        accentColor: '#F59E0B',
        accentSoftBg: 'bg-[#F59E0B]/12',
        accentBorderClass: 'border-[#F59E0B]/30',
        accentTextClass: 'text-[#FBBF24]',
      };
    case 'critical':
      return {
        accentColor: '#F43F5E',
        accentSoftBg: 'bg-[#F43F5E]/12',
        accentBorderClass: 'border-[#F43F5E]/35',
        accentTextClass: 'text-[#FB7185]',
      };
    case 'done':
      return {
        accentColor: '#34D399',
        accentSoftBg: 'bg-[#10B981]/10',
        accentBorderClass: 'border-[#10B981]/22',
        accentTextClass: 'text-[#6EE7B7]/85',
      };
  }
}

export function computeRingProgress(daysLeft: number, status: ExamStatus): number {
  if (status === 'done' || status === 'ongoing') return 100;
  if (daysLeft <= 0) return 96;
  const clamped = Math.min(COUNTDOWN_WINDOW_DAYS, Math.max(0, daysLeft));
  const ratio = (COUNTDOWN_WINDOW_DAYS - clamped) / COUNTDOWN_WINDOW_DAYS;
  return Math.max(6, Math.min(98, Math.round(ratio * 100)));
}

export function getExamCountdown(
  entry: ExamEntry,
  nowMs: number = Date.now(),
  lang: ScheduleLang = 'en'
): ExamCountdownState {
  const startMs = Date.parse(entry.startIso);
  const endMs = Date.parse(entry.endIso);
  const calendarDaysLeft = getCairoCalendarDaysDiff(nowMs, startMs);

  if (nowMs >= endMs) {
    const style = getUrgencyStyle('done');
    return {
      status: 'done',
      urgency: 'done',
      calendarDaysLeft,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      msRemaining: 0,
      ringProgress: 100,
      label: lang === 'ar' ? 'خلص ✓' : 'Done',
      compactLabel: lang === 'ar' ? 'خلص ✓' : 'Done ✓',
      subLabel: lang === 'ar' ? 'خلص' : 'Done',
      ...style,
    };
  }

  if (nowMs >= startMs && nowMs < endMs) {
    const style = getUrgencyStyle('critical');
    const leftMs = Math.max(0, endMs - nowMs);
    const totalSec = Math.floor(leftMs / 1000);
    return {
      status: 'ongoing',
      urgency: 'critical',
      calendarDaysLeft: 0,
      days: 0,
      hours: Math.floor(totalSec / 3600),
      minutes: Math.floor((totalSec % 3600) / 60),
      seconds: totalSec % 60,
      msRemaining: leftMs,
      ringProgress: 100,
      label: lang === 'ar' ? 'شغّال دلوقتي!' : 'In Progress!',
      compactLabel: lang === 'ar' ? 'شغّال دلوقتي!' : 'In Progress!',
      subLabel: lang === 'ar' ? 'الآن' : 'Live',
      ...style,
    };
  }

  // Upcoming
  const msRemaining = Math.max(0, startMs - nowMs);
  const totalSec = Math.floor(msRemaining / 1000);
  const days = Math.floor(totalSec / 86_400);
  const hours = Math.floor((totalSec % 86_400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  let urgency: ExamUrgency;
  if (calendarDaysLeft <= 1) {
    urgency = 'critical';
  } else if (calendarDaysLeft <= 4) {
    urgency = 'urgent';
  } else if (calendarDaysLeft <= 10) {
    urgency = 'soon';
  } else {
    urgency = 'safe';
  }

  let label: string;
  let compactLabel: string;
  let subLabel: string;
  if (lang === 'ar') {
    label = formatArabicDaysLeft(calendarDaysLeft);
    compactLabel = label;
    if (calendarDaysLeft <= 0) subLabel = 'النهاردة!';
    else if (calendarDaysLeft === 1) subLabel = 'بكرا!';
    else if (calendarDaysLeft === 2) subLabel = 'يومين';
    else if (calendarDaysLeft <= 10) subLabel = 'أيام';
    else subLabel = 'يوم';
  } else if (calendarDaysLeft <= 0) {
    label = 'Today!';
    compactLabel = 'Today!';
    subLabel = 'Today!';
  } else if (calendarDaysLeft === 1) {
    label = 'Tomorrow!';
    compactLabel = 'Tomorrow!';
    subLabel = 'Tomorrow';
  } else {
    label = `${calendarDaysLeft} days left`;
    compactLabel = `${calendarDaysLeft}d left`;
    subLabel = 'days left';
  }

  const style = getUrgencyStyle(urgency);
  return {
    status: 'upcoming',
    urgency,
    calendarDaysLeft,
    days,
    hours,
    minutes,
    seconds,
    msRemaining,
    ringProgress: computeRingProgress(calendarDaysLeft, 'upcoming'),
    label,
    compactLabel,
    subLabel,
    ...style,
  };
}

export function getVisibleExams(hiddenIds: readonly string[]): ExamEntry[] {
  const hiddenSet = new Set(hiddenIds);
  return EXAM_SCHEDULE.filter((e) => !hiddenSet.has(e.id));
}

export function getNextExam(
  hiddenIds: readonly string[],
  nowMs: number = Date.now(),
  lang: ScheduleLang = 'en'
): { entry: ExamEntry; countdown: ExamCountdownState } | null {
  const visible = getVisibleExams(hiddenIds);
  for (const entry of visible) {
    const countdown = getExamCountdown(entry, nowMs, lang);
    if (countdown.status !== 'done') {
      return { entry, countdown };
    }
  }
  return null;
}

export function getUpcomingTimeline(
  hiddenIds: readonly string[],
  nowMs: number = Date.now(),
  excludeId?: string,
  limit = 4,
  lang: ScheduleLang = 'en'
): Array<{ entry: ExamEntry; countdown: ExamCountdownState }> {
  const visible = getVisibleExams(hiddenIds);
  const out: Array<{ entry: ExamEntry; countdown: ExamCountdownState }> = [];
  for (const entry of visible) {
    if (entry.id === excludeId) continue;
    const countdown = getExamCountdown(entry, nowMs, lang);
    if (countdown.status !== 'done') {
      out.push({ entry, countdown });
      if (out.length >= limit) break;
    }
  }
  return out;
}

export function getExamSummaryCounts(
  hiddenIds: readonly string[],
  nowMs: number = Date.now()
): { completed: number; total: number; allDone: boolean } {
  const visible = getVisibleExams(hiddenIds);
  const completed = visible.filter((e) => getExamCountdown(e, nowMs).status === 'done').length;
  return {
    completed,
    total: visible.length,
    allDone: visible.length > 0 && completed === visible.length,
  };
}

/**
 * Returns the exam linked to a platform subject ID (skipping hidden entries if an alternative exists).
 */
export function getExamForSubject(
  subjectId: string,
  hiddenIds: readonly string[] = []
): ExamEntry | undefined {
  const hiddenSet = new Set(hiddenIds);
  const matches = EXAM_SCHEDULE.filter((e) => e.linkedSubjectId === subjectId);
  if (matches.length === 0) return undefined;
  return matches.find((e) => !hiddenSet.has(e.id));
}

export function loadHiddenExamIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HIDDEN_EXAMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validIds = new Set(EXAM_SCHEDULE.map((e) => e.id));
    return parsed.filter((id): id is string => typeof id === 'string' && validIds.has(id));
  } catch {
    return [];
  }
}

export function saveHiddenExamIds(ids: readonly string[]): string[] {
  const validIds = new Set(EXAM_SCHEDULE.map((e) => e.id));
  const unique = Array.from(new Set(ids.filter((id) => validIds.has(id))));
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HIDDEN_EXAMS_STORAGE_KEY, JSON.stringify(unique));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
  return unique;
}
