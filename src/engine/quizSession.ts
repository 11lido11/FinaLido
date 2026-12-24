import type { Question, QuestionOption } from '../types/curriculum';
import type { ShuffledQuestion } from './assessmentEngine';
import { STORAGE_PREFIX, type StorageLike } from './storage';

export const QUIZ_SESSIONS_STORAGE_KEY = `${STORAGE_PREFIX}quiz_sessions`;
export const QUIZ_SESSION_VERSION = 1;
export const MAX_SAVED_QUIZ_SESSIONS = 30;

export type QuizSessionMode = 'subject' | 'lesson' | 'skill' | 'weak' | 'remediation';

export interface SavedQuizAnswer {
  questionId: string;
  skillId: string;
  userAnswer: string;
  isCorrect: boolean;
}

export interface SavedRemediationTrigger {
  subjectId: string;
  skillId: string;
  consecutiveWrong: number;
  questionId?: string;
}

export interface SavedQuizSession {
  version: number;
  key: string;
  subjectId: string;
  mode: QuizSessionMode;
  label: string;
  questionIds: string[];
  optionOrderByQuestionId: Record<string, string[]>;
  currentIndex: number;
  answers: Record<string, SavedQuizAnswer>;
  sessionStreak: number;
  triggeredRemediationByQuestionId: Record<string, SavedRemediationTrigger>;
  updatedAt: string;
}

export interface RestoredQuizSession {
  deck: ShuffledQuestion[];
  validQuestionIds: string[];
  answers: Record<string, SavedQuizAnswer>;
  answersList: SavedQuizAnswer[];
  triggeredRemediationByQuestionId: Record<string, SavedRemediationTrigger>;
  resumeIndex: number;
  sessionStreak: number;
  droppedCount: number;
}

export interface QuizSessionSummary {
  answeredCount: number;
  totalCount: number;
  resumeIndex: number;
  updatedAt: string;
}

const VALID_MODES = new Set<QuizSessionMode>([
  'subject',
  'lesson',
  'skill',
  'weak',
  'remediation',
]);

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/** Deterministic compact FNV-1a hex hash for dynamic retry deck keys. */
export function hashQuizKey(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function buildAssessmentSessionKey(params: {
  mode: QuizSessionMode;
  subjectId: string;
  lessonId?: string;
  skillId?: string;
  sectionFilter?: string;
  difficultyFilter?: string;
  order?: string;
}): string {
  const scopeSubject = params.mode === 'weak' ? 'all' : params.subjectId || 'unknown';
  const scopeTarget =
    params.mode === 'lesson'
      ? params.lessonId || 'none'
      : params.mode === 'skill'
      ? params.skillId || 'none'
      : 'all';
  const section = params.sectionFilter || 'all';
  const difficulty = params.difficultyFilter || 'all';
  const order = params.order || 'random';
  return `assessment:${params.mode}:${scopeSubject}:${scopeTarget}:${section}:${difficulty}:${order}`;
}

export function buildLectureSessionKey(subjectId: string, lessonId: string): string {
  return `lecture:${subjectId}:${lessonId}`;
}

export function buildRetrySessionKey(
  prefix: 'mistakes' | 'exam-retry' | 'fallback',
  questionIds: readonly string[],
  context = ''
): string {
  const canonical = questionIds.slice().sort().join('|');
  const suffix = context ? `${context}:` : '';
  return `${prefix}:${suffix}${hashQuizKey(canonical)}`;
}

export function extractOptionOrder(deck: readonly ShuffledQuestion[]): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const q of deck) {
    if (q.type === 'mcq' && q.shuffledOptions && q.shuffledOptions.length > 0) {
      map[q.id] = q.shuffledOptions.map((opt) => opt.id);
    }
  }
  return map;
}

function sanitizeSavedAnswer(raw: unknown, expectedId: string): SavedQuizAnswer | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<SavedQuizAnswer>;
  if (
    typeof obj.skillId !== 'string' ||
    typeof obj.userAnswer !== 'string' ||
    typeof obj.isCorrect !== 'boolean'
  ) {
    return null;
  }
  return {
    questionId: typeof obj.questionId === 'string' && obj.questionId ? obj.questionId : expectedId,
    skillId: obj.skillId,
    userAnswer: obj.userAnswer,
    isCorrect: obj.isCorrect,
  };
}

function sanitizeRemediationTrigger(raw: unknown): SavedRemediationTrigger | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<SavedRemediationTrigger>;
  if (
    typeof obj.subjectId !== 'string' ||
    typeof obj.skillId !== 'string' ||
    typeof obj.consecutiveWrong !== 'number' ||
    !Number.isFinite(obj.consecutiveWrong)
  ) {
    return null;
  }
  return {
    subjectId: obj.subjectId,
    skillId: obj.skillId,
    consecutiveWrong: Math.max(0, Math.floor(obj.consecutiveWrong)),
    questionId: typeof obj.questionId === 'string' ? obj.questionId : undefined,
  };
}

