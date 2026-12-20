import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MASCOT_COMMENTS,
  MASCOT_IMAGES,
  applyMascotAnswer,
  createInitialMascotState,
  pickComment,
} from './MascotContext';

test('MASCOT_IMAGES preserves all 6 exact /mascot/ paths', () => {
  assert.deepEqual(MASCOT_IMAGES, {
    sleep: '/mascot/lido-sleep.png',
    notice: '/mascot/lido-notice.png',
    wow: '/mascot/lido-wow.png',
    alert: '/mascot/lido-alert.png',
    clap: '/mascot/lido-clap.png',
    peak: '/mascot/lido-peak.png',
  });
});

test('pickComment returns exact primary comment first, then never repeats immediately preceding comment', () => {
  let shown: Partial<Record<'wow', boolean>> = {};
  let last: Partial<Record<'wow', string>> = {};

  const first = pickComment('wow', 'ar', shown, last, () => 0.99);
  assert.equal(first.comment, MASCOT_COMMENTS.wow.ar[0]);
  shown = first.shownCategories;
  last = first.lastCommentByCategory;

  let prev: string = first.comment;
  for (let i = 0; i < 25; i += 1) {
    const next = pickComment('wow', 'ar', shown, last, () => (i * 0.37) % 1);
    assert.notEqual(next.comment, prev, `Repeated comment on iteration ${i}`);
    prev = next.comment;
    shown = next.shownCategories;
    last = next.lastCommentByCategory;
  }
});

test('correct streak progresses sleep -> notice (4500) -> clapStreak (4500) -> wow (5000) with changing comments', () => {
  let state = createInitialMascotState();
  assert.equal(state.mode, 'sleep');
  assert.equal(state.streak, 0);

  // Streak 1 -> notice
  let res = applyMascotAnswer(state, true, 'skill-a', 'ar');
  assert.equal(res.nextState.mode, 'notice');
  assert.equal(res.nextState.streak, 1);
  assert.equal(res.autoSleepMs, 4500);
  assert.equal(res.nextState.message, MASCOT_COMMENTS.notice.ar[0]);
  const tick1 = res.nextState.reactionTick;
  state = res.nextState;

  // Streak 2 -> clapStreak
  res = applyMascotAnswer(state, true, 'skill-b', 'ar');
  assert.equal(res.nextState.mode, 'clap');
  assert.equal(res.nextState.streak, 2);
  assert.equal(res.autoSleepMs, 4500);
  assert.equal(res.nextState.message, MASCOT_COMMENTS.clapStreak.ar[0]);
  state = res.nextState;

  // Streak 3 -> wow (exact first comment)
  res = applyMascotAnswer(state, true, 'skill-c', 'ar');
  assert.equal(res.nextState.mode, 'wow');
  assert.equal(res.nextState.streak, 3);
  assert.equal(res.autoSleepMs, 5000);
  assert.equal(res.nextState.message, MASCOT_COMMENTS.wow.ar[0]);
  const wowMsg3 = res.nextState.message;
  const tick3 = res.nextState.reactionTick;
  assert.ok(tick3 > tick1);
  state = res.nextState;

  // Streak 4 -> wow (new non-repeating comment + incremented reactionTick)
  res = applyMascotAnswer(state, true, 'skill-d', 'ar', () => 0);
  assert.equal(res.nextState.mode, 'wow');
  assert.equal(res.nextState.streak, 4);
  assert.equal(res.autoSleepMs, 5000);
  assert.notEqual(res.nextState.message, wowMsg3);
  assert.equal(res.nextState.reactionTick, tick3 + 1);
  const wowMsg4 = res.nextState.message;
  state = res.nextState;

  // Streak 5 -> wow (different from streak 4)
  res = applyMascotAnswer(state, true, 'skill-e', 'ar', () => 0);
  assert.equal(res.nextState.mode, 'wow');
  assert.equal(res.nextState.streak, 5);
  assert.notEqual(res.nextState.message, wowMsg4);
  assert.equal(res.nextState.reactionTick, tick3 + 2);
  assert.ok((MASCOT_COMMENTS.wow.ar as readonly string[]).includes('لا كده الامتحان هيخاف منك!'));
  assert.ok(!(MASCOT_COMMENTS.wow.ar as readonly string[]).includes('أنت مذاكر ولا إيه؟!'));
});

