import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fisherYatesShuffle,
  shuffleQuizQuestions,
  hasDifficultyMetadata,
  filterQuestionsByDifficulty,
  orderQuizQuestions,
  gradeQuestionAnswer,
  recordSkillAnswer,
  markSkillRemediationReviewed,
  selectQuizQuestions,
  getSkillStatus,
  ALL_SECTIONS,
  filterQuestionsBySection,
  listQuestionSections,
  getSectionOptions,
} from './assessmentEngine';
import {
  createEmptyProgress,
  calculateStreak,
  exportProgressJSON,
  parseImportedProgress,
  loadProgress,
  saveProgress,
  PROGRESS_STORAGE_KEY,
  type StorageLike,
} from './storage';
import type { Question, Subject } from '../types/curriculum';

function createDeterministicRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

test('fisherYatesShuffle preserves all items without mutating input', () => {
  const original = [1, 2, 3, 4, 5, 6];
  const shuffled = fisherYatesShuffle(original, createDeterministicRng(42));
  assert.deepEqual(original, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...shuffled].sort(), [1, 2, 3, 4, 5, 6]);
});

test('shuffleQuizQuestions keeps MCQ option IDs mapped accurately for grading', () => {
  const q: Question = {
    id: 'q1',
    skillId: 'casting_incdec_ascii',
    type: 'mcq',
    prompt: 'What is (int) 3.9?',
    options: [
      { id: 'a', text: '3' },
      { id: 'b', text: '4' },
      { id: 'c', text: '3.9' },
      { id: 'd', text: 'Error' },
    ],
    correctAnswer: 'a',
    explanation: 'Casting truncates.',
  };

  const [shuffled] = shuffleQuizQuestions([q], createDeterministicRng(99));
  assert.equal(shuffled.shuffledOptions?.length, 4);
  const correctOpt = shuffled.shuffledOptions?.find((o) => o.text === '3');
  assert.ok(correctOpt);
  assert.equal(gradeQuestionAnswer(shuffled, correctOpt.id), true);
  assert.equal(gradeQuestionAnswer(shuffled, 'b'), false);
});

test('gradeQuestionAnswer normalizes short answers, decimals, parentheses, and preserves binary zeros', () => {
  const shortQ: Question = {
    id: 'qs',
    skillId: 'arrays_1d',
    type: 'short',
    prompt: 'Last index of array of length 5?',
    correctAnswer: '4 | four',
    explanation: '0-based indexing.',
  };
  assert.equal(gradeQuestionAnswer(shortQ, '  4  '), true);
  assert.equal(gradeQuestionAnswer(shortQ, 'FOUR'), true);
  assert.equal(gradeQuestionAnswer(shortQ, '(4)'), true);
  assert.equal(gradeQuestionAnswer(shortQ, '4.0'), true);
  assert.equal(gradeQuestionAnswer(shortQ, '5'), false);
  assert.equal(gradeQuestionAnswer(shortQ, '   '), false);

  const decQ: Question = {
    id: 'qd',
    skillId: 'types_operators_precedence',
    type: 'short',
    prompt: 'What is 1.0 / 2?',
    correctAnswer: '0.5',
    explanation: 'Floating-point division.',
  };
  assert.equal(gradeQuestionAnswer(decQ, '.5'), true);
  assert.equal(gradeQuestionAnswer(decQ, '0.50'), true);
  assert.equal(gradeQuestionAnswer(decQ, ' (0.5) '), true);
  assert.equal(gradeQuestionAnswer(decQ, '+.5'), true);
  assert.equal(gradeQuestionAnswer(decQ, '0.25'), false);

  const unitQ: Question = {
    id: 'qu',
    skillId: 'ict_entropy_compression',
    type: 'short',
    prompt: 'Storage size?',
    correctAnswer: '16 bits',
    explanation: 'Unit spacing ignored.',
  };
  assert.equal(gradeQuestionAnswer(unitQ, '16bits'), true);
  assert.equal(gradeQuestionAnswer(unitQ, '16   BITS'), true);

  const binQ: Question = {
    id: 'qb',
    skillId: 'ict_twos_complement',
    type: 'short',
    prompt: 'Write 4-bit binary for +2',
    correctAnswer: '0010',
    explanation: 'Leading zeros matter for fixed-width binary.',
  };
  assert.equal(gradeQuestionAnswer(binQ, '0010'), true);
  assert.equal(gradeQuestionAnswer(binQ, '10'), false);
});

