import type { DifficultyLevel, Question, QuestionOption, Subject } from '../types/curriculum';
import type {
  QuizAnswerRecord,
  QuizSessionRecord,
  SkillProgress,
  StudentProgress,
} from '../types/progress';
import { touchStudyDate } from './storage';

export interface ShuffledQuestion extends Question {
  shuffledOptions?: QuestionOption[];
}

export type QuestionOrder = 'random' | 'leveled';
export type DifficultyFilter = 'all' | DifficultyLevel;

/** Section filter value: `ALL_SECTIONS` keeps every question, otherwise an exact `question.section`. */
export const ALL_SECTIONS = 'all';
export type SectionFilter = string;

export interface SectionOption {
  id: string;
  count: number;
}

export interface QuizSelectionConfig {
  mode: 'subject' | 'lesson' | 'skill' | 'weak' | 'remediation';
  subjectId?: string;
  lessonId?: string;
  skillId?: string;
  limit?: number;
  order?: QuestionOrder;
  difficultyFilter?: DifficultyFilter;
  sectionFilter?: SectionFilter;
}

export interface AnswerOutcome {
  isCorrect: boolean;
  updatedProgress: StudentProgress;
  updatedMetric: SkillProgress;
  triggeredRemediation: boolean;
  clearedRemediation: boolean;
}

export const FAILURE_TRIGGER_THRESHOLD = 2;
export const MASTERY_THRESHOLD = 80;

/**
 * Pure Fisher-Yates shuffle returning a new array without mutating the input.
 * Accepts an optional RNG for deterministic unit testing.
 */
export function fisherYatesShuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

/**
 * Shuffles question order AND shuffles each MCQ question's options while preserving
 * each option's original `id` so grading against `correctAnswer` stays exact.
 */
export function shuffleQuizQuestions(
  questions: readonly Question[],
  rng: () => number = Math.random
): ShuffledQuestion[] {
  return fisherYatesShuffle(questions, rng).map((q) => {
    if (q.type === 'mcq' && q.options && q.options.length > 0) {
      return {
        ...q,
        shuffledOptions: fisherYatesShuffle(q.options, rng),
      };
    }
    return { ...q };
  });
}

export function hasDifficultyMetadata(questions: readonly Question[]): boolean {
  return questions.some(
    (q) => q.difficulty === 'easy' || q.difficulty === 'medium' || q.difficulty === 'hard'
  );
}

export function filterQuestionsByDifficulty<T extends Question>(
  questions: readonly T[],
  filter: DifficultyFilter = 'all'
): T[] {
  if (filter === 'all') return questions.slice();
  return questions.filter((q) => q.difficulty === filter);
}

/**
 * Keeps only questions whose `section` equals the requested one.
 * `ALL_SECTIONS` (or an empty value) keeps everything, including questions with no section.
 */
export function filterQuestionsBySection<T extends Question>(
  questions: readonly T[],
  section: SectionFilter = ALL_SECTIONS
): T[] {
  if (!section || section === ALL_SECTIONS) return questions.slice();
  return questions.filter((q) => q.section === section);
}

/** Unique, non-empty `section` values in first-appearance order. */
export function listQuestionSections(questions: readonly Question[]): string[] {
  const seen = new Set<string>();
  for (const q of questions) {
    if (q.section) seen.add(q.section);
  }
  return Array.from(seen);
}

/**
 * Builds the section picker options: the unique sections found in `scope`
 * (so the list stays stable), each with how many of `pool` questions belong to it.
 * `pool` is normally `scope` after other filters (e.g. difficulty), so a count can be 0.
 * `order` optionally fixes the chip order (ids not listed keep first-appearance order, after the listed ones).
 */
