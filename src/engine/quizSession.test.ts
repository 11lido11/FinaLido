import test from 'node:test';
import assert from 'node:assert/strict';
import type { Question } from '../types/curriculum';
import type { StorageLike } from './storage';
import {
  MAX_SAVED_QUIZ_SESSIONS,
  QUIZ_SESSIONS_STORAGE_KEY,
  QUIZ_SESSION_VERSION,
  buildAssessmentSessionKey,
  buildLectureSessionKey,
  buildRetrySessionKey,
  clearAllQuizSessions,
  clearQuizSession,
  getQuizSessionSummary,
  loadQuizSession,
  resolveResumeIndex,
  restoreDeckFromSession,
  saveQuizSession,
} from './quizSession';

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
  };
}

const sampleQuestions: Question[] = [
  {
    id: 'q1',
    skillId: 's1',
    type: 'mcq',
    prompt: 'Question 1?',
    options: [
      { id: 'a', text: 'Opt A' },
      { id: 'b', text: 'Opt B' },
      { id: 'c', text: 'Opt C' },
    ],
    correctAnswer: 'b',
    explanation: 'Because B',
  },
  {
    id: 'q2',
    skillId: 's1',
    type: 'tf',
    prompt: 'Question 2?',
    correctAnswer: 'true',
    explanation: 'It is true',
  },
  {
    id: 'q3',
    skillId: 's2',
    type: 'short',
    prompt: 'Question 3?',
    correctAnswer: '42',
    explanation: 'Answer is 42',
  },
  {
    id: 'q4',
    skillId: 's2',
    type: 'mcq',
    prompt: 'Question 4?',
    options: [
      { id: 'x', text: 'X' },
      { id: 'y', text: 'Y' },
    ],
    correctAnswer: 'x',
    explanation: 'X is right',
  },
];

test('saveQuizSession and loadQuizSession keep separate keys per subject/mode/lesson', () => {
  const storage = createMemoryStorage();
  const keyA = buildAssessmentSessionKey({ mode: 'subject', subjectId: 'math-1' });
  const keyB = buildLectureSessionKey('english-sim', 'eng-l1');
  const keyC = buildRetrySessionKey('mistakes', ['q1', 'q3']);

  assert.notEqual(keyA, keyB);
  assert.notEqual(keyB, keyC);

  saveQuizSession(
    {
      key: keyA,
      subjectId: 'math-1',
      mode: 'subject',
      label: 'Math 1',
      questionIds: ['q1', 'q2'],
      optionOrderByQuestionId: { q1: ['c', 'a', 'b'] },
      currentIndex: 1,
      answers: {
        q1: { questionId: 'q1', skillId: 's1', userAnswer: 'b', isCorrect: true },
      },
      sessionStreak: 1,
      triggeredRemediationByQuestionId: {},
    },
    storage
  );

  saveQuizSession(
    {
      key: keyB,
      subjectId: 'english-sim',
      mode: 'lesson',
      label: 'Lecture 1',
      questionIds: ['q3', 'q4'],
      optionOrderByQuestionId: { q4: ['y', 'x'] },
      currentIndex: 0,
      answers: {
        q3: { questionId: 'q3', skillId: 's2', userAnswer: '41', isCorrect: false },
      },
      sessionStreak: 0,
      triggeredRemediationByQuestionId: {
        q3: { subjectId: 'english-sim', skillId: 's2', consecutiveWrong: 2, questionId: 'q3' },
      },
    },
    storage
  );

  const loadedA = loadQuizSession(keyA, storage);
  const loadedB = loadQuizSession(keyB, storage);
  assert.ok(loadedA);
  assert.ok(loadedB);
  assert.equal(loadedA.version, QUIZ_SESSION_VERSION);
  assert.deepEqual(loadedA.questionIds, ['q1', 'q2']);
  assert.deepEqual(loadedB.questionIds, ['q3', 'q4']);
  assert.equal(loadedB.triggeredRemediationByQuestionId.q3?.consecutiveWrong, 2);
});

test('restoreDeckFromSession preserves exact question order and MCQ option order', () => {
  const storage = createMemoryStorage();
  const key = 'assessment:subject:demo:all:all:all:random';

  saveQuizSession(
    {
      key,
      subjectId: 'demo',
      mode: 'subject',
      label: 'Demo',
      questionIds: ['q3', 'q1', 'q2'],
      optionOrderByQuestionId: { q1: ['c', 'b'] }, // simulates a newly added option 'a'
      currentIndex: 1,
      answers: {
        q3: { questionId: 'q3', skillId: 's2', userAnswer: '42', isCorrect: true },
      },
      sessionStreak: 1,
      triggeredRemediationByQuestionId: {},
    },
    storage
  );

  const saved = loadQuizSession(key, storage);
  const restored = restoreDeckFromSession(saved, sampleQuestions);
  assert.ok(restored);
  assert.deepEqual(
    restored.deck.map((q) => q.id),
    ['q3', 'q1', 'q2']
  );
  // Saved options stay in saved order, newly added option 'a' appended safely
  assert.deepEqual(
    restored.deck[1].shuffledOptions?.map((o) => o.id),
    ['c', 'b', 'a']
  );
  assert.equal(restored.resumeIndex, 1);
  assert.equal(restored.answersList.length, 1);
});