test('gradeQuestionAnswer normalizes True/False across boolean, casing, and t/f shorthand', () => {
  const tfTrue: Question = {
    id: 'qt1',
    skillId: 'java_basics_jvm',
    type: 'tf',
    prompt: 'Bytecode runs on JVM.',
    correctAnswer: 'true',
    explanation: 'Yes.',
  };
  assert.equal(gradeQuestionAnswer(tfTrue, 'true'), true);
  assert.equal(gradeQuestionAnswer(tfTrue, 'True'), true);
  assert.equal(gradeQuestionAnswer(tfTrue, ' T '), true);
  assert.equal(gradeQuestionAnswer(tfTrue, true), true);
  assert.equal(gradeQuestionAnswer(tfTrue, 'f'), false);
  assert.equal(gradeQuestionAnswer(tfTrue, false), false);

  const tfFalse: Question = {
    id: 'qt2',
    skillId: 'java_basics_jvm',
    type: 'tf',
    prompt: 'javac outputs native x86 directly.',
    correctAnswer: 'False',
    explanation: 'No.',
  };
  assert.equal(gradeQuestionAnswer(tfFalse, 'false'), true);
  assert.equal(gradeQuestionAnswer(tfFalse, 'F'), true);
  assert.equal(gradeQuestionAnswer(tfFalse, false), true);
  assert.equal(gradeQuestionAnswer(tfFalse, 'true'), false);
});

test('failure trigger fires strictly once per skill while continuing to track needsRemediation', () => {
  let progress = createEmptyProgress();

  // 1st wrong on skill A -> no trigger
  const r1 = recordSkillAnswer(progress, 'java', 'loops_control', false);
  progress = r1.updatedProgress;
  assert.equal(r1.triggeredRemediation, false);
  assert.equal(r1.updatedMetric.consecutiveWrong, 1);
  assert.equal(r1.updatedMetric.needsRemediation, false);
  assert.equal(r1.updatedMetric.remediationAlertShown, false);

  // 1st wrong on skill B -> still no trigger for either
  const rB = recordSkillAnswer(progress, 'java', 'arrays_1d', false);
  progress = rB.updatedProgress;
  assert.equal(rB.triggeredRemediation, false);
  assert.equal(rB.updatedMetric.consecutiveWrong, 1);

  // 2nd consecutive wrong on skill A -> TRIGGERS remediation ONCE
  const r2 = recordSkillAnswer(progress, 'java', 'loops_control', false);
  progress = r2.updatedProgress;
  assert.equal(r2.triggeredRemediation, true);
  assert.equal(r2.updatedMetric.consecutiveWrong, 2);
  assert.equal(r2.updatedMetric.needsRemediation, true);
  assert.equal(r2.updatedMetric.remediationAlertShown, true);
  assert.ok(r2.updatedMetric.remediationAlertShownAt);
  assert.equal(getSkillStatus(r2.updatedMetric), 'needs_review');

  // 3rd consecutive wrong on skill A -> stays weak, does NOT re-trigger automatic popup
  const r2b = recordSkillAnswer(progress, 'java', 'loops_control', false);
  progress = r2b.updatedProgress;
  assert.equal(r2b.triggeredRemediation, false);
  assert.equal(r2b.updatedMetric.consecutiveWrong, 3);
  assert.equal(r2b.updatedMetric.needsRemediation, true);
  assert.equal(r2b.updatedMetric.remediationAlertShown, true);

  // 1 correct answer on skill A does not clear needsRemediation yet
  const r3 = recordSkillAnswer(progress, 'java', 'loops_control', true);
  progress = r3.updatedProgress;
  assert.equal(r3.clearedRemediation, false);
  assert.equal(r3.updatedMetric.needsRemediation, true);

  // 2nd consecutive correct answer clears needsRemediation, preserves remediationAlertShown
  const r4 = recordSkillAnswer(progress, 'java', 'loops_control', true);
  progress = r4.updatedProgress;
  assert.equal(r4.clearedRemediation, true);
  assert.equal(r4.updatedMetric.needsRemediation, false);
  assert.equal(r4.updatedMetric.remediationAlertShown, true);
  assert.notEqual(getSkillStatus(r4.updatedMetric), 'needs_review');

  // Missing 2 more times after clearing sets needsRemediation again, still NEVER auto-pops
  progress = recordSkillAnswer(progress, 'java', 'loops_control', false).updatedProgress;
  const r6 = recordSkillAnswer(progress, 'java', 'loops_control', false);
  progress = r6.updatedProgress;
  assert.equal(r6.updatedMetric.needsRemediation, true);
  assert.equal(r6.triggeredRemediation, false);
  assert.equal(r6.updatedMetric.remediationAlertShown, true);
});

