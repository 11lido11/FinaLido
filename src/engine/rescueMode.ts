import type { Question, Subject } from '../types/curriculum';
import type { StudentProgress } from '../types/progress';
import { getExamForSubject, type ExamEntry } from '../data/examSchedule';
import { getGroupForChildSubjectId } from '../data/subjectGroups';
import { fisherYatesShuffle, MASTERY_THRESHOLD } from './assessmentEngine';
import type { MistakeVaultMap } from './mistakeVault';
import { STORAGE_PREFIX, type StorageLike } from './storage';

export const RESCUE_WINDOW_HOURS = 48;
export const RESCUE_QUIZ_LIMIT = 15;
export const RESCUE_PROGRESS_STORAGE_KEY = `${STORAGE_PREFIX}rescue_progress`;

export type RescueWindowStatus = 'active' | 'inactive' | 'past' | 'none';

export interface RescueWindowState {
  exam: ExamEntry | null;
  status: RescueWindowStatus;
  /** Exact remaining hours until exam start (`null` if no valid exam). Can be <= 0 if past. */
  hoursRemaining: number | null;
  /** Ceiling integer hours for display when upcoming (minimum 1 when 0 < hours <= 1). */
  displayHours: number | null;
  /** True strictly when `0 < hoursRemaining <= RESCUE_WINDOW_HOURS`. */
  isActive: boolean;
}

export interface SubjectRescueProgress {
  step1Done: boolean;
  step2Done: boolean;
  step3Done: boolean;
  updatedAt: string;
}

export type RescueProgressMap = Record<string, SubjectRescueProgress>;

export interface RescueQuizBreakdown {
  mistakeCount: number;
  weakSkillCount: number;
  fillCount: number;
}

export interface RescueQuizResult {
  questions: Question[];
  breakdown: RescueQuizBreakdown;
}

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

/**
 * Resolves the linked exam for a subject ID, falling back to its parent subject group's
 * legacySubjectId (e.g. `math-1` -> `calculus`, `physics-heat` -> `physics`).
 */
export function getLinkedExamForSubject(
  subjectId: string,
  hiddenExamIds: readonly string[] = []
): ExamEntry | undefined {
  const direct = getExamForSubject(subjectId, hiddenExamIds);
  if (direct) return direct;
  const parentGroup = getGroupForChildSubjectId(subjectId);
  if (parentGroup) {
    return getExamForSubject(parentGroup.legacySubjectId, hiddenExamIds);
  }
  return undefined;
}

/**
 * Pure 48-hour auto-activation calculator.
 * Uses explicit ISO timestamps (`startIso` with `+02:00` offset) to avoid local timezone drift
 * and never crashes on missing/malformed dates.
 */
export function computeRescueWindowFromExam(
  exam: ExamEntry | undefined | null,
  nowMs: number = Date.now(),
  windowHours: number = RESCUE_WINDOW_HOURS
): RescueWindowState {
  if (!exam || !exam.startIso) {
    return {
      exam: null,
      status: 'none',
      hoursRemaining: null,
      displayHours: null,
      isActive: false,
    };
  }

  const startMs = Date.parse(exam.startIso);
  if (!Number.isFinite(startMs) || !Number.isFinite(nowMs)) {
    return {
      exam,
      status: 'none',
      hoursRemaining: null,
      displayHours: null,
      isActive: false,
    };
  }

  const hoursRemaining = (startMs - nowMs) / 3_600_000;
  if (hoursRemaining <= 0) {
    return {
      exam,
      status: 'past',
      hoursRemaining,
      displayHours: 0,
      isActive: false,
    };
  }

  const displayHours = Math.max(1, Math.ceil(hoursRemaining));
  if (hoursRemaining <= windowHours) {
    return {
      exam,
      status: 'active',
      hoursRemaining,
      displayHours,
      isActive: true,
    };
  }

  return {
    exam,
    status: 'inactive',
    hoursRemaining,
    displayHours,
    isActive: false,
  };
}