function sanitizeSession(expectedKey: string, raw: unknown): SavedQuizSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<SavedQuizSession>;
  if (obj.version !== QUIZ_SESSION_VERSION) return null;
  if (!Array.isArray(obj.questionIds) || obj.questionIds.length === 0) return null;

  const questionIds = Array.from(
    new Set(obj.questionIds.filter((id): id is string => typeof id === 'string' && id.length > 0))
  );
  if (questionIds.length === 0) return null;

  const mode: QuizSessionMode =
    typeof obj.mode === 'string' && VALID_MODES.has(obj.mode as QuizSessionMode)
      ? (obj.mode as QuizSessionMode)
      : 'subject';

  const optionOrderByQuestionId: Record<string, string[]> = {};
  if (obj.optionOrderByQuestionId && typeof obj.optionOrderByQuestionId === 'object') {
    for (const [qid, order] of Object.entries(obj.optionOrderByQuestionId)) {
      if (Array.isArray(order)) {
        const cleanOrder = order.filter((id): id is string => typeof id === 'string' && id.length > 0);
        if (cleanOrder.length > 0) {
          optionOrderByQuestionId[qid] = cleanOrder;
        }
      }
    }
  }

  const answers: Record<string, SavedQuizAnswer> = {};
  if (obj.answers && typeof obj.answers === 'object') {
    for (const [qid, value] of Object.entries(obj.answers)) {
      const clean = sanitizeSavedAnswer(value, qid);
      if (clean && questionIds.includes(clean.questionId)) {
        answers[clean.questionId] = clean;
      }
    }
  }

  const triggeredRemediationByQuestionId: Record<string, SavedRemediationTrigger> = {};
  if (
    obj.triggeredRemediationByQuestionId &&
    typeof obj.triggeredRemediationByQuestionId === 'object'
  ) {
    for (const [qid, value] of Object.entries(obj.triggeredRemediationByQuestionId)) {
      const clean = sanitizeRemediationTrigger(value);
      if (clean && questionIds.includes(qid)) {
        triggeredRemediationByQuestionId[qid] = clean;
      }
    }
  }

  const currentIndex =
    typeof obj.currentIndex === 'number' && Number.isFinite(obj.currentIndex)
      ? Math.max(0, Math.min(questionIds.length - 1, Math.floor(obj.currentIndex)))
      : 0;

  const sessionStreak =
    typeof obj.sessionStreak === 'number' && Number.isFinite(obj.sessionStreak)
      ? Math.max(0, Math.floor(obj.sessionStreak))
      : 0;

  return {
    version: QUIZ_SESSION_VERSION,
    key: typeof obj.key === 'string' && obj.key ? obj.key : expectedKey,
    subjectId: typeof obj.subjectId === 'string' ? obj.subjectId : '',
    mode,
    label: typeof obj.label === 'string' ? obj.label : '',
    questionIds,
    optionOrderByQuestionId,
    currentIndex,
    answers,
    sessionStreak,
    triggeredRemediationByQuestionId,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

function writeAllSessions(
  map: Record<string, SavedQuizSession>,
  storage: StorageLike
): void {
  const entries = Object.entries(map);
  if (entries.length === 0) {
    storage.removeItem(QUIZ_SESSIONS_STORAGE_KEY);
    return;
  }

  entries.sort((a, b) => b[1].updatedAt.localeCompare(a[1].updatedAt));
  const capped = Object.fromEntries(entries.slice(0, MAX_SAVED_QUIZ_SESSIONS));
  storage.setItem(QUIZ_SESSIONS_STORAGE_KEY, JSON.stringify(capped));
}

export function loadAllQuizSessions(
  storage: StorageLike | null = getBrowserStorage()
): Record<string, SavedQuizSession> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(QUIZ_SESSIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      storage.removeItem(QUIZ_SESSIONS_STORAGE_KEY);
      return {};
    }

    const result: Record<string, SavedQuizSession> = {};
    let hadInvalid = false;
    for (const [key, value] of Object.entries(parsed)) {
      const clean = sanitizeSession(key, value);
      if (clean) {
        result[key] = clean;
      } else {
        hadInvalid = true;
      }
    }

    if (hadInvalid) {
      writeAllSessions(result, storage);
    }

    return result;
  } catch {
    try {
      storage.removeItem(QUIZ_SESSIONS_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
    return {};
  }
}

export function loadQuizSession(
  key: string,
  storage: StorageLike | null = getBrowserStorage()
): SavedQuizSession | null {
  if (!storage || !key) return null;
  const all = loadAllQuizSessions(storage);
  return all[key] ?? null;
}

export function saveQuizSession(
  session: Omit<SavedQuizSession, 'version' | 'updatedAt'> & { updatedAt?: string },
  storage: StorageLike | null = getBrowserStorage()
): void {
  if (!storage || !session.key || session.questionIds.length === 0) return;
  try {
    const all = loadAllQuizSessions(storage);
    all[session.key] = {
      ...session,
      version: QUIZ_SESSION_VERSION,
      updatedAt: session.updatedAt ?? new Date().toISOString(),
    };
    writeAllSessions(all, storage);
  } catch {
    // Gracefully ignore storage quota / privacy errors
  }
}

export function clearQuizSession(
  key: string,
  storage: StorageLike | null = getBrowserStorage()
): void {
  if (!storage || !key) return;
  try {
    const all = loadAllQuizSessions(storage);
    if (!(key in all)) return;
    delete all[key];
    writeAllSessions(all, storage);
  } catch {
    // Ignore
  }
}

export function clearAllQuizSessions(
  storage: StorageLike | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(QUIZ_SESSIONS_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Picks the best question index to open on resume:
 * - If saved currentIndex is in bounds and unanswered, stay on it.
 * - Otherwise jump to the first unanswered question.
 * - If every valid question is already answered, stay on the last question (Finish enabled).
 */
export function resolveResumeIndex(
  savedIndex: number,
  validQuestionIds: readonly string[],
  answers: Record<string, SavedQuizAnswer>
): number {
  if (validQuestionIds.length === 0) return 0;

  const clamped = Math.max(0, Math.min(validQuestionIds.length - 1, Math.floor(savedIndex)));
  if (!answers[validQuestionIds[clamped]]) {
    return clamped;
  }

  const firstUnanswered = validQuestionIds.findIndex((id) => !answers[id]);
  if (firstUnanswered !== -1) {
    return firstUnanswered;
  }

  return validQuestionIds.length - 1;
}

function restoreQuestionOptions(
  question: Question,
  savedOptionIds?: readonly string[]
): ShuffledQuestion {
  if (question.type !== 'mcq' || !question.options || question.options.length === 0) {
    return { ...question };
  }

  if (!savedOptionIds || savedOptionIds.length === 0) {
    return { ...question, shuffledOptions: question.options.slice() };
  }

  const byId = new Map<string, QuestionOption>(question.options.map((opt) => [opt.id, opt]));
  const ordered: QuestionOption[] = [];
  const used = new Set<string>();

  for (const id of savedOptionIds) {
    const opt = byId.get(id);
    if (opt && !used.has(id)) {
      ordered.push(opt);
      used.add(id);
    }
  }

  // Append any newly added options so schema additions never break restoration
  for (const opt of question.options) {
    if (!used.has(opt.id)) {
      ordered.push(opt);
    }
  }

  return {
    ...question,
    shuffledOptions: ordered,
  };
}

/**
 * Restores the saved deck order and per-question MCQ option ordering against the live
 * question bank. Stale/removed question IDs and their answers are dropped cleanly.
 * Returns `null` if the version mismatches or no valid questions remain.
 */
export function restoreDeckFromSession(
  session: SavedQuizSession | null,
  availableQuestions: readonly Question[]
): RestoredQuizSession | null {
  if (!session || session.version !== QUIZ_SESSION_VERSION) return null;
  if (availableQuestions.length === 0) return null;

  const byId = new Map<string, Question>(availableQuestions.map((q) => [q.id, q]));
  const deck: ShuffledQuestion[] = [];
  const validQuestionIds: string[] = [];
  let droppedCount = 0;

  for (const qid of session.questionIds) {
    const question = byId.get(qid);
    if (!question) {
      droppedCount += 1;
      continue;
    }
    validQuestionIds.push(qid);
    deck.push(restoreQuestionOptions(question, session.optionOrderByQuestionId[qid]));
  }

  if (deck.length === 0) return null;

  const validIdSet = new Set(validQuestionIds);
  const answers: Record<string, SavedQuizAnswer> = {};
  const answersList: SavedQuizAnswer[] = [];

  for (const qid of validQuestionIds) {
    const saved = session.answers[qid];
    if (saved) {
      answers[qid] = saved;
      answersList.push(saved);
    }
  }

  const triggeredRemediationByQuestionId: Record<string, SavedRemediationTrigger> = {};
  for (const [qid, trigger] of Object.entries(session.triggeredRemediationByQuestionId)) {
    if (validIdSet.has(qid)) {
      triggeredRemediationByQuestionId[qid] = trigger;
    }
  }

  const resumeIndex = resolveResumeIndex(session.currentIndex, validQuestionIds, answers);

  return {
    deck,
    validQuestionIds,
    answers,
    answersList,
    triggeredRemediationByQuestionId,
    resumeIndex,
    sessionStreak: session.sessionStreak,
    droppedCount,
  };
}

/**
 * Lightweight summary for launcher indicators (e.g., "3 / 12" + "Continue").
 * Returns `null` when no unfinished session with at least 1 answer exists.
 */
export function getQuizSessionSummary(
  key: string,
  availableQuestions: readonly Question[],
  storage: StorageLike | null = getBrowserStorage()
): QuizSessionSummary | null {
  if (!storage || !key || availableQuestions.length === 0) return null;
  const saved = loadQuizSession(key, storage);
  if (!saved) return null;

  const restored = restoreDeckFromSession(saved, availableQuestions);
  if (!restored || restored.answersList.length === 0) {
    clearQuizSession(key, storage);
    return null;
  }

  return {
    answeredCount: restored.answersList.length,
    totalCount: restored.deck.length,
    resumeIndex: restored.resumeIndex,
    updatedAt: saved.updatedAt,
  };
}