test('wrong answer resets streak, returns floating mascot immediately to sleep (even on 2nd miss since RemediationModal alerts), and correct recovers with clapMastery', () => {
  let state = createInitialMascotState();

  // Build streak 3 first (wow)
  state = applyMascotAnswer(state, true, 'skill-x', 'en').nextState;
  state = applyMascotAnswer(state, true, 'skill-x', 'en').nextState;
  assert.equal(state.message, 'Oh, you actually studied!');
  state = applyMascotAnswer(state, true, 'skill-x', 'en').nextState;
  assert.equal(state.mode, 'wow');
  assert.equal(state.streak, 3);
  const wowTick = state.reactionTick;

  // 1st wrong on skill-y -> immediately sleep, streak 0, reactionTick incremented
  let res = applyMascotAnswer(state, false, 'skill-y', 'en');
  assert.equal(res.nextState.mode, 'sleep');
  assert.equal(res.nextState.streak, 0);
  assert.equal(res.nextState.message, null);
  assert.equal(res.nextState.activeSkillId, null);
  assert.equal(res.nextState.wrongCountBySkill['skill-y'], 1);
  assert.equal(res.nextState.reactionTick, wowTick + 1);
  assert.equal(res.autoSleepMs, null);
  state = res.nextState;

  // 2nd wrong on skill-y -> floating mascot stays quietly in sleep while wrongCount tracks 2
  res = applyMascotAnswer(state, false, 'skill-y', 'en');
  assert.equal(res.nextState.mode, 'sleep');
  assert.equal(res.nextState.streak, 0);
  assert.equal(res.nextState.activeSkillId, null);
  assert.equal(res.nextState.message, null);
  assert.equal(res.nextState.wrongCountBySkill['skill-y'], 2);
  assert.equal(res.nextState.reactionTick, wowTick + 2);
  assert.equal(res.autoSleepMs, null);
  state = res.nextState;

  // Correct on skill-y -> mastery recovery takes priority over streak===1 notice
  res = applyMascotAnswer(state, true, 'skill-y', 'en');
  assert.equal(res.nextState.mode, 'clap');
  assert.equal(res.nextState.streak, 1);
  assert.equal(res.nextState.wrongCountBySkill['skill-y'], 0);
  assert.equal(res.nextState.activeSkillId, null);
  assert.equal(res.nextState.message, MASCOT_COMMENTS.clapMastery.en[0]);
  assert.equal(res.autoSleepMs, 5000);
  state = res.nextState;

  // Next correct on a clean skill -> streak === 2 -> clapStreak (subsequent trigger picks randomly from pool)
  res = applyMascotAnswer(state, true, 'skill-z', 'ar');
  assert.equal(res.nextState.mode, 'clap');
  assert.equal(res.nextState.streak, 2);
  assert.ok((MASCOT_COMMENTS.clapStreak.ar as readonly string[]).includes(res.nextState.message ?? ''));
  assert.equal(res.autoSleepMs, 4500);

  // Fresh AR session verifies exact first clapStreak AR primary comment
  let arState = createInitialMascotState();
  arState = applyMascotAnswer(arState, true, 's1', 'ar').nextState;
  arState = applyMascotAnswer(arState, true, 's2', 'ar').nextState;
  assert.equal(arState.mode, 'clap');
  assert.equal(arState.message, 'دا انت مذاكر بقا !');
});

test('wrong answer with no skillId resets streak and goes to sleep safely', () => {
  let state = applyMascotAnswer(createInitialMascotState(), true, undefined, 'en').nextState;
  state = applyMascotAnswer(state, true, undefined, 'en').nextState;
  assert.equal(state.streak, 2);

  const res = applyMascotAnswer(state, false, undefined, 'en');
  assert.equal(res.nextState.mode, 'sleep');
  assert.equal(res.nextState.streak, 0);
  assert.equal(res.nextState.activeSkillId, null);
  assert.equal(res.autoSleepMs, null);
});