test('resolveResumeIndex handles unanswered, answered, and all-answered sessions', () => {
  const ids = ['q1', 'q2', 'q3'];

  // Saved index is unanswered -> stay on it
  assert.equal(
    resolveResumeIndex(1, ids, {
      q1: { questionId: 'q1', skillId: 's1', userAnswer: 'b', isCorrect: true },
    }),
    1
  );

  // Saved index is already answered -> jump to first unanswered
  assert.equal(
    resolveResumeIndex(0, ids, {
      q1: { questionId: 'q1', skillId: 's1', userAnswer: 'b', isCorrect: true },
    }),
    1
  );

  // All answered -> stay on last question with Finish enabled
  assert.equal(
    resolveResumeIndex(0, ids, {
      q1: { questionId: 'q1', skillId: 's1', userAnswer: 'b', isCorrect: true },
      q2: { questionId: 'q2', skillId: 's1', userAnswer: 'true', isCorrect: true },
      q3: { questionId: 'q3', skillId: 's2', userAnswer: '42', isCorrect: true },
    }),
    2
  );
});

test('stale/removed question IDs are dropped cleanly and fully stale sessions clear', () => {
  const storage = createMemoryStorage();
  const key = 'lecture:demo:l1';

  saveQuizSession(
    {
      key,
      subjectId: 'demo',
      mode: 'lesson',
      label: 'L1',
      questionIds: ['deleted-1', 'q2', 'q3'],
      optionOrderByQuestionId: {},
      currentIndex: 0,
      answers: {
        'deleted-1': { questionId: 'deleted-1', skillId: 's0', userAnswer: 'a', isCorrect: false },
        q2: { questionId: 'q2', skillId: 's1', userAnswer: 'true', isCorrect: true },
      },
      sessionStreak: 1,
      triggeredRemediationByQuestionId: {},
    },
    storage
  );

  const partial = restoreDeckFromSession(loadQuizSession(key, storage), sampleQuestions);
  assert.ok(partial);
  assert.equal(partial.droppedCount, 1);
  assert.deepEqual(partial.validQuestionIds, ['q2', 'q3']);
  assert.equal(partial.answers['deleted-1'], undefined);
  assert.equal(partial.answersList.length, 1);
  assert.equal(partial.resumeIndex, 1); // q2 already answered -> jump to q3

  // Now simulate all questions deleted
  const completelyStaleKey = 'lecture:demo:gone';
  saveQuizSession(
    {
      key: completelyStaleKey,
      subjectId: 'demo',
      mode: 'lesson',
      label: 'Gone',
      questionIds: ['missing-a', 'missing-b'],
      optionOrderByQuestionId: {},
      currentIndex: 0,
      answers: {
        'missing-a': { questionId: 'missing-a', skillId: 's1', userAnswer: 'x', isCorrect: true },
      },
      sessionStreak: 1,
      triggeredRemediationByQuestionId: {},
    },
    storage
  );

  assert.equal(getQuizSessionSummary(completelyStaleKey, sampleQuestions, storage), null);
  assert.equal(loadQuizSession(completelyStaleKey, storage), null);
});

test('wrong schema version and corrupted JSON fail gracefully and clear bad data', () => {
  const storage = createMemoryStorage();
  storage.setItem(QUIZ_SESSIONS_STORAGE_KEY, '{not valid json');
  assert.equal(loadQuizSession('any-key', storage), null);
  assert.equal(storage.getItem(QUIZ_SESSIONS_STORAGE_KEY), null);

  storage.setItem(
    QUIZ_SESSIONS_STORAGE_KEY,
    JSON.stringify({
      'old-ver': {
        version: 999,
        key: 'old-ver',
        subjectId: 'demo',
        mode: 'subject',
        label: 'Old',
        questionIds: ['q1'],
        optionOrderByQuestionId: {},
        currentIndex: 0,
        answers: {},
        sessionStreak: 0,
        triggeredRemediationByQuestionId: {},
        updatedAt: new Date().toISOString(),
      },
    })
  );
  assert.equal(loadQuizSession('old-ver', storage), null);
  assert.equal(storage.getItem(QUIZ_SESSIONS_STORAGE_KEY), null);
});

test('clearQuizSession, clearAllQuizSessions, and session cap work cleanly', () => {
  const storage = createMemoryStorage();

  for (let i = 0; i < MAX_SAVED_QUIZ_SESSIONS + 5; i += 1) {
    saveQuizSession(
      {
        key: `k-${i}`,
        subjectId: 'demo',
        mode: 'subject',
        label: `S${i}`,
        questionIds: ['q1', 'q2'],
        optionOrderByQuestionId: {},
        currentIndex: 0,
        answers: { q1: { questionId: 'q1', skillId: 's1', userAnswer: 'b', isCorrect: true } },
        sessionStreak: 1,
        triggeredRemediationByQuestionId: {},
        updatedAt: new Date(1700000000000 + i * 1000).toISOString(),
      },
      storage
    );
  }

  const raw = JSON.parse(storage.getItem(QUIZ_SESSIONS_STORAGE_KEY) || '{}');
  assert.equal(Object.keys(raw).length, MAX_SAVED_QUIZ_SESSIONS);
  assert.equal(raw['k-0'], undefined);
  assert.ok(raw[`k-${MAX_SAVED_QUIZ_SESSIONS + 4}`]);

  clearQuizSession(`k-${MAX_SAVED_QUIZ_SESSIONS + 4}`, storage);
  assert.equal(loadQuizSession(`k-${MAX_SAVED_QUIZ_SESSIONS + 4}`, storage), null);

  clearAllQuizSessions(storage);
  assert.equal(storage.getItem(QUIZ_SESSIONS_STORAGE_KEY), null);
});
