import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import type { UILang } from '../i18n/translations';

export type MascotMode = 'sleep' | 'notice' | 'wow' | 'alert' | 'clap';
export type MascotImageKey = MascotMode | 'peak';
export type MascotCommentPool =
  | 'notice'
  | 'clapStreak'
  | 'clapMastery'
  | 'wow'
  | 'alert';

const BASE_URL =
  typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
    ? import.meta.env.BASE_URL
    : '/';

export const MASCOT_IMAGES: Record<MascotImageKey, string> = {
  sleep: `${BASE_URL}mascot/lido-sleep.png`,
  notice: `${BASE_URL}mascot/lido-notice.png`,
  wow: `${BASE_URL}mascot/lido-wow.png`,
  alert: `${BASE_URL}mascot/lido-alert.png`,
  clap: `${BASE_URL}mascot/lido-clap.png`,
  peak: `${BASE_URL}mascot/lido-peak.png`,
};

export const MASCOT_COMMENTS = {
  notice: {
    ar: [
      'أوبّا.. بدأنا نصحصح؟',
      'تمام كده، بدأنا نفوق!',
      'حلو أوي، البداية مبشّرة!',
      'أيووه، كده دخلنا في المود!',
      'صحيت من النوم عشان أشوفك بتبدأ صح!',
    ],
    en: [
      "Wait.. you're cooking?",
      "Oh, you're actually awake!",
      'Nice start — keep it moving!',
      'Okay, I see you warming up!',
      'Woke up just in time for that one!',
    ],
  },
  clapStreak: {
    ar: [
      'دا انت مذاكر بقا !',
      'اتنين ورا بعض.. شكلها جد!',
      'تسقيفة ليك، مكملين!',
      'أهو ده الكلام، اتنين صح!',
      'التركيز اشتغل رسمي!',
    ],
    en: [
      'Oh, you actually studied!',
      'Nice! Back-to-back clean hits!',
      'Clapping for that — keep pushing!',
      'Two straight! Focus mode ON.',
      "Clean double! What's next?",
    ],
  },
  clapMastery: {
    ar: [
      'أيوه كده! لمّيت النقطة دي',
      'رجوع فخم في المهارة دي!',
      'اتصلحت! كده خلاص مش هتغلط فيها تاني',
      'تسقيفة جامدة.. قفّلت نقطة الضعف!',
      'برافو عليك، فهمت الفكرة صح!',
    ],
    en: [
      'Clean recovery!',
      'Nailed it! Skill locked down.',
      'Bounce back complete!',
      'Weakness turned into a strength!',
      "That's how you fix a mistake!",
    ],
  },
  wow: {
    ar: [
      'إيه الجمدان ده؟!',
      'لا كده الامتحان هيخاف منك!',
      'عظمة على عظمة!',
      'يا عم اهدى علينا شوية!',
      'ده أنت ناوي تقفّل المادة بجد!',
      'مستوى تاني خالص النهارده!',
      'لا خلاص، أنا أرجع أنام وأنا مطمّن!',
      'استمر، الأرقام بتتكلم عن نفسها!',
      'إنت مش طبيعي، فلتة الدفعة!',
      'الـ Streak ده يدرّس!',
    ],
    en: [
      'WHOA! Slow down genius!',
      'No way — locked in!',
      'Absolute beast mode!',
      'Somebody call the professor!',
      'Okay, full marks incoming!',
      'Unstoppable right now!',
      'Honestly, I can go back to sleep peacefully.',
      'Different level today!',
      "Pure mastery — don't stop!",
      'That streak is actually insane!',
    ],
  },
  alert: {
    ar: [
      'استنى عندك.. دي نقطة ضعفك، راجعها!',
      'وقعنا هنا مرتين، تعالى نلمّها بسرعة',
      'ركز معايا لحظة.. الفكرة دي محتاجة نظرة سريعة',
      'نفس المهارة تاني! افتح الشرح المبسّط وهتثبت',
    ],
    en: [
      'Hold on — weakness spotted!',
      'Missed this twice — quick review?',
      'Pause for a sec — check the quick guide!',
      'Same skill again! One fast look will lock it in.',
    ],
  },
} as const;

export interface MascotEngineState {
  mode: MascotMode;
  streak: number;
  wrongCountBySkill: Record<string, number>;
  activeSkillId: string | null;
  messagePoolKey: MascotCommentPool | null;
  messageIndex: number | null;
  message: string | null;
  messageKey: string | null;
  reactionTick: number;
  shownCategories: Partial<Record<MascotCommentPool, boolean>>;
  lastCommentByCategory: Partial<Record<MascotCommentPool, string>>;
}

