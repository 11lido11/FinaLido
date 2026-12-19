export const MISTAKE_VAULT_KEY = 'finalido_v1_mistakes';
export const MISTAKE_GRADUATE_STREAK = 2;

export interface MistakeEntry {
  questionId: string;
  subjectId: string;
  skillId: string;
  wrongCount: number;
  consecutiveCorrectAfterMiss: number;
  lastWrongAnswer: string;
  lastMissedAt: string;
}

export type MistakeVaultMap = Record<string, MistakeEntry>;

export interface MistakeUpdateResult {
  vault: MistakeVaultMap;
  added: boolean;
  graduated: boolean;
}

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadMistakeVault(): MistakeVaultMap {
  const storage = getStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(MISTAKE_VAULT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: MistakeVaultMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === 'object') {
        const entry = v as Partial<MistakeEntry>;
        if (typeof entry.questionId === 'string' && typeof entry.subjectId === 'string') {
          clean[k] = {
            questionId: entry.questionId,
            subjectId: entry.subjectId,
            skillId: typeof entry.skillId === 'string' ? entry.skillId : '',
            wrongCount:
              typeof entry.wrongCount === 'number' && Number.isFinite(entry.wrongCount)
                ? Math.max(1, Math.floor(entry.wrongCount))
                : 1,
            consecutiveCorrectAfterMiss:
              typeof entry.consecutiveCorrectAfterMiss === 'number' &&
              Number.isFinite(entry.consecutiveCorrectAfterMiss)
                ? Math.max(0, Math.floor(entry.consecutiveCorrectAfterMiss))
                : 0,
            lastWrongAnswer: typeof entry.lastWrongAnswer === 'string' ? entry.lastWrongAnswer : '',
            lastMissedAt:
              typeof entry.lastMissedAt === 'string'
                ? entry.lastMissedAt
                : new Date().toISOString(),
          };
        }
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveMistakeVault(vault: MistakeVaultMap): MistakeVaultMap {
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(MISTAKE_VAULT_KEY, JSON.stringify(vault));
    } catch {
      // Ignore quota or private-mode errors safely
    }
  }
  return vault;
}

/**
 * Pure update logic for Mistake Vault:
 * - Wrong answer adds/updates entry and resets consecutiveCorrectAfterMiss = 0
 * - Correct answer on a vaulted question increments consecutiveCorrectAfterMiss;
 *   at >= 2 it graduates (is removed) from the vault.
 */
export function applyMistakeVaultUpdate(
  vault: MistakeVaultMap,
  payload: {
    questionId: string;
    subjectId: string;
    skillId: string;
    isCorrect: boolean;
    userAnswer: string;
  },
  now: Date = new Date()
): MistakeUpdateResult {
  const existing = vault[payload.questionId];

  if (!payload.isCorrect) {
    const nextEntry: MistakeEntry = {
      questionId: payload.questionId,
      subjectId: payload.subjectId,
      skillId: payload.skillId,
      wrongCount: existing ? existing.wrongCount + 1 : 1,
      consecutiveCorrectAfterMiss: 0,
      lastWrongAnswer: payload.userAnswer,
      lastMissedAt: now.toISOString(),
    };
    return {
      vault: { ...vault, [payload.questionId]: nextEntry },
      added: !existing,
      graduated: false,
    };
  }

  // Correct answer: only relevant if question is currently inside the vault
  if (!existing) {
    return { vault, added: false, graduated: false };
  }

  const nextStreak = existing.consecutiveCorrectAfterMiss + 1;
  if (nextStreak >= MISTAKE_GRADUATE_STREAK) {
    const nextVault = { ...vault };
    delete nextVault[payload.questionId];
    return {
      vault: nextVault,
      added: false,
      graduated: true,
    };
  }

  return {
    vault: {
      ...vault,
      [payload.questionId]: {
        ...existing,
        consecutiveCorrectAfterMiss: nextStreak,
      },
    },
    added: false,
    graduated: false,
  };
}

export function clearMistakeVaultStorage(): MistakeVaultMap {
  return saveMistakeVault({});
}
