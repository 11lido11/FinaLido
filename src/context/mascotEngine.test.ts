import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MASCOT_COMMENTS,
  MASCOT_IMAGES,
  applyMascotAnswer,
  applyMascotThinking,
  createInitialMascotState,
  pickComment,
  type MascotCommentPool,
} from './MascotContext';

test('MASCOT_IMAGES preserves all 7 exact /mascot/ paths including thinking', () => {
  assert.deepEqual(MASCOT_IMAGES, {
    sleep: '/mascot/lido-sleep.png',
    thinking: '/mascot/lido-thinking.png',
    notice: '/mascot/lido-notice.png',
    wow: '/mascot/lido-wow.png',
    alert: '/mascot/lido-alert.png',
    clap: '/mascot/lido-clap.png',
    peak: '/mascot/lido-peak.png',
  });
});

test('MASCOT_COMMENTS exposes expected AR/EN dialogue pool counts', () => {
  assert.equal(MASCOT_COMMENTS.thinking.ar.length, 10);
  assert.equal(MASCOT_COMMENTS.thinking.en.length, 8);
  assert.equal(MASCOT_COMMENTS.wrongSleep.ar.length, 15);
  assert.equal(MASCOT_COMMENTS.wrongSleep.en.length, 12);
  assert.equal(MASCOT_COMMENTS.notice.ar.length, 5);
  assert.equal(MASCOT_COMMENTS.notice.en.length, 5);
  assert.equal(MASCOT_COMMENTS.clapStreak.ar.length, 6);
  assert.equal(MASCOT_COMMENTS.clapStreak.en.length, 5);
  assert.equal(MASCOT_COMMENTS.clapMastery.ar.length, 5);
  assert.equal(MASCOT_COMMENTS.clapMastery.en.length, 5);
  assert.equal(MASCOT_COMMENTS.wow.ar.length, 10);
  assert.equal(MASCOT_COMMENTS.wow.en.length, 10);
  assert.equal(MASCOT_COMMENTS.alert.ar.length, 4);
  assert.equal(MASCOT_COMMENTS.alert.en.length, 4);
});

test('pickComment shuffle-bag visits every comment once before repeating and never repeats across cycle boundaries', () => {
  const pools: MascotCommentPool[] = [
    'thinking',
    'wrongSleep',
    'notice',
    'clapStreak',
    'clapMastery',
    'wow',
  ];

  for (const poolKey of pools) {
    for (const lang of ['ar', 'en'] as const) {
      const targetPool = MASCOT_COMMENTS[poolKey][lang];
      let shown: Partial<Record<MascotCommentPool, boolean>> = {};
      let last: Partial<Record<MascotCommentPool, string>> = {};
      let bags: Partial<Record<MascotCommentPool, number[]>> = {};
      let seed = 0.13;
      const rng = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
      };

      let prev: string | null = null;
      for (let cycle = 0; cycle < 3; cycle += 1) {
        const seenInCycle = new Set<string>();
        for (let i = 0; i < targetPool.length; i += 1) {
          const picked = pickComment(poolKey, lang, shown, last, rng, bags);
          assert.ok(picked.comment.length > 0);
          assert.ok(
            !seenInCycle.has(picked.comment),
            `Duplicate inside cycle ${cycle} for ${poolKey}/${lang}: ${picked.comment}`
          );
          if (prev !== null && targetPool.length > 1) {
            assert.notEqual(
              picked.comment,
              prev,
              `Repeated immediately across boundary in ${poolKey}/${lang}`
            );
          }
          seenInCycle.add(picked.comment);
          prev = picked.comment;
          shown = picked.shownCategories;
          last = picked.lastCommentByCategory;
          bags = picked.bagByCategory;
        }
        assert.equal(seenInCycle.size, targetPool.length);
      }
    }
  }
});