test('markSkillRemediationReviewed clears needsRemediation flag while preserving remediationAlertShown', () => {
  let progress = createEmptyProgress();
  progress = recordSkillAnswer(progress, 'java', 'arrays_2d', false).updatedProgress;
  const firstTrigger = recordSkillAnswer(progress, 'java', 'arrays_2d', false);
  progress = firstTrigger.updatedProgress;
  assert.equal(firstTrigger.triggeredRemediation, true);
  assert.equal(progress.skillMetrics['arrays_2d'].needsRemediation, true);
  assert.equal(progress.skillMetrics['arrays_2d'].remediationAlertShown, true);

  progress = markSkillRemediationReviewed(progress, 'java', 'arrays_2d');
  assert.equal(progress.skillMetrics['arrays_2d'].needsRemediation, false);
  assert.equal(progress.skillMetrics['arrays_2d'].consecutiveWrong, 0);
  assert.equal(progress.skillMetrics['arrays_2d'].remediationAlertShown, true);

  // Missing 2 more times after clicking Later/reviewed does NOT auto-trigger again
  progress = recordSkillAnswer(progress, 'java', 'arrays_2d', false).updatedProgress;
  const secondStreak = recordSkillAnswer(progress, 'java', 'arrays_2d', false);
  progress = secondStreak.updatedProgress;
  assert.equal(secondStreak.updatedMetric.needsRemediation, true);
  assert.equal(secondStreak.triggeredRemediation, false);
});

test('storage round-trip preserves remediationAlertShown and defaults legacy records to false', () => {
  const mem = new MemoryStorage();
  let p = createEmptyProgress();
  p = recordSkillAnswer(p, 'java', 'legacy_alerted', false).updatedProgress;
  p = recordSkillAnswer(p, 'java', 'legacy_alerted', false).updatedProgress;
  saveProgress(p, mem);

  const loaded = loadProgress(mem);
  assert.equal(loaded.skillMetrics['legacy_alerted'].remediationAlertShown, true);
  assert.ok(loaded.skillMetrics['legacy_alerted'].remediationAlertShownAt);

  const legacyImport = parseImportedProgress(
    JSON.stringify({
      version: 1,
      completedLessonIds: [],
      skillMetrics: {
        old_skill: {
          skillId: 'old_skill',
          subjectId: 'java',
          attempts: 2,
          correct: 0,
          consecutiveWrong: 2,
          consecutiveCorrect: 0,
          totalWrong: 2,
          masteryScore: 0,
          needsRemediation: true,
          lastReviewed: '2026-12-01T00:00:00.000Z',
        },
      },
    })
  );
  assert.equal(legacyImport.ok, true);
  if (legacyImport.ok) {
    assert.equal(legacyImport.progress.skillMetrics['old_skill'].remediationAlertShown, false);
    assert.equal(legacyImport.progress.skillMetrics['old_skill'].remediationAlertShownAt, undefined);
  }
});