export function getRescueWindowState(
  subjectId: string,
  nowMs: number = Date.now(),
  hiddenExamIds: readonly string[] = []
): RescueWindowState {
  const exam = getLinkedExamForSubject(subjectId, hiddenExamIds);
  return computeRescueWindowFromExam(exam, nowMs);
}

/**
 * Formats singular/dual/plural hours cleanly for Arabic (`ar`) and English (`en`).
 */
export function formatRescueHoursLeft(hours: number, lang: 'ar' | 'en'): string {
  const safe = Math.max(1, Math.ceil(hours));
  if (lang === 'ar') {
    if (safe === 1) return 'باقي ساعة';
    if (safe === 2) return 'باقي ساعتين';
    if (safe <= 10) return `باقي ${safe} ساعات`;
    return `باقي ${safe} ساعة`;
  }
  return `${safe}h left`;
}

/**
 * Assembles up to `limit` (default 15) distinct targeted questions for a subject:
 * 1) Unresolved mistakes from this subject only (most recently missed first).
 * 2) Questions tied to weak / low-mastery skills (needsRemediation first, then lowest mastery),
 *    followed by unattempted skills.
 * 3) Random distinct questions from the remaining subject bank.
 */
export function buildRescueQuizQuestions(params: {
  subject: Subject;
  vault: MistakeVaultMap;
  progress: StudentProgress;
  limit?: number;
  rng?: () => number;
}): RescueQuizResult {
  const { subject, vault, progress, limit = RESCUE_QUIZ_LIMIT, rng = Math.random } = params;
  const bank = subject.questionBank;
  if (bank.length === 0 || limit <= 0) {
    return { questions: [], breakdown: { mistakeCount: 0, weakSkillCount: 0, fillCount: 0 } };
  }

  const targetCount = Math.min(limit, bank.length);
  const byId = new Map<string, Question>(bank.map((q) => [q.id, q]));
  const used = new Set<string>();
  const picked: Question[] = [];
  let mistakeCount = 0;
  let weakSkillCount = 0;
  let fillCount = 0;

  // Priority 1: Unresolved mistakes for this subject only (most recent first)
  const subjectMistakes = Object.values(vault)
    .filter((entry) => entry.subjectId === subject.id && byId.has(entry.questionId))
    .sort((a, b) => b.lastMissedAt.localeCompare(a.lastMissedAt));

  for (const entry of subjectMistakes) {
    if (picked.length >= targetCount) break;
    if (used.has(entry.questionId)) continue;
    const q = byId.get(entry.questionId);
    if (!q) continue;
    used.add(q.id);
    picked.push(q);
    mistakeCount += 1;
  }

  // Priority 2: Weak / low-mastery skills, then unattempted skills
  if (picked.length < targetCount) {
    const remaining = bank.filter((q) => !used.has(q.id));
    const remediationTier: Question[] = [];
    const lowMasteryTier: Array<{ q: Question; score: number }> = [];
    const unattemptedTier: Question[] = [];

    for (const q of remaining) {
      const metric = progress.skillMetrics[q.skillId];
      if (metric?.needsRemediation) {
        remediationTier.push(q);
      } else if (metric && metric.attempts > 0 && metric.masteryScore < MASTERY_THRESHOLD) {
        lowMasteryTier.push({ q, score: metric.masteryScore });
      } else if (!metric || metric.attempts === 0) {
        unattemptedTier.push(q);
      }
    }

    // Group low-mastery questions by masteryScore ascending, shuffling ties deterministically
    const scoreGroups = new Map<number, Question[]>();
    for (const item of lowMasteryTier) {
      const arr = scoreGroups.get(item.score) ?? [];
      arr.push(item.q);
      scoreGroups.set(item.score, arr);
    }
    const sortedScores = Array.from(scoreGroups.keys()).sort((a, b) => a - b);
    const orderedLowMastery = sortedScores.flatMap((score) =>
      fisherYatesShuffle(scoreGroups.get(score) ?? [], rng)
    );

    const priority2Pool = [
      ...fisherYatesShuffle(remediationTier, rng),
      ...orderedLowMastery,
      ...fisherYatesShuffle(unattemptedTier, rng),
    ];

    for (const q of priority2Pool) {
      if (picked.length >= targetCount) break;
      if (used.has(q.id)) continue;
      used.add(q.id);
      picked.push(q);
      weakSkillCount += 1;
    }
  }

  // Priority 3: Random distinct fill from the rest of the bank
  if (picked.length < targetCount) {
    const fillPool = fisherYatesShuffle(
      bank.filter((q) => !used.has(q.id)),
      rng
    );
    for (const q of fillPool) {
      if (picked.length >= targetCount) break;
      if (used.has(q.id)) continue;
      used.add(q.id);
      picked.push(q);
      fillCount += 1;
    }
  }

  return {
    questions: picked,
    breakdown: {
      mistakeCount,
      weakSkillCount,
      fillCount,
    },
  };
}