test('pickComment filters out-of-range bag indices cleanly after switching between differently-sized AR/EN pools', () => {
  // thinking has 10 AR items and 8 EN items
  const picked = pickComment(
    'thinking',
    'en',
    { thinking: true },
    { thinking: MASCOT_COMMENTS.thinking.ar[9] },
    () => 0.25,
    { thinking: [9, 8] }
  );
  assert.ok(picked.index >= 0 && picked.index < MASCOT_COMMENTS.thinking.en.length);
  assert.equal(picked.comment, MASCOT_COMMENTS.thinking.en[picked.index]);
});

test('applyMascotThinking switches to thinking while preserving streak and wrongCountBySkill', () => {
  let state = createInitialMascotState();
  assert.equal(state.mode, 'sleep');

  state = applyMascotAnswer(state, true, 'skill-a', 'ar').nextState;
  state = applyMascotAnswer(state, false, 'skill-b', 'ar').nextState;
  assert.equal(state.mode, 'sleep');
  assert.equal(state.streak, 0);
  assert.equal(state.wrongCountBySkill['skill-b'], 1);
  const tickBefore = state.reactionTick;

  // Thinking with message
  const thinkingWithMsg = applyMascotThinking(state, 'ar', () => 0.42);
  assert.equal(thinkingWithMsg.mode, 'thinking');
  assert.equal(thinkingWithMsg.activeSkillId, null);
  assert.equal(thinkingWithMsg.streak, 0);
  assert.equal(thinkingWithMsg.wrongCountBySkill['skill-b'], 1);
  assert.equal(thinkingWithMsg.messagePoolKey, 'thinking');
  assert.ok((MASCOT_COMMENTS.thinking.ar as readonly string[]).includes(thinkingWithMsg.message ?? ''));
  assert.equal(thinkingWithMsg.reactionTick, tickBefore + 1);

  // Thinking silently (showMessage: false)
  const thinkingSilent = applyMascotThinking(thinkingWithMsg, 'ar', () => 0.1, {
    showMessage: false,
  });
  assert.equal(thinkingSilent.mode, 'thinking');
  assert.equal(thinkingSilent.message, null);
  assert.equal(thinkingSilent.messagePoolKey, null);
  assert.equal(thinkingSilent.wrongCountBySkill['skill-b'], 1);
  assert.equal(thinkingSilent.reactionTick, tickBefore + 2);
});

test('correct streak progresses notice -> clapStreak -> wow with autoSleepMs null (never auto-sleeps)', () => {
  let state = createInitialMascotState();
  assert.equal(state.mode, 'sleep');

  // Streak 1 -> notice, no auto-sleep
  let res = applyMascotAnswer(state, true, 'skill-a', 'ar');
  assert.equal(res.nextState.mode, 'notice');
  assert.equal(res.nextState.streak, 1);
  assert.equal(res.autoSleepMs, null);
  assert.ok((MASCOT_COMMENTS.notice.ar as readonly string[]).includes(res.nextState.message ?? ''));
  const tick1 = res.nextState.reactionTick;
  state = res.nextState;

  // Streak 2 -> clapStreak, no auto-sleep
  res = applyMascotAnswer(state, true, 'skill-b', 'ar');
  assert.equal(res.nextState.mode, 'clap');
  assert.equal(res.nextState.streak, 2);
  assert.equal(res.autoSleepMs, null);
  assert.ok((MASCOT_COMMENTS.clapStreak.ar as readonly string[]).includes(res.nextState.message ?? ''));
  state = res.nextState;

  // Streak 3 -> wow, no auto-sleep
  res = applyMascotAnswer(state, true, 'skill-c', 'ar');
  assert.equal(res.nextState.mode, 'wow');
  assert.equal(res.nextState.streak, 3);
  assert.equal(res.autoSleepMs, null);
  assert.ok((MASCOT_COMMENTS.wow.ar as readonly string[]).includes(res.nextState.message ?? ''));
  const wowMsg3 = res.nextState.message;
  const tick3 = res.nextState.reactionTick;
  assert.ok(tick3 > tick1);
  state = res.nextState;

  // Streak 4 -> wow, fresh non-repeating comment
  res = applyMascotAnswer(state, true, 'skill-d', 'ar', () => 0);
  assert.equal(res.nextState.mode, 'wow');
  assert.equal(res.nextState.streak, 4);
  assert.equal(res.autoSleepMs, null);
  assert.notEqual(res.nextState.message, wowMsg3);
  assert.equal(res.nextState.reactionTick, tick3 + 1);
});