test('selectQuizQuestions filters strictly by weak skills and remediation skill', () => {
  const sampleSubject: Subject = {
    id: 's1',
    title: 'Sample',
    description: 'Sample',
    status: 'active',
    skills: [],
    modules: [],
    questionBank: [
      { id: 'q1', skillId: 'k1', type: 'tf', prompt: 'P1', correctAnswer: 'true', explanation: 'E1' },
      { id: 'q2', skillId: 'k1', type: 'tf', prompt: 'P2', correctAnswer: 'false', explanation: 'E2' },
      { id: 'q3', skillId: 'k2', type: 'tf', prompt: 'P3', correctAnswer: 'true', explanation: 'E3' },
    ],
  };

  let progress = createEmptyProgress();
  progress = recordSkillAnswer(progress, 's1', 'k1', false).updatedProgress;
  progress = recordSkillAnswer(progress, 's1', 'k1', false).updatedProgress;

  const weakRes = selectQuizQuestions([sampleSubject], progress, { mode: 'weak' });
  assert.equal(weakRes.questions.length, 2);
  assert.ok(weakRes.questions.every((q) => q.skillId === 'k1'));

  const remRes = selectQuizQuestions([sampleSubject], progress, {
    mode: 'remediation',
    skillId: 'k2',
    limit: 3,
  });
  assert.equal(remRes.questions.length, 1);
  assert.equal(remRes.questions[0].id, 'q3');
});

test('section helpers list unique sections, count per section, and filter exactly', () => {
  const mk = (id: string, section?: string, difficulty?: Question['difficulty']): Question => ({
    id,
    skillId: 'k',
    type: 'tf',
    prompt: id,
    correctAnswer: 'true',
    explanation: 'E',
    section,
    difficulty,
  });
  const qs = [
    mk('a1', 'Sheet #6 Old', 'easy'),
    mk('a2', 'Sheet #6 Old', 'hard'),
    mk('b1', 'Sheet #4', 'easy'),
    mk('c1', 'Sheet #6 / #8', 'easy'),
    mk('n1'), // no section: only reachable through "All"
  ];

  assert.deepEqual(listQuestionSections(qs), ['Sheet #6 Old', 'Sheet #4', 'Sheet #6 / #8']);
  assert.deepEqual(getSectionOptions(qs), [
    { id: 'Sheet #6 Old', count: 2 },
    { id: 'Sheet #4', count: 1 },
    { id: 'Sheet #6 / #8', count: 1 },
  ]);

  // Counts follow a narrowed pool but the option list stays stable (a section can reach 0).
  const hardOnly = qs.filter((q) => q.difficulty === 'hard');
  assert.deepEqual(getSectionOptions(qs, hardOnly), [
    { id: 'Sheet #6 Old', count: 1 },
    { id: 'Sheet #4', count: 0 },
    { id: 'Sheet #6 / #8', count: 0 },
  ]);

  // A canonical order overrides the (possibly shuffled) appearance order.
  assert.deepEqual(
    getSectionOptions([...qs].reverse(), qs, ['Sheet #6 Old', 'Sheet #4', 'Sheet #6 / #8']).map((o) => o.id),
    ['Sheet #6 Old', 'Sheet #4', 'Sheet #6 / #8']
  );

  assert.equal(filterQuestionsBySection(qs).length, 5);
  assert.equal(filterQuestionsBySection(qs, ALL_SECTIONS).length, 5);
  assert.deepEqual(
    filterQuestionsBySection(qs, 'Sheet #4').map((q) => q.id),
    ['b1']
  );
  assert.equal(filterQuestionsBySection(qs, 'Sheet #99').length, 0);
});

test('selectQuizQuestions applies sectionFilter on top of mode and difficulty filters', () => {
  const subject: Subject = {
    id: 's2',
    title: 'Sectioned',
    description: 'Sectioned',
    status: 'active',
    skills: [],
    modules: [],
    questionBank: [
      { id: 'x1', skillId: 'k1', type: 'tf', prompt: 'P', correctAnswer: 'true', explanation: 'E', section: 'Sheet #4', difficulty: 'easy' },
      { id: 'x2', skillId: 'k1', type: 'tf', prompt: 'P', correctAnswer: 'true', explanation: 'E', section: 'Sheet #4', difficulty: 'hard' },
      { id: 'x3', skillId: 'k2', type: 'tf', prompt: 'P', correctAnswer: 'true', explanation: 'E', section: 'Sheet #6 / #8', difficulty: 'easy' },
      { id: 'x4', skillId: 'k2', type: 'tf', prompt: 'P', correctAnswer: 'true', explanation: 'E' },
    ],
  };
  const progress = createEmptyProgress();
  const ids = (cfg: Parameters<typeof selectQuizQuestions>[2]) =>
    selectQuizQuestions([subject], progress, cfg)
      .questions.map((q) => q.id)
      .sort();

  assert.deepEqual(ids({ mode: 'subject', subjectId: 's2' }), ['x1', 'x2', 'x3', 'x4']);
  assert.deepEqual(ids({ mode: 'subject', subjectId: 's2', sectionFilter: ALL_SECTIONS }), ['x1', 'x2', 'x3', 'x4']);
  assert.deepEqual(ids({ mode: 'subject', subjectId: 's2', sectionFilter: 'Sheet #4' }), ['x1', 'x2']);
  assert.deepEqual(ids({ mode: 'subject', subjectId: 's2', sectionFilter: 'Sheet #6 / #8' }), ['x3']);
  assert.deepEqual(
    ids({ mode: 'subject', subjectId: 's2', sectionFilter: 'Sheet #4', difficultyFilter: 'hard' }),
    ['x2']
  );
  assert.deepEqual(ids({ mode: 'skill', subjectId: 's2', skillId: 'k2', sectionFilter: 'Sheet #4' }), []);
  assert.deepEqual(ids({ mode: 'subject', subjectId: 's2', sectionFilter: 'Sheet #99' }), []);
});