export function createEmptySubjectRescueProgress(): SubjectRescueProgress {
  return {
    step1Done: false,
    step2Done: false,
    step3Done: false,
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeSubjectRescueProgress(raw: unknown): SubjectRescueProgress | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Partial<SubjectRescueProgress>;
  return {
    step1Done: Boolean(obj.step1Done),
    step2Done: Boolean(obj.step2Done),
    step3Done: Boolean(obj.step3Done),
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

export function loadRescueProgress(
  storage: StorageLike | null = getBrowserStorage()
): RescueProgressMap {
  if (!storage) return {};
  try {
    const raw = storage.getItem(RESCUE_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      storage.removeItem(RESCUE_PROGRESS_STORAGE_KEY);
      return {};
    }
    const out: RescueProgressMap = {};
    for (const [subjectId, value] of Object.entries(parsed)) {
      const clean = sanitizeSubjectRescueProgress(value);
      if (clean && subjectId) {
        out[subjectId] = clean;
      }
    }
    return out;
  } catch {
    try {
      storage.removeItem(RESCUE_PROGRESS_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
    return {};
  }
}

export function getSubjectRescueProgress(
  subjectId: string,
  storage: StorageLike | null = getBrowserStorage()
): SubjectRescueProgress {
  const all = loadRescueProgress(storage);
  return all[subjectId] ?? createEmptySubjectRescueProgress();
}

export function saveSubjectRescueProgress(
  subjectId: string,
  patch: Partial<Pick<SubjectRescueProgress, 'step1Done' | 'step2Done' | 'step3Done'>>,
  storage: StorageLike | null = getBrowserStorage()
): SubjectRescueProgress {
  const current = getSubjectRescueProgress(subjectId, storage);
  const next: SubjectRescueProgress = {
    step1Done: patch.step1Done ?? current.step1Done,
    step2Done: patch.step2Done ?? current.step2Done,
    step3Done: patch.step3Done ?? current.step3Done,
    updatedAt: new Date().toISOString(),
  };
  if (storage && subjectId) {
    try {
      const all = loadRescueProgress(storage);
      all[subjectId] = next;
      storage.setItem(RESCUE_PROGRESS_STORAGE_KEY, JSON.stringify(all));
    } catch {
      // Ignore quota / privacy errors
    }
  }
  return next;
}

export function resetSubjectRescueProgress(
  subjectId: string,
  storage: StorageLike | null = getBrowserStorage()
): SubjectRescueProgress {
  const empty = createEmptySubjectRescueProgress();
  if (storage && subjectId) {
    try {
      const all = loadRescueProgress(storage);
      if (subjectId in all) {
        delete all[subjectId];
        if (Object.keys(all).length === 0) {
          storage.removeItem(RESCUE_PROGRESS_STORAGE_KEY);
        } else {
          storage.setItem(RESCUE_PROGRESS_STORAGE_KEY, JSON.stringify(all));
        }
      }
    } catch {
      // Ignore storage errors
    }
  }
  return empty;
}
