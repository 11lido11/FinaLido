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

export type MascotMode = 'sleep' | 'thinking' | 'notice' | 'wow' | 'alert' | 'clap';
export type MascotImageKey = MascotMode | 'peak';
export type MascotCommentPool =
  | 'thinking'
  | 'wrongSleep'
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
  thinking: `${BASE_URL}mascot/lido-thinking.png`,
  notice: `${BASE_URL}mascot/lido-notice.png`,
  wow: `${BASE_URL}mascot/lido-wow.png`,
  alert: `${BASE_URL}mascot/lido-alert.png`,
  clap: `${BASE_URL}mascot/lido-clap.png`,
  peak: `${BASE_URL}mascot/lido-peak.png`,
};

export const MASCOT_COMMENTS = {
  thinking: {
    ar: [
      'اممم… بفكر معاك، خد وقتك 🤔',
      'ثانية واحدة… خلينا نركز فيها',
      'اقرأ السؤال تاني بالراحة قبل ما تختار',
      'حاسس إنها قريبة، ركز بس!',
      'استبعد الغلط الأول وهتبان لوحدها',
      'بص على الكلمة المفتاحية في السؤال',
      'أنا صاحي معاك أهو… هتختار إيه؟',
      'متستعجلش، الفكرة في التفاصيل',
      'يلا بينا، مستني قرارك!',
      'مركزين… يا ترى إيه الإجابة؟',
    ],
    en: [
      'Hmm… thinking this through with you.',
      'Take your time, read it carefully.',
      'Rule out the obvious fakes first.',
      "Wide awake and watching — what's the pick?",
      'Focus on the keyword in the question.',
      'No rush, trust the process.',
      'Processing… your move!',
      'Check the wording twice before tapping.',
    ],
  },
  wrongSleep: {
    ar: [
      'أنا هنام، ولما تذاكر صحيني 😴',
      'لأ كده كتير على أعصابي… تصبح على خير',
      'واضح إن السلايدات لسه ما اتفتحتش، أنا رايح في النوم',
      'هرجع آخد غفوة، ابقى ندّيني لما تركز',
      'غلطة زي دي محتاجة كوباية شاي… وأنا هناملك شوية',
      'لا لا، النوم أريحلي من المشهد ده 😴',
      'افتح الشرح الأول، وصحيني بعدين',
      'خلاص أنا فصلت شحن، راجع الحتة دي وتعالالي',
      'إجابة من كوكب تاني… أنا هقفل النور وأنام',
      'تصبح على خير، لما تشوف التصحيح صحيني',
      'خمس دقايق غفوة على ما تقرأ الشرح اللي تحت',
      'هغمّض عيني بس ثانية، يمكن المعلومة تدخل لوحدها',
      'السؤال ده زعّلني بصراحة، هنام شوية وهرجعلك',
      'لما تكون جاهز تعوضها صحيني، أنا تحت البطانية',
      'بلاش تسرّع المرة الجاية… هنام بقى!',
    ],
    en: [
      "I'm going to sleep — wake me up when you've studied. 😴",
      'Yeah, I need a nap after that one.',
      'Let me rest my eyes while you check that explanation.',
      "Wake me when you're ready for a comeback.",
      'Going back into sleep mode… read the slides first.',
      'Battery drained. Ping me after a quick review.',
      'Curling up for a nap — shake it off and hit the next one.',
      'Oof, lights out for me. Catch that one next time.',
      'Taking five… check the explanation below.',
      'Powering down to dream about correct answers.',
      'That guess just sent me straight back to bed.',
      "I'll snooze here until you lock in.",
    ],
  },
  notice: {
    ar: [
      'عاش يا بطل، بداية رايقة!',
      'تمام كده، دخلنا في المود!',
      'حلو أوي، دماغك صاحية أهو!',
      'دخول جامد في السؤال، كمل!',
      'صح! يلا نسخن ع اللي بعده',
    ],
    en: [
      'Clean hit! Nice start.',
      'Warming up nicely — keep rolling!',
      "Locked in early. What's next?",
      'Spot on! Great opener.',
      'Sharp start — bring on the next one.',
    ],
  },
  clapStreak: {
    ar: [
      'سقفولَه يا جماعة، اتنين ورا بعض 👏',
      'شغل فاخر من الآخر ✨',
      'بالملّي! ولا غلطة 🔥',
      'شكلك مذاكر بجد المرة دي، عاش!',
      'في الجون يا نجم، كمل! ⚽',
      'التركيز اشتغل رسمي!',
    ],
    en: [
      'Back-to-back clean hits! 👏',
      'Textbook answer. Zero hesitation!',
      'Double streak — momentum is building!',
      'Wait, are you actually locked in today? Nice!',
      'My clap muscles are getting a workout.',
    ],
  },
  clapMastery: {
    ar: [
      'أيوه كده! عوّضتها زي الكتاب',
      'ضربة معلم! النقطة دي ثبتت خلاص',
      'رجوع فخم! قفّلت نقطة الضعف 👏',
      'فهمتها صح، عاش على التركيز!',
      'اتصلحت في وقتها! كمل بنفس القوة',
    ],
    en: [
      'Clean recovery! Skill locked down.',
      'Turned that weakness into a strength!',
      "That's how you bounce back!",
      'Redeemed it cleanly — well played.',
      'Mistake fixed for good!',
    ],
  },
  wow: {
    ar: [
      'إيه الروقان ده؟ كمل بنفس الفولت!',
      'الله عليك، كده الفاينال بيخاف منك',
      'دماغك شغالة أوتوماتيك النهارده!',
      'شياكة والله، صفر توتر وصح 100%',
      'مظبوط! الـ GPA بيبتسم في صمت',
      'إنت متأكد إنك بتحل ولا بتسخّن؟ عاش!',
      'صح! لو كملت كده هتخليني أقعد أتفرج بس',
      'كده الكلام! خلي السلسلة مولّعة 🔥',
      'فلتة الدفعة يا عم، اهدى علينا!',
      'الـ Streak ده لازم يدرّس!',
    ],
    en: [
      'Look at that focus — finals should be nervous.',
      'Bullseye! Next question won’t know what hit it.',
      'Sharp thinking — 10/10 execution.',
      'Smooth operator. Keep the streak alive!',
      'Spot on! Making this look easy.',
      'Accurate and effortless. Respect.',
      'Somebody call the professor!',
      'Unstoppable right now — don’t slow down!',
      'Pure mastery — keep it lit! 🔥',
      'Different level today!',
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
  bagByCategory: Partial<Record<MascotCommentPool, number[]>>;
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
    bagByCategory: {},
  };
}

function createShuffledBag(
  length: number,
  avoidFirstIndex: number,
  rng: () => number
): number[] {
  const bag = Array.from({ length }, (_, i) => i);
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.max(0, Math.floor(rng() * (i + 1))));
    const tmp = bag[i];
    bag[i] = bag[j];
    bag[j] = tmp;
  }
  if (length > 1 && avoidFirstIndex >= 0 && bag[0] === avoidFirstIndex) {
    const swapIdx =
      1 + Math.min(length - 2, Math.max(0, Math.floor(rng() * (length - 1))));
    const tmp = bag[0];
    bag[0] = bag[swapIdx];
    bag[swapIdx] = tmp;
  }
  return bag;
}