export function getSectionOptions(
  scope: readonly Question[],
  pool: readonly Question[] = scope,
  order: readonly string[] = []
): SectionOption[] {
  // `scope` may already be shuffled, so a canonical `order` (e.g. question-bank order) keeps chips stable.
  const rank = (id: string) => {
    const i = order.indexOf(id);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  return listQuestionSections(scope)
    .map((id, index) => ({ id, index }))
    .sort((a, b) => rank(a.id) - rank(b.id) || a.index - b.index)
    .map(({ id }) => ({
      id,
      count: pool.reduce((n, q) => (q.section === id ? n + 1 : n), 0),
    }));
}

/**
 * Orders questions either randomly or leveled (easy -> medium -> hard -> unspecified),
 * shuffling both question order inside each level and each MCQ's options.
 */
export function orderQuizQuestions(
  questions: readonly Question[],
  order: QuestionOrder = 'random',
  rng: () => number = Math.random
): ShuffledQuestion[] {
  if (order === 'random') {
    return shuffleQuizQuestions(questions, rng);
  }
  const easy = questions.filter((q) => q.difficulty === 'easy');
  const medium = questions.filter((q) => q.difficulty === 'medium');
  const hard = questions.filter((q) => q.difficulty === 'hard');
  const rest = questions.filter(
    (q) => q.difficulty !== 'easy' && q.difficulty !== 'medium' && q.difficulty !== 'hard'
  );
  return [
    ...shuffleQuizQuestions(easy, rng),
    ...shuffleQuizQuestions(medium, rng),
    ...shuffleQuizQuestions(hard, rng),
    ...shuffleQuizQuestions(rest, rng),
  ];
}

export function normalizeShortAnswer(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function stripOuterParentheses(value: string): string {
  let s = value.trim();
  while (s.length >= 2 && s.startsWith('(') && s.endsWith(')')) {
    let depth = 0;
    let wrapsEntire = true;
    for (let i = 0; i < s.length - 1; i += 1) {
      if (s[i] === '(') depth += 1;
      else if (s[i] === ')') depth -= 1;
      if (depth === 0) {
        wrapsEntire = false;
        break;
      }
    }
    if (!wrapsEntire) break;
    s = s.slice(1, -1).trim();
  }
  return s;
}

/**
 * Normalizes True/False answers across booleans and common text representations.
 */
export function normalizeBooleanAnswer(value: string | boolean): 'true' | 'false' | null {
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  const cleaned = stripOuterParentheses(normalizeShortAnswer(value));
  if (cleaned === 'true' || cleaned === 't') return 'true';
  if (cleaned === 'false' || cleaned === 'f') return 'false';
  return null;
}

function isBinaryLikeString(s: string): boolean {
  // Multi-digit string consisting solely of 0/1 with a leading zero (e.g. "0010", "01011")
  // must NOT be coerced to a decimal number so leading-zero bit patterns stay exact.
  return /^0[01]+$/.test(s);
}

function parseStrictDecimal(s: string): number | null {
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) return null;
  if (isBinaryLikeString(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function matchesShortAlternative(expectedAlt: string, actual: string): boolean {
  const cleanExp = stripOuterParentheses(normalizeShortAnswer(expectedAlt));
  const cleanAct = stripOuterParentheses(normalizeShortAnswer(actual));
  if (!cleanExp || !cleanAct) return false;

  // 1. Exact normalized match
  if (cleanExp === cleanAct) return true;

  // 2. Harmless unit spacing (e.g. "5 cm" === "5cm", "16 bits" === "16bits")
  const compactUnitExp = cleanExp.replace(/^([+-]?(?:\d+\.?\d*|\.\d+))\s+([a-z%]+)$/, '$1$2');
  const compactUnitAct = cleanAct.replace(/^([+-]?(?:\d+\.?\d*|\.\d+))\s+([a-z%]+)$/, '$1$2');
  if (compactUnitExp === compactUnitAct) return true;

  // 3. Decimal numeric equivalence (e.g. ".5" === "0.5", "10.0" === "10", "+2" === "2")
  // Guarded so binary strings like "0101" vs "101" are NEVER mistakenly conflated.
  const expNum = parseStrictDecimal(cleanExp);
  const actNum = parseStrictDecimal(cleanAct);
  if (expNum !== null && actNum !== null) {
    // Only compare numerically if neither side is a multi-digit zero-padded bitstring
    if (Math.abs(expNum - actNum) < 1e-9) {
      return true;
    }
  }

  return false;
}

export function gradeQuestionAnswer(question: Question, userAnswer: string | boolean): boolean {
  if (question.type === 'short') {
    if (typeof userAnswer !== 'string') return false;
    const expectedRaw = normalizeShortAnswer(question.correctAnswer);
    if (!userAnswer.trim()) return false;
    // Support alternative pipe-separated acceptable answers, e.g. "10 | 10.0"
    const alternatives = expectedRaw.split('|').map((s) => s.trim()).filter(Boolean);
    return alternatives.some((alt) => matchesShortAlternative(alt, userAnswer));
  }
  if (question.type === 'tf') {
    const normUser = normalizeBooleanAnswer(userAnswer);
    const normCorrect = normalizeBooleanAnswer(question.correctAnswer as string | boolean);
    if (normUser === null || normCorrect === null) return false;
    return normUser === normCorrect;
  }
  // MCQ strictly matches preserved stable option ID (case-insensitive trim safe)
  if (typeof userAnswer !== 'string') return false;
  return userAnswer.trim().toLowerCase() === String(question.correctAnswer).trim().toLowerCase();
}

export function calculateMasteryScore(
  attempts: number,
  correct: number,
  consecutiveCorrect: number,
  needsRemediation: boolean
): number {
  if (attempts <= 0) return 0;
  const accuracy = (correct / attempts) * 100;
  const streakBonus = Math.min(10, consecutiveCorrect * 3);
  const raw = Math.round(accuracy + streakBonus);
  if (needsRemediation) {
    return Math.min(59, Math.max(0, raw));
  }
  return Math.min(100, Math.max(0, raw));
}

export function createInitialSkillMetric(skillId: string, subjectId: string): SkillProgress {
  return {
    skillId,
    subjectId,
    attempts: 0,
    correct: 0,
    consecutiveWrong: 0,
    consecutiveCorrect: 0,
    totalWrong: 0,
    masteryScore: 0,
    needsRemediation: false,
    remediationAlertShown: false,
    lastReviewed: new Date().toISOString(),
  };
}

/**
 * Applies the exact rule-based assessment & interactive failure trigger:
 * - Same skillId wrong twice consecutively (`consecutiveWrong >= 2`) activates `needsRemediation`,
 *   and flags `triggeredRemediation = true` STRICTLY ONCE per skill (`!remediationAlertShown`).
 * - Two consecutive correct answers (or completing remediation) clears `needsRemediation`
 *   while preserving `remediationAlertShown` so the automatic popup does not repeat.
 */
export function recordSkillAnswer(
  progress: StudentProgress,
  subjectId: string,
  skillId: string,
  isCorrect: boolean,
  now: Date = new Date()
): {
  updatedProgress: StudentProgress;
  updatedMetric: SkillProgress;
  triggeredRemediation: boolean;
  clearedRemediation: boolean;
} {
  const existing = progress.skillMetrics[skillId] ?? createInitialSkillMetric(skillId, subjectId);

  const attempts = existing.attempts + 1;
  const correct = existing.correct + (isCorrect ? 1 : 0);
  const totalWrong = existing.totalWrong + (isCorrect ? 0 : 1);
  const consecutiveWrong = isCorrect ? 0 : existing.consecutiveWrong + 1;
  const consecutiveCorrect = isCorrect ? existing.consecutiveCorrect + 1 : 0;

  let needsRemediation = existing.needsRemediation;
  const alreadyAlerted = Boolean(existing.remediationAlertShown);
  let remediationAlertShown = alreadyAlerted;
  let remediationAlertShownAt = existing.remediationAlertShownAt;
  let triggeredRemediation = false;
  let clearedRemediation = false;

  if (!isCorrect && consecutiveWrong >= FAILURE_TRIGGER_THRESHOLD) {
    needsRemediation = true;
    if (!alreadyAlerted) {
      triggeredRemediation = true;
      remediationAlertShown = true;
      remediationAlertShownAt = now.toISOString();
    }
  } else if (isCorrect && existing.needsRemediation && consecutiveCorrect >= 2) {
    needsRemediation = false;
    clearedRemediation = true;
  }

  const masteryScore = calculateMasteryScore(
    attempts,
    correct,
    consecutiveCorrect,
    needsRemediation
  );

  const updatedMetric: SkillProgress = {
    skillId,
    subjectId: existing.subjectId || subjectId,
    attempts,
    correct,
    consecutiveWrong,
    consecutiveCorrect,
    totalWrong,
    masteryScore,
    needsRemediation,
    remediationAlertShown,
    remediationAlertShownAt,
    remediationCompletedAt: clearedRemediation
      ? now.toISOString()
      : existing.remediationCompletedAt,
    lastReviewed: now.toISOString(),
  };

  const withDate = touchStudyDate(progress, now);
  const updatedProgress: StudentProgress = {
    ...withDate,
    skillMetrics: {
      ...withDate.skillMetrics,
      [skillId]: updatedMetric,
    },
  };

  return {
    updatedProgress,
    updatedMetric,
    triggeredRemediation,
    clearedRemediation,
  };
}

export function evaluateAndRecordAnswer(
  progress: StudentProgress,
  subjectId: string,
  question: Question,
  userAnswer: string,
  now: Date = new Date()
): AnswerOutcome {
  const isCorrect = gradeQuestionAnswer(question, userAnswer);
  const result = recordSkillAnswer(progress, subjectId, question.skillId, isCorrect, now);
  return {
    isCorrect,
    ...result,
  };
}

export function markSkillRemediationReviewed(
  progress: StudentProgress,
  subjectId: string,
  skillId: string,
  now: Date = new Date()
): StudentProgress {
  const existing = progress.skillMetrics[skillId] ?? createInitialSkillMetric(skillId, subjectId);
  const updatedMetric: SkillProgress = {
    ...existing,
    needsRemediation: false,
    consecutiveWrong: 0,
    remediationAlertShown: existing.remediationAlertShown,
    remediationAlertShownAt: existing.remediationAlertShownAt,
    remediationCompletedAt: now.toISOString(),
    masteryScore: Math.max(existing.masteryScore, 50),
    lastReviewed: now.toISOString(),
  };

  return {
    ...progress,
    skillMetrics: {
      ...progress.skillMetrics,
      [skillId]: updatedMetric,
    },
  };
}

export function appendQuizSession(
  progress: StudentProgress,
  params: {
    subjectId: string;
    mode: QuizSessionRecord['mode'];
    label: string;
    answers: QuizAnswerRecord[];
    now?: Date;
  }
): StudentProgress {
  const now = params.now ?? new Date();
  const total = params.answers.length;
  const correct = params.answers.filter((a) => a.isCorrect).length;
  const scorePercent = total > 0 ? Math.round((correct / total) * 100) : 0;
  const skillIds = Array.from(new Set(params.answers.map((a) => a.skillId)));

  const session: QuizSessionRecord = {
    id: `quiz_${now.getTime()}_${Math.random().toString(36).slice(2, 7)}`,
    subjectId: params.subjectId,
    mode: params.mode,
    label: params.label,
    completedAt: now.toISOString(),
    total,
    correct,
    scorePercent,
    skillIds,
    answers: params.answers,
  };

  const withDate = touchStudyDate(progress, now);
  return {
    ...withDate,
    quizHistory: [session, ...withDate.quizHistory].slice(0, 60),
  };
}

export function getSkillStatus(metric?: SkillProgress): 'mastered' | 'needs_review' | 'in_progress' | 'new' {
  if (!metric || metric.attempts === 0) return 'new';
  if (metric.needsRemediation) return 'needs_review';
  if (metric.masteryScore >= MASTERY_THRESHOLD && metric.attempts >= 1) return 'mastered';
  return 'in_progress';
}

export function getWeakSkillIds(progress: StudentProgress): string[] {
  return Object.values(progress.skillMetrics)
    .filter((m) => m.needsRemediation)
    .sort((a, b) => b.consecutiveWrong - a.consecutiveWrong || a.masteryScore - b.masteryScore)
    .map((m) => m.skillId);
}

export function selectQuizQuestions(
  subjects: readonly Subject[],
  progress: StudentProgress,
  config: QuizSelectionConfig,
  rng: () => number = Math.random
): { subjectId: string; questions: ShuffledQuestion[] } {
  const targetSubjects = config.subjectId
    ? subjects.filter((s) => s.id === config.subjectId)
    : subjects;

  let pool: { subjectId: string; question: Question }[] = [];

  for (const subject of targetSubjects) {
    for (const q of subject.questionBank) {
      pool.push({ subjectId: subject.id, question: q });
    }
  }

  if (config.mode === 'lesson' && config.lessonId) {
    const subject = targetSubjects[0];
    const lesson = subject?.modules
      .flatMap((m) => m.lessons)
      .find((l) => l.id === config.lessonId);
    const idSet = new Set(lesson?.questionIds ?? []);
    pool = pool.filter(
      (entry) =>
        entry.question.lessonId === config.lessonId || idSet.has(entry.question.id)
    );
  } else if ((config.mode === 'skill' || config.mode === 'remediation') && config.skillId) {
    pool = pool.filter((entry) => entry.question.skillId === config.skillId);
  } else if (config.mode === 'weak') {
    const weakSet = new Set(getWeakSkillIds(progress));
    pool = pool.filter((entry) => weakSet.has(entry.question.skillId));
  }

  if (config.difficultyFilter && config.difficultyFilter !== 'all') {
    pool = pool.filter((entry) => entry.question.difficulty === config.difficultyFilter);
  }

  if (config.sectionFilter && config.sectionFilter !== ALL_SECTIONS) {
    pool = pool.filter((entry) => entry.question.section === config.sectionFilter);
  }

  const limit = config.limit ?? (config.mode === 'remediation' ? 3 : pool.length);
  const shuffled = orderQuizQuestions(
    pool.map((p) => p.question),
    config.order ?? 'random',
    rng
  ).slice(0, Math.max(0, limit));

  const primarySubjectId =
    config.subjectId ??
    (shuffled.length > 0
      ? pool.find((p) => p.question.id === shuffled[0].id)?.subjectId ?? ''
      : '');

  return {
    subjectId: primarySubjectId,
    questions: shuffled,
  };
}

export interface SessionSkillBreakdown {
  skillId: string;
  total: number;
  correct: number;
  accuracy: number;
  triggered: boolean;
}

export function summarizeSessionBySkill(
  answers: readonly QuizAnswerRecord[],
  progress: StudentProgress
): SessionSkillBreakdown[] {
  const map = new Map<string, { total: number; correct: number }>();
  for (const a of answers) {
    const cur = map.get(a.skillId) ?? { total: 0, correct: 0 };
    cur.total += 1;
    if (a.isCorrect) cur.correct += 1;
    map.set(a.skillId, cur);
  }

  return Array.from(map.entries()).map(([skillId, stats]) => ({
    skillId,
    total: stats.total,
    correct: stats.correct,
    accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    triggered: Boolean(progress.skillMetrics[skillId]?.needsRemediation),
  }));
}