test('wrong answer sets sleep with wrongSleep comment and autoSleepMs null, and correct recovers with clapMastery', () => {
  let state = createInitialMascotState();

  state = applyMascotAnswer(state, true, 'skill-x', 'en').nextState;
  state = applyMascotAnswer(state, true, 'skill-x', 'en').nextState;
  state = applyMascotAnswer(state, true, 'skill-x', 'en').nextState;
  assert.equal(state.mode, 'wow');
  assert.equal(state.streak, 3);
  const wowTick = state.reactionTick;

  // 1st wrong on skill-y -> sleep WITH funny wrongSleep comment, streak 0
  let res = applyMascotAnswer(state, false, 'skill-y', 'en');
  assert.equal(res.nextState.mode, 'sleep');
  assert.equal(res.nextState.streak, 0);
  assert.equal(res.nextState.messagePoolKey, 'wrongSleep');
  assert.ok((MASCOT_COMMENTS.wrongSleep.en as readonly string[]).includes(res.nextState.message ?? ''));
  assert.equal(res.nextState.activeSkillId, null);
  assert.equal(res.nextState.wrongCountBySkill['skill-y'], 1);
  assert.equal(res.nextState.reactionTick, wowTick + 1);
  assert.equal(res.autoSleepMs, null);
  const firstWrongMsg = res.nextState.message;
  state = res.nextState;

  // 2nd wrong on skill-y -> stays sleep with fresh wrongSleep comment while wrongCount tracks 2
  res = applyMascotAnswer(state, false, 'skill-y', 'en');
  assert.equal(res.nextState.mode, 'sleep');
  assert.equal(res.nextState.streak, 0);
  assert.equal(res.nextState.activeSkillId, null);
  assert.equal(res.nextState.messagePoolKey, 'wrongSleep');
  assert.notEqual(res.nextState.message, firstWrongMsg);
  assert.equal(res.nextState.wrongCountBySkill['skill-y'], 2);
  assert.equal(res.nextState.reactionTick, wowTick + 2);
  assert.equal(res.autoSleepMs, null);
  state = res.nextState;

  // Correct on skill-y -> mastery recovery takes priority over streak===1 notice, no auto-sleep
  res = applyMascotAnswer(state, true, 'skill-y', 'en');
  assert.equal(res.nextState.mode, 'clap');
  assert.equal(res.nextState.streak, 1);
  assert.equal(res.nextState.wrongCountBySkill['skill-y'], 0);
  assert.equal(res.nextState.activeSkillId, null);
  assert.equal(res.nextState.messagePoolKey, 'clapMastery');
  assert.ok((MASCOT_COMMENTS.clapMastery.en as readonly string[]).includes(res.nextState.message ?? ''));
  assert.equal(res.autoSleepMs, null);
});

test('wrong answer with no skillId resets streak and goes to sleep with wrongSleep comment', () => {
  let state = applyMascotAnswer(createInitialMascotState(), true, undefined, 'en').nextState;
  state = applyMascotAnswer(state, true, undefined, 'en').nextState;
  assert.equal(state.streak, 2);

  const res = applyMascotAnswer(state, false, undefined, 'en');
  assert.equal(res.nextState.mode, 'sleep');
  assert.equal(res.nextState.streak, 0);
  assert.equal(res.nextState.messagePoolKey, 'wrongSleep');
  assert.ok((MASCOT_COMMENTS.wrongSleep.en as readonly string[]).includes(res.nextState.message ?? ''));
  assert.equal(res.nextState.activeSkillId, null);
  assert.equal(res.autoSleepMs, null);
});