export function pickComment(
  poolKey: MascotCommentPool,
  lang: UILang,
  shownCategories: Partial<Record<MascotCommentPool, boolean>>,
  lastCommentByCategory: Partial<Record<MascotCommentPool, string>>,
  rng: () => number = Math.random,
  bagByCategory: Partial<Record<MascotCommentPool, number[]>> = {}
): {
  comment: string;
  index: number;
  shownCategories: Partial<Record<MascotCommentPool, boolean>>;
  lastCommentByCategory: Partial<Record<MascotCommentPool, string>>;
  bagByCategory: Partial<Record<MascotCommentPool, number[]>>;
} {
  const pool: readonly string[] = MASCOT_COMMENTS[poolKey][lang];
  if (pool.length === 0) {
    return {
      comment: '',
      index: 0,
      shownCategories,
      lastCommentByCategory,
      bagByCategory,
    };
  }

  const existingBag = bagByCategory[poolKey];
  let bag = existingBag ? existingBag.filter((idx) => idx >= 0 && idx < pool.length) : [];

  if (bag.length === 0) {
    const previousComment = lastCommentByCategory[poolKey];
    const lastIndex =
      previousComment !== undefined ? pool.indexOf(previousComment) : -1;
    bag = createShuffledBag(pool.length, lastIndex, rng);
  }

  const chosenIndex = bag[0];
  const remainingBag = bag.slice(1);
  const comment = pool[chosenIndex];

  return {
    comment,
    index: chosenIndex,
    shownCategories: { ...shownCategories, [poolKey]: true },
    lastCommentByCategory: { ...lastCommentByCategory, [poolKey]: comment },
    bagByCategory: { ...bagByCategory, [poolKey]: remainingBag },
  };
}

