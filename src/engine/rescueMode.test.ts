import test from 'node:test';
import assert from 'node:assert/strict';
import type { Question, Subject } from '../types/curriculum';
import type { StudentProgress } from '../types/progress';
import type { ExamEntry } from '../data/examSchedule';
import type { MistakeVaultMap } from './mistakeVault';
import type { StorageLike } from './storage';
import {
  buildRescueQuizQuestions,
  computeRescueWindowFromExam,
  formatRescueHoursLeft,
  getLinkedExamForSubject,
  getSubjectRescueProgress,
  loadRescueProgress,
  RESCUE_PROGRESS_STORAGE_KEY,
  resetSubjectRescueProgress,
  saveSubjectRescueProgress,
} from './rescueMode';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function makeExam(startIso: string, endIso?: string): ExamEntry {
  return {
    id: 'test-exam',
    code: '001',
    subject: 'Test Subject',
    subjectEn: 'Test Subject',
    subjectAr: 'مادة اختبار',
    shortName: 'Test',
    shortNameEn: 'Test',
    shortNameAr: 'اختبار',
    day: 'Sunday',
    dayEn: 'Sunday',
    dayAr: 'الأحد',
    dateDisplay: 'Dec 27, 2026',
    dateDisplayEn: 'Dec 27, 2026',
    dateDisplayAr: '27 ديسمبر 2026',
    timeDisplay: '11:30 AM – 1:30 PM',
    timeDisplayEn: '11:30 AM – 1:30 PM',
    timeDisplayAr: '11:30 AM – 1:30 PM',
    startIso,
    endIso: endIso ?? startIso,
    linkedSubjectId: 'sub-a',
  };
}

function makeQuestion(id: string, skillId: string): Question {
  return {
    id,
    skillId,
    type: 'tf',
    prompt: `Prompt ${id}`,
    correctAnswer: 'true',
    explanation: `Explain ${id}`,
  };
}

function makeSubject(id: string, questionBank: Question[]): Subject {
  return {
    id,
    title: `Subject ${id}`,
    code: 'S-1',
    description: 'desc',
    status: 'active',
    accentColor: '#06B6D4',
    skills: [],
    modules: [],
    questionBank,
  };
}

function makeProgress(skillMetrics: StudentProgress['skillMetrics'] = {}): StudentProgress {
  return {
    version: 1,
    completedLessonIds: [],
    bookmarkedLessonIds: [],
    skillMetrics,
    quizHistory: [],
    lastLesson: null,
    studyDates: [],
    preferences: { studyMode: 'course', language: 'bilingual' },
    updatedAt: '2026-12-24T12:00:00Z',
  };
}

test('computeRescueWindowFromExam enforces exact 48h window and hides past/missing exams', () => {
  const startIso = '2026-12-27T11:30:00+02:00';
  const startMs = Date.parse(startIso);
  const exam = makeExam(startIso);

  // Exactly 48h before -> active
  const at48 = computeRescueWindowFromExam(exam, startMs - 48 * 3_600_000);
  assert.equal(at48.status, 'active');
  assert.equal(at48.isActive, true);
  assert.equal(at48.displayHours, 48);

  // Just over 48h before -> inactive
  const over48 = computeRescueWindowFromExam(exam, startMs - 48.05 * 3_600_000);
  assert.equal(over48.status, 'inactive');
  assert.equal(over48.isActive, false);

  // 18 minutes before -> active, rounds up to 1h minimum
  const near = computeRescueWindowFromExam(exam, startMs - 0.3 * 3_600_000);
  assert.equal(near.status, 'active');
  assert.equal(near.isActive, true);
  assert.equal(near.displayHours, 1);

  // Exactly at start and after -> past, never active
  const atStart = computeRescueWindowFromExam(exam, startMs);
  assert.equal(atStart.status, 'past');
  assert.equal(atStart.isActive, false);

  const past = computeRescueWindowFromExam(exam, startMs + 5 * 3_600_000);
  assert.equal(past.status, 'past');
  assert.equal(past.isActive, false);

  // Missing / invalid date -> none
  const missing = computeRescueWindowFromExam(null, startMs);
  assert.equal(missing.status, 'none');
  assert.equal(missing.isActive, false);

  const badDate = computeRescueWindowFromExam(makeExam('not-a-date'), startMs);
  assert.equal(badDate.status, 'none');
  assert.equal(badDate.isActive, false);
});