test('storage round-trip, export/import validation, and streak calculation', () => {
  const mem = new MemoryStorage();
  let p = createEmptyProgress();
  p.completedLessonIds = ['computer-programming-1::java-starter-demo'];
  p.studyDates = ['2026-12-17', '2026-12-18', '2026-12-19'];
  saveProgress(p, mem);

  assert.ok(mem.getItem(PROGRESS_STORAGE_KEY));
  const loaded = loadProgress(mem);
  assert.deepEqual(loaded.completedLessonIds, ['computer-programming-1::java-starter-demo']);

  const exported = exportProgressJSON(loaded);
  const imported = parseImportedProgress(exported);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.deepEqual(imported.progress.completedLessonIds, ['computer-programming-1::java-starter-demo']);
  }

  const badImport = parseImportedProgress('not json');
  assert.equal(badImport.ok, false);

  const streak = calculateStreak(loaded.studyDates, new Date(2026, 11, 19));
  assert.equal(streak, 3);
});

test('difficulty helpers detect metadata, filter levels, and order easy -> medium -> hard -> unspecified', () => {
  const plain: Question[] = [
    { id: 'u1', skillId: 'k1', type: 'tf', prompt: 'U1', correctAnswer: 'true', explanation: 'E' },
  ];
  assert.equal(hasDifficultyMetadata(plain), false);

  const mixed: Question[] = [
    { id: 'h1', skillId: 'k1', type: 'tf', prompt: 'H1', correctAnswer: 'true', explanation: 'E', difficulty: 'hard' },
    { id: 'u1', skillId: 'k1', type: 'tf', prompt: 'U1', correctAnswer: 'true', explanation: 'E' },
    { id: 'm1', skillId: 'k1', type: 'tf', prompt: 'M1', correctAnswer: 'true', explanation: 'E', difficulty: 'medium' },
    { id: 'e1', skillId: 'k1', type: 'tf', prompt: 'E1', correctAnswer: 'true', explanation: 'E', difficulty: 'easy' },
    { id: 'e2', skillId: 'k1', type: 'tf', prompt: 'E2', correctAnswer: 'true', explanation: 'E', difficulty: 'easy' },
    { id: 'h2', skillId: 'k1', type: 'tf', prompt: 'H2', correctAnswer: 'true', explanation: 'E', difficulty: 'hard' },
  ];
  assert.equal(hasDifficultyMetadata(mixed), true);
  assert.equal(filterQuestionsByDifficulty(mixed, 'all').length, 6);
  assert.equal(filterQuestionsByDifficulty(mixed, 'easy').length, 2);
  assert.equal(filterQuestionsByDifficulty(mixed, 'medium').length, 1);
  assert.equal(filterQuestionsByDifficulty(mixed, 'hard').length, 2);

  const ordered = orderQuizQuestions(mixed, 'leveled', createDeterministicRng(7));
  assert.deepEqual(
    ordered.map((q) => q.difficulty ?? 'none'),
    ['easy', 'easy', 'medium', 'hard', 'hard', 'none']
  );
  // Original array order untouched
  assert.equal(mixed[0].id, 'h1');
});