export interface MascotTransitionResult {
  nextState: MascotEngineState;
  autoSleepMs: number | null;
}

export function applyMascotThinking(
  state: MascotEngineState,
  lang: UILang,
  rng: () => number = Math.random,
  options?: { showMessage?: boolean }
): MascotEngineState {
  const showMessage = options?.showMessage ?? true;
  const nextTick = state.reactionTick + 1;

  if (!showMessage) {
    return {
      ...state,
      mode: 'thinking',
      activeSkillId: null,
      messagePoolKey: null,
      messageIndex: null,
      message: null,
      messageKey: null,
      reactionTick: nextTick,
    };
  }

  const picked = pickComment(
    'thinking',
    lang,
    state.shownCategories,
    state.lastCommentByCategory,
    rng,
    state.bagByCategory
  );

  return {
    ...state,
    mode: 'thinking',
    activeSkillId: null,
    messagePoolKey: 'thinking',
    messageIndex: picked.index,
    message: picked.comment,
    messageKey: `thinking-${picked.index}-${nextTick}`,
    reactionTick: nextTick,
    shownCategories: picked.shownCategories,
    lastCommentByCategory: picked.lastCommentByCategory,
    bagByCategory: picked.bagByCategory,
  };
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

    // Wrong answers put the floating mascot to sleep with a funny sleepy comment.
    // Separate RemediationModal (lido-alert.png) still handles repeated mistakes on a skill.
    const picked = pickComment(
      'wrongSleep',
      lang,
      state.shownCategories,
      state.lastCommentByCategory,
      rng,
      state.bagByCategory
    );

    return {
      nextState: {
        mode: 'sleep',
        streak: 0,
        wrongCountBySkill: nextWrongMap,
        activeSkillId: null,
        messagePoolKey: 'wrongSleep',
        messageIndex: picked.index,
        message: picked.comment,
        messageKey: `wrongSleep-${picked.index}-${nextTick}`,
        reactionTick: nextTick,
        shownCategories: picked.shownCategories,
        lastCommentByCategory: picked.lastCommentByCategory,
        bagByCategory: picked.bagByCategory,
      },
      autoSleepMs: null,
    };
  }

  // Correct answer — never auto-sleep during an active quiz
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
      rng,
      state.bagByCategory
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
        bagByCategory: picked.bagByCategory,
      },
      autoSleepMs: null,
    };
  }

  let poolKey: 'notice' | 'clapStreak' | 'wow';
  let mode: MascotMode;

  if (nextStreak === 1) {
    poolKey = 'notice';
    mode = 'notice';
  } else if (nextStreak === 2) {
    poolKey = 'clapStreak';
    mode = 'clap';
  } else {
    poolKey = 'wow';
    mode = 'wow';
  }

  const picked = pickComment(
    poolKey,
    lang,
    state.shownCategories,
    state.lastCommentByCategory,
    rng,
    state.bagByCategory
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
      bagByCategory: picked.bagByCategory,
    },
    autoSleepMs: null,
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
  enterThinking: (options?: { showMessage?: boolean }) => void;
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

  const enterThinking = useCallback(
    (options?: { showMessage?: boolean }) => {
      clearSleepTimer();
      commitState(applyMascotThinking(stateRef.current, langRef.current, Math.random, options));
    },
    [clearSleepTimer, commitState]
  );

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
    const current = stateRef.current;
    commitState({
      ...current,
      // Keep awake mascot awake (in thinking) when dismissing praise/thinking bubbles
      mode: current.mode === 'sleep' ? 'sleep' : 'thinking',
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
      enterThinking,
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
      enterThinking,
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