test('getLinkedExamForSubject resolves group child branches to their parent exam', () => {
  const mathExam = getLinkedExamForSubject('math-1');
  assert.equal(mathExam?.id, 'math-1');
  const direct = getLinkedExamForSubject('english-sim');
  assert.equal(direct?.id, 'english-sim');
});

test('formatRescueHoursLeft handles Arabic singular/dual/plural and English cleanly', () => {
  assert.equal(formatRescueHoursLeft(1, 'ar'), 'باقي ساعة');
  assert.equal(formatRescueHoursLeft(2, 'ar'), 'باقي ساعتين');
  assert.equal(formatRescueHoursLeft(5, 'ar'), 'باقي 5 ساعات');
  assert.equal(formatRescueHoursLeft(12, 'ar'), 'باقي 12 ساعة');
  assert.equal(formatRescueHoursLeft(48, 'ar'), 'باقي 48 ساعة');
  assert.equal(formatRescueHoursLeft(1, 'en'), '1h left');
  assert.equal(formatRescueHoursLeft(19, 'en'), '19h left');
});

test('buildRescueQuizQuestions prioritizes subject mistakes -> weak skills -> unattempted -> random fill without duplicates', () => {
  const bank: Question[] = [
    ...Array.from({ length: 4 }, (_, i) => makeQuestion(`m-${i}`, 'sk-weak')),
    ...Array.from({ length: 4 }, (_, i) => makeQuestion(`w-${i}`, 'sk-weak')),
    ...Array.from({ length: 4 }, (_, i) => makeQuestion(`l-${i}`, 'sk-low')),
    ...Array.from({ length: 3 }, (_, i) => makeQuestion(`u-${i}`, 'sk-new')),
    ...Array.from({ length: 5 }, (_, i) => makeQuestion(`ok-${i}`, 'sk-mastered')),
  ];
  const subject = makeSubject('sub-a', bank);

  const vault: MistakeVaultMap = {
    'm-0': {
      questionId: 'm-0',
      subjectId: 'sub-a',
      skillId: 'sk-weak',
      wrongCount: 1,
      consecutiveCorrectAfterMiss: 0,
      lastWrongAnswer: 'false',
      lastMissedAt: '2026-12-24T10:00:00Z',
    },
    'm-1': {
      questionId: 'm-1',
      subjectId: 'sub-a',
      skillId: 'sk-weak',
      wrongCount: 2,
      consecutiveCorrectAfterMiss: 0,
      lastWrongAnswer: 'false',
      lastMissedAt: '2026-12-24T11:00:00Z',
    },
    // Different subject's mistake must be ignored
    'other-q': {
      questionId: 'other-q',
      subjectId: 'sub-b',
      skillId: 'sk-other',
      wrongCount: 3,
      consecutiveCorrectAfterMiss: 0,
      lastWrongAnswer: 'false',
      lastMissedAt: '2026-12-24T12:00:00Z',
    },
  };

  const progress = makeProgress({
    'sk-weak': {
      skillId: 'sk-weak',
      subjectId: 'sub-a',
      attempts: 3,
      correct: 0,
      consecutiveWrong: 3,
      consecutiveCorrect: 0,
      totalWrong: 3,
      masteryScore: 0,
      needsRemediation: true,
      lastReviewed: '2026-12-24T10:00:00Z',
    },
    'sk-low': {
      skillId: 'sk-low',
      subjectId: 'sub-a',
      attempts: 2,
      correct: 1,
      consecutiveWrong: 0,
      consecutiveCorrect: 1,
      totalWrong: 1,
      masteryScore: 50,
      needsRemediation: false,
      lastReviewed: '2026-12-24T10:00:00Z',
    },
    'sk-mastered': {
      skillId: 'sk-mastered',
      subjectId: 'sub-a',
      attempts: 4,
      correct: 4,
      consecutiveWrong: 0,
      consecutiveCorrect: 4,
      totalWrong: 0,
      masteryScore: 100,
      needsRemediation: false,
      lastReviewed: '2026-12-24T10:00:00Z',
    },
  });

  // Fixed RNG for deterministic assertions
  const result = buildRescueQuizQuestions({
    subject,
    vault,
    progress,
    limit: 15,
    rng: () => 0.42,
  });

  assert.equal(result.questions.length, 15);
  const ids = result.questions.map((q) => q.id);
  // Strictly unique
  assert.equal(new Set(ids).size, 15);

  // First 2 must be subject mistakes ordered most recent first
  assert.equal(ids[0], 'm-1');
  assert.equal(ids[1], 'm-0');
  assert.ok(!ids.includes('other-q'));

  // Breakdown counts: 2 mistakes + 13 priority-2 (6 sk-weak remaining + 4 sk-low + 3 sk-new) + 0 fill
  assert.equal(result.breakdown.mistakeCount, 2);
  assert.equal(result.breakdown.weakSkillCount, 13);
  assert.equal(result.breakdown.fillCount, 0);

  // Next 6 must all come from sk-weak (m-2, m-3, w-0..w-3)
  assert.ok(result.questions.slice(2, 8).every((q) => q.skillId === 'sk-weak'));
  // Next 4 must come from sk-low
  assert.ok(result.questions.slice(8, 12).every((q) => q.skillId === 'sk-low'));
  // Next 3 must come from sk-new
  assert.ok(result.questions.slice(12, 15).every((q) => q.skillId === 'sk-new'));
});

