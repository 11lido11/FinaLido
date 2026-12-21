import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXAM_SCHEDULE,
  formatArabicDaysLeft,
  getCairoCalendarDaysDiff,
  getExamCountdown,
  getExamLocalizedFields,
  getExamSummaryCounts,
  getNextExam,
  getUpcomingTimeline,
  getExamForSubject,
} from './examSchedule';

test('EXAM_SCHEDULE contains all 8 official Term 1 SIM exams with bilingual Math same-slot notes', () => {
  assert.equal(EXAM_SCHEDULE.length, 8);
  const math0 = EXAM_SCHEDULE.find((e) => e.id === 'math-0');
  const math1 = EXAM_SCHEDULE.find((e) => e.id === 'math-1');
  assert.ok(math0 && math1);
  assert.equal(math0.sameSlotNoteEn, 'Same slot as Mathematics (1) — depending on your registration');
  assert.equal(math1.sameSlotNoteEn, 'Same slot as Mathematics (0) — depending on your registration');
  assert.equal(math0.sameSlotNoteAr, 'نفس موعد رياضيات (1) — حسب تسجيلك');
  assert.equal(math1.sameSlotNoteAr, 'نفس موعد رياضيات (0) — حسب تسجيلك');
  assert.equal(math0.startIso, math1.startIso);
  assert.equal(getExamLocalizedFields(math0, 'ar').day, 'الأحد');
  assert.equal(getExamLocalizedFields(math0, 'en').day, 'Sunday');
});

test('getCairoCalendarDaysDiff computes exact calendar days across Cairo midnight', () => {
  const beforeMidnight = Date.parse('2026-12-23T23:55:00+02:00');
  const afterMidnight = Date.parse('2026-12-24T00:05:00+02:00');
  assert.equal(getCairoCalendarDaysDiff(beforeMidnight, afterMidnight), 1);

  const targetSameDay = Date.parse('2026-12-24T11:30:00+02:00');
  assert.equal(getCairoCalendarDaysDiff(afterMidnight, targetSameDay), 0);

  const utcInstant = Date.parse('2026-12-23T21:55:00Z');
  assert.equal(getCairoCalendarDaysDiff(utcInstant, targetSameDay), 1);
});

test('getExamCountdown handles English states cleanly', () => {
  const selfMgmt = EXAM_SCHEDULE[0];

  const fourDays = getExamCountdown(selfMgmt, Date.parse('2026-12-20T14:00:00+02:00'), 'en');
  assert.equal(fourDays.status, 'upcoming');
  assert.equal(fourDays.calendarDaysLeft, 4);
  assert.equal(fourDays.urgency, 'urgent');
  assert.equal(fourDays.accentColor, '#F59E0B');
  assert.equal(fourDays.label, '4 days left');
  assert.equal(fourDays.compactLabel, '4d left');

  const tomorrow = getExamCountdown(selfMgmt, Date.parse('2026-12-23T22:00:00+02:00'), 'en');
  assert.equal(tomorrow.label, 'Tomorrow!');
  assert.equal(tomorrow.urgency, 'critical');
  assert.equal(tomorrow.accentColor, '#F43F5E');

  const today = getExamCountdown(selfMgmt, Date.parse('2026-12-24T08:00:00+02:00'), 'en');
  assert.equal(today.label, 'Today!');
  assert.equal(today.urgency, 'critical');
  assert.equal(today.ringProgress, 96);

  const ongoing = getExamCountdown(selfMgmt, Date.parse('2026-12-24T12:15:00+02:00'), 'en');
  assert.equal(ongoing.status, 'ongoing');
  assert.equal(ongoing.label, 'In Progress!');
  assert.equal(ongoing.ringProgress, 100);

  const done = getExamCountdown(selfMgmt, Date.parse('2026-12-24T13:30:01+02:00'), 'en');
  assert.equal(done.status, 'done');
  assert.equal(done.label, 'Done');
  assert.equal(done.compactLabel, 'Done ✓');
  assert.equal(done.ringProgress, 100);
});

test('getExamCountdown and formatArabicDaysLeft use proper Arabic grammar', () => {
  assert.equal(formatArabicDaysLeft(0), 'النهاردة!');
  assert.equal(formatArabicDaysLeft(1), 'بكرا!');
  assert.equal(formatArabicDaysLeft(2), 'فاضل يومين');
  assert.equal(formatArabicDaysLeft(4), 'فاضل 4 أيام');
  assert.equal(formatArabicDaysLeft(10), 'فاضل 10 أيام');
  assert.equal(formatArabicDaysLeft(11), 'فاضل 11 يوم');

  const selfMgmt = EXAM_SCHEDULE[0];
  assert.equal(
    getExamCountdown(selfMgmt, Date.parse('2026-12-24T13:30:01+02:00'), 'ar').label,
    'خلص ✓'
  );
  assert.equal(
    getExamCountdown(selfMgmt, Date.parse('2026-12-24T12:15:00+02:00'), 'ar').label,
    'شغّال دلوقتي!'
  );
  assert.equal(
    getExamCountdown(selfMgmt, Date.parse('2026-12-22T12:00:00+02:00'), 'ar').label,
    'فاضل يومين'
  );
  assert.equal(
    getExamCountdown(selfMgmt, Date.parse('2026-12-20T14:00:00+02:00'), 'ar').label,
    'فاضل 4 أيام'
  );
});

test('urgency color buckets match specification (>10 Emerald, 5-10 Cyan, 2-4 Amber, 0-1 Rose)', () => {
  const now = Date.parse('2026-12-20T14:00:00+02:00');
  const physics = EXAM_SCHEDULE.find((e) => e.id === 'physics-1')!;
  const english = EXAM_SCHEDULE.find((e) => e.id === 'english-sim')!;
  const selfMgmt = EXAM_SCHEDULE.find((e) => e.id === 'self-management')!;

  const p = getExamCountdown(physics, now);
  const en = getExamCountdown(english, now);
  const sm = getExamCountdown(selfMgmt, now);

  assert.equal(p.accentColor, '#10B981');
  assert.equal(en.accentColor, '#06B6D4');
  assert.equal(sm.accentColor, '#F59E0B');

  assert.ok(sm.ringProgress > en.ringProgress);
  assert.ok(en.ringProgress > p.ringProgress);
});

test('hidden exams are skipped by getNextExam, timeline, summary counts, and subject lookup', () => {
  const now = Date.parse('2026-12-20T14:00:00+02:00');
  const hidden = ['self-management', 'math-0'];

  const next = getNextExam(hidden, now);
  assert.ok(next);
  assert.equal(next.entry.id, 'english-sim');

  const timeline = getUpcomingTimeline(hidden, now, next.entry.id, 3);
  assert.equal(timeline.length, 3);
  assert.deepEqual(
    timeline.map((t) => t.entry.id),
    ['psychology-sim', 'intro-computing-tech', 'math-1']
  );

  const afterAll = Date.parse('2027-01-12T00:00:00+02:00');
  assert.equal(getNextExam([], afterAll), null);
  const counts = getExamSummaryCounts(['math-0'], afterAll);
  assert.equal(counts.completed, 7);
  assert.equal(counts.total, 7);
  assert.equal(counts.allDone, true);

  assert.equal(getExamForSubject('calculus', [])?.id, 'math-1');
  assert.equal(getExamForSubject('calculus', ['math-1']), undefined);
  assert.equal(getExamForSubject('psychology', [])?.id, 'psychology-sim');
  assert.equal(getExamForSubject('psychology', ['psychology-sim']), undefined);
  assert.equal(getExamForSubject('computer-programming-1', [])?.id, 'computer-programming');
});
