import test from 'node:test';
import assert from 'node:assert/strict';
import type { Subject } from '../types/curriculum';
import type { QuizAnswerRecord } from '../types/progress';
import {
  computeDuelOutcome,
  decodeDuelPayload,
  DUEL_SAMPLE_SIZE,
  encodeDuelPayload,
  formatDuelClock,
  prepareDuelPayloadFromAttempt,
  resolveDuelQuestions,
  validateDuelPayload,
} from './duelCodec';

test('duelCodec round-trips Arabic UTF-8 names with URL-safe Base64URL output', () => {
  const payload = {
    v: 1 as const,
    s: 'computer-programming-1',
    n: 'أحمد محمود 🔥',
    sc: 4,
    t: 95,
    q: ['jq1', 'jq2', 'jq3', 'jq4', 'jq5'],
    r: '11011',
  };

  const encoded = encodeDuelPayload(payload);
  assert.ok(/^[A-Za-z0-9_-]+$/.test(encoded), 'Encoded string must be strictly URL-safe Base64URL');

  const decoded = decodeDuelPayload(encoded);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.deepEqual(decoded.payload, payload);
  }
});

test('duelCodec rejects malformed, wrong-version, out-of-range, and strips unexpected fields', () => {
  assert.equal(decodeDuelPayload('').ok, false);
  assert.equal(decodeDuelPayload('not!valid@base64').ok, false);
  assert.equal(decodeDuelPayload('eyJ2IjoyfQ').ok, false); // version 2

  // Score greater than question count
  const badScore = validateDuelPayload({
    v: 1,
    s: 'sub',
    n: 'Ali',
    sc: 3,
    t: 10,
    q: ['q1', 'q2'],
  });
  assert.equal(badScore.ok, false);

  // Negative time
  const badTime = validateDuelPayload({
    v: 1,
    s: 'sub',
    n: 'Ali',
    sc: 1,
    t: -5,
    q: ['q1'],
  });
  assert.equal(badTime.ok, false);

  // Bad bitmask length / characters
  const badMask = validateDuelPayload({
    v: 1,
    s: 'sub',
    n: 'Ali',
    sc: 1,
    t: 5,
    q: ['q1', 'q2'],
    r: '12',
  });
  assert.equal(badMask.ok, false);

  // Duplicate question IDs rejected
  const dupQ = validateDuelPayload({
    v: 1,
    s: 'sub',
    n: 'Ali',
    sc: 1,
    t: 5,
    q: ['q1', 'q1'],
  });
  assert.equal(dupQ.ok, false);

  // Unexpected fields stripped cleanly
  const extra = validateDuelPayload({
    v: 1,
    s: 'sub',
    n: '  Sara  ',
    sc: 1,
    t: 22,
    q: ['q1'],
    r: '1',
    evil: '<script>',
  });
  assert.equal(extra.ok, true);
  if (extra.ok) {
    assert.equal('evil' in extra.payload, false);
    assert.equal(extra.payload.n, 'Sara');
  }
});

test('prepareDuelPayloadFromAttempt caps >25 question quizzes to 20 and recomputes score and bits', () => {
  const answers: QuizAnswerRecord[] = Array.from({ length: 30 }, (_, i) => ({
    questionId: `q${i + 1}`,
    skillId: 'sk1',
    userAnswer: 'a',
    isCorrect: i % 2 === 0, // 10 correct in first 20, 15 total
  }));

  const { payload, trimmedFrom } = prepareDuelPayloadFromAttempt({
    subjectId: 'english-sim',
    name: 'ليدو البطل',
    answers,
    elapsedSeconds: 184.6,
  });

  assert.equal(trimmedFrom, 30);
  assert.equal(payload.q.length, DUEL_SAMPLE_SIZE);
  assert.equal(payload.sc, 10);
  assert.equal(payload.r?.length, 20);
  assert.equal(payload.r?.split('').filter((c) => c === '1').length, 10);
  assert.equal(payload.t, 185);
});

test('resolveDuelQuestions detects missing subjects and missing question IDs safely', () => {
  const subject: Subject = {
    id: 's1',
    title: 'Sub',
    code: 'S1',
    description: 'd',
    status: 'active',
    accentColor: '#06B6D4',
    skills: [],
    modules: [],
    questionBank: [
      { id: 'q1', skillId: 'sk', type: 'tf', prompt: 'p1', correctAnswer: 'true', explanation: 'e' },
      { id: 'q2', skillId: 'sk', type: 'tf', prompt: 'p2', correctAnswer: 'false', explanation: 'e' },
    ],
  };

  const ok = resolveDuelQuestions(
    { v: 1, s: 's1', n: 'A', sc: 2, t: 30, q: ['q2', 'q1'] },
    [subject]
  );
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.deepEqual(ok.questions.map((q) => q.id), ['q2', 'q1']);
  }

  const missingSub = resolveDuelQuestions(
    { v: 1, s: 'unknown', n: 'A', sc: 1, t: 30, q: ['q1'] },
    [subject]
  );
  assert.equal(missingSub.ok, false);

  const missingQ = resolveDuelQuestions(
    { v: 1, s: 's1', n: 'A', sc: 1, t: 30, q: ['q1', 'deleted-q'] },
    [subject]
  );
  assert.equal(missingQ.ok, false);
  if (!missingQ.ok) {
    assert.equal(missingQ.reason, 'questions_missing');
    assert.equal(missingQ.missingCount, 1);
  }
});

test('computeDuelOutcome applies score first, then faster elapsed time, then draw', () => {
  assert.equal(
    computeDuelOutcome({ playerScore: 9, playerTimeSeconds: 120, challengerScore: 8, challengerTimeSeconds: 60 }),
    'win'
  );
  assert.equal(
    computeDuelOutcome({ playerScore: 7, playerTimeSeconds: 30, challengerScore: 8, challengerTimeSeconds: 120 }),
    'loss'
  );
  // Tie on score -> faster wins
  assert.equal(
    computeDuelOutcome({ playerScore: 8, playerTimeSeconds: 45, challengerScore: 8, challengerTimeSeconds: 60 }),
    'win'
  );
  assert.equal(
    computeDuelOutcome({ playerScore: 8, playerTimeSeconds: 75, challengerScore: 8, challengerTimeSeconds: 60 }),
    'loss'
  );
  // Exact tie on both score and time -> draw
  assert.equal(
    computeDuelOutcome({ playerScore: 8, playerTimeSeconds: 60, challengerScore: 8, challengerTimeSeconds: 60 }),
    'draw'
  );
  assert.equal(formatDuelClock(125), '02:05');
});