export function createInitialMascotState(): MascotEngineState {
  return {
    mode: 'sleep',
    streak: 0,
    wrongCountBySkill: {},
    activeSkillId: null,
    messagePoolKey: null,
    messageIndex: null,
    message: null,
    messageKey: null,
    reactionTick: 0,
    shownCategories: {},
    lastCommentByCategory: {},
  };
}

export function pickComment(
  poolKey: MascotCommentPool,
  lang: UILang,
  shownCategories: Partial<Record<MascotCommentPool, boolean>>,
  lastCommentByCategory: Partial<Record<MascotCommentPool, string>>,
  rng: () => number = Math.random
): {
  comment: string;
  index: number;
  shownCategories: Partial<Record<MascotCommentPool, boolean>>;
  lastCommentByCategory: Partial<Record<MascotCommentPool, string>>;
} {
  const pool: readonly string[] = MASCOT_COMMENTS[poolKey][lang];
  const hasShown = Boolean(shownCategories[poolKey]);

  let chosenIndex = 0;
  if (!hasShown || pool.length <= 1) {
    chosenIndex = 0;
  } else {
    const previousComment = lastCommentByCategory[poolKey];
    const candidateIndices: number[] = [];
    for (let i = 0; i < pool.length; i += 1) {
      if (pool[i] !== previousComment) {
        candidateIndices.push(i);
      }
    }
    const poolToPick = candidateIndices.length > 0 ? candidateIndices : pool.map((_, i) => i);
    const pickPos = Math.min(
      poolToPick.length - 1,
      Math.max(0, Math.floor(rng() * poolToPick.length))
    );
    chosenIndex = poolToPick[pickPos];
  }

  const comment = pool[chosenIndex];
  return {
    comment,
    index: chosenIndex,
    shownCategories: { ...shownCategories, [poolKey]: true },
    lastCommentByCategory: { ...lastCommentByCategory, [poolKey]: comment },
  };
}

export interface MascotTransitionResult {
  nextState: MascotEngineState;
  autoSleepMs: number | null;
}

export function applyMascotAnswer(
  state: MascotEngineState,
  isCorrect: boolean,
  skillId: string | undefined,
  lang: UILang,
  rng: () => number = Math.random
): MascotTransitionResult {
  const normalizedSkillId = skillId?.trim() || undefined;
  const nextTick = state.reactionTick + 1;

  if (!isCorrect) {
    const nextWrongMap: Record<string, number> = { ...state.wrongCountBySkill };
    if (normalizedSkillId) {
      nextWrongMap[normalizedSkillId] = (nextWrongMap[normalizedSkillId] ?? 0) + 1;
    }

    // Separate RemediationModal (with lido-alert.png) handles the 2-mistakes warning,
    // so the floating corner mascot always returns quietly to sleep on any wrong answer.
    return {
      nextState: {
        mode: 'sleep',
        streak: 0,
        wrongCountBySkill: nextWrongMap,
        activeSkillId: null,
        messagePoolKey: null,
        messageIndex: null,
        message: null,
        messageKey: null,
        reactionTick: nextTick,
        shownCategories: state.shownCategories,
        lastCommentByCategory: state.lastCommentByCategory,
      },
      autoSleepMs: null,
    };
  }

  // Correct answer
  const nextStreak = state.streak + 1;
  const nextWrongMap: Record<string, number> = { ...state.wrongCountBySkill };

  // Skill mastery recovery takes priority over streak messages
  if (normalizedSkillId && (nextWrongMap[normalizedSkillId] ?? 0) >= 1) {
    nextWrongMap[normalizedSkillId] = 0;
    const picked = pickComment(
      'clapMastery',
      lang,
      state.shownCategories,
      state.lastCommentByCategory,
      rng
    );
    return {
      nextState: {
        mode: 'clap',
        streak: nextStreak,
        wrongCountBySkill: nextWrongMap,
        activeSkillId: null,
        messagePoolKey: 'clapMastery',
        messageIndex: picked.index,
        message: picked.comment,
        messageKey: `clapMastery-${picked.index}-${nextTick}`,
        reactionTick: nextTick,
        shownCategories: picked.shownCategories,
        lastCommentByCategory: picked.lastCommentByCategory,
      },
      autoSleepMs: 5000,
    };
  }

  let poolKey: Exclude<MascotCommentPool, 'alert' | 'clapMastery'>;
  let mode: MascotMode;
  let autoSleepMs: number;

  if (nextStreak === 1) {
    poolKey = 'notice';
    mode = 'notice';
    autoSleepMs = 4500;
  } else if (nextStreak === 2) {
    poolKey = 'clapStreak';
    mode = 'clap';
    autoSleepMs = 4500;
  } else {
    poolKey = 'wow';
    mode = 'wow';
    autoSleepMs = 5000;
  }

  const picked = pickComment(
    poolKey,
    lang,
    state.shownCategories,
    state.lastCommentByCategory,
    rng
  );

  return {
    nextState: {
      mode,
      streak: nextStreak,
      wrongCountBySkill: nextWrongMap,
      activeSkillId: null,
      messagePoolKey: poolKey,
      messageIndex: picked.index,
      message: picked.comment,
      messageKey: `${poolKey}-${picked.index}-${nextTick}`,
      reactionTick: nextTick,
      shownCategories: picked.shownCategories,
      lastCommentByCategory: picked.lastCommentByCategory,
    },
    autoSleepMs,
  };
}