test('buildRescueQuizQuestions fills remaining slots randomly and caps cleanly for small banks', () => {
  const bank = Array.from({ length: 6 }, (_, i) => makeQuestion(`q-${i}`, 'sk-done'));
  const subject = makeSubject('sub-small', bank);
  const progress = makeProgress({
    'sk-done': {
      skillId: 'sk-done',
      subjectId: 'sub-small',
      attempts: 5,
      correct: 5,
      consecutiveWrong: 0,
      consecutiveCorrect: 5,
      totalWrong: 0,
      masteryScore: 100,
      needsRemediation: false,
      lastReviewed: '2026-12-24T10:00:00Z',
    },
  });

  const result = buildRescueQuizQuestions({
    subject,
    vault: {},
    progress,
    limit: 15,
    rng: () => 0.1,
  });

  assert.equal(result.questions.length, 6);
  assert.equal(result.breakdown.mistakeCount, 0);
  assert.equal(result.breakdown.weakSkillCount, 0);
  assert.equal(result.breakdown.fillCount, 6);
  assert.equal(new Set(result.questions.map((q) => q.id)).size, 6);
});

test('rescue progress storage round-trips, resets, and handles corrupted JSON safely', () => {
  const storage = createMemoryStorage();
  const initial = getSubjectRescueProgress('english-sim', storage);
  assert.deepEqual(
    { s1: initial.step1Done, s2: initial.step2Done, s3: initial.step3Done },
    { s1: false, s2: false, s3: false }
  );

  saveSubjectRescueProgress('english-sim', { step1Done: true }, storage);
  saveSubjectRescueProgress('english-sim', { step2Done: true }, storage);
  const updated = getSubjectRescueProgress('english-sim', storage);
  assert.equal(updated.step1Done, true);
  assert.equal(updated.step2Done, true);
  assert.equal(updated.step3Done, false);

  resetSubjectRescueProgress('english-sim', storage);
  const afterReset = getSubjectRescueProgress('english-sim', storage);
  assert.equal(afterReset.step1Done, false);
  assert.equal(storage.getItem(RESCUE_PROGRESS_STORAGE_KEY), null);

  // Corrupted JSON clears gracefully
  storage.setItem(RESCUE_PROGRESS_STORAGE_KEY, '{bad json');
  assert.deepEqual(loadRescueProgress(storage), {});
  assert.equal(storage.getItem(RESCUE_PROGRESS_STORAGE_KEY), null);
});