export interface MascotContextValue {
  mode: MascotMode;
  streak: number;
  wrongCountBySkill: Record<string, number>;
  activeSkillId: string | null;
  message: string | null;
  messageKey: string | null;
  reactionTick: number;
  isSessionActive: boolean;
  reportAnswer: (isCorrect: boolean, skillId?: string) => void;
  dismissBubble: () => void;
  resetMascot: () => void;
  acquireSession: () => () => void;
}

const MascotContext = createContext<MascotContextValue | null>(null);

export function MascotProvider({ children }: { children: ReactNode }) {
  const { lang } = useLanguage();
  const [state, setState] = useState<MascotEngineState>(() => createInitialMascotState());
  const [sessionCount, setSessionCount] = useState(0);

  const stateRef = useRef<MascotEngineState>(state);
  const langRef = useRef<UILang>(lang);
  const sleepTimerRef = useRef<number | null>(null);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const clearSleepTimer = useCallback(() => {
    if (sleepTimerRef.current !== null) {
      window.clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearSleepTimer, [clearSleepTimer]);

  // Silent idle preloading of mascot PNGs so initial render stays fast on mobile
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const preload = () => {
      for (const src of Object.values(MASCOT_IMAGES)) {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
      }
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(preload, { timeout: 2000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(preload, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  const commitState = useCallback((next: MascotEngineState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const reportAnswer = useCallback(
    (isCorrect: boolean, skillId?: string) => {
      clearSleepTimer();
      const { nextState, autoSleepMs } = applyMascotAnswer(
        stateRef.current,
        isCorrect,
        skillId,
        langRef.current
      );
      commitState(nextState);

      if (autoSleepMs !== null) {
        sleepTimerRef.current = window.setTimeout(() => {
          sleepTimerRef.current = null;
          commitState({
            ...stateRef.current,
            mode: 'sleep',
            activeSkillId: null,
            messagePoolKey: null,
            messageIndex: null,
            message: null,
            messageKey: null,
          });
        }, autoSleepMs);
      }
    },
    [clearSleepTimer, commitState]
  );

  const dismissBubble = useCallback(() => {
    clearSleepTimer();
    commitState({
      ...stateRef.current,
      mode: 'sleep',
      activeSkillId: null,
      messagePoolKey: null,
      messageIndex: null,
      message: null,
      messageKey: null,
    });
  }, [clearSleepTimer, commitState]);

  const resetMascot = useCallback(() => {
    clearSleepTimer();
    commitState(createInitialMascotState());
  }, [clearSleepTimer, commitState]);

  const acquireSession = useCallback(() => {
    setSessionCount((c) => c + 1);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      setSessionCount((c) => Math.max(0, c - 1));
    };
  }, []);

  // Dynamically reflect language switch on any currently visible speech bubble
  const resolvedMessage = useMemo(() => {
    if (state.messagePoolKey === null || state.messageIndex === null) {
      return state.message;
    }
    const pool = MASCOT_COMMENTS[state.messagePoolKey][lang];
    return pool[state.messageIndex] ?? state.message;
  }, [state.messagePoolKey, state.messageIndex, state.message, lang]);

  const value = useMemo<MascotContextValue>(
    () => ({
      mode: state.mode,
      streak: state.streak,
      wrongCountBySkill: state.wrongCountBySkill,
      activeSkillId: state.activeSkillId,
      message: resolvedMessage,
      messageKey: state.messageKey,
      reactionTick: state.reactionTick,
      isSessionActive: sessionCount > 0,
      reportAnswer,
      dismissBubble,
      resetMascot,
      acquireSession,
    }),
    [
      state.mode,
      state.streak,
      state.wrongCountBySkill,
      state.activeSkillId,
      resolvedMessage,
      state.messageKey,
      state.reactionTick,
      sessionCount,
      reportAnswer,
      dismissBubble,
      resetMascot,
      acquireSession,
    ]
  );

  return <MascotContext.Provider value={value}>{children}</MascotContext.Provider>;
}

export function useMascot(): MascotContextValue {
  const ctx = useContext(MascotContext);
  if (!ctx) {
    throw new Error('useMascot must be used inside MascotProvider');
  }
  return ctx;
}
