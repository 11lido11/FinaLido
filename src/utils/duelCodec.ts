import type { Question, Subject } from '../types/curriculum';
import type { QuizAnswerRecord } from '../types/progress';

export const DUEL_VERSION = 1;
export const DUEL_MAX_QUESTIONS = 25;
export const DUEL_SAMPLE_SIZE = 20;
export const DUEL_NAME_MAX_LEN = 24;
export const DUEL_NAME_STORAGE_KEY = 'finalido_v1_duel_name';

export interface DuelPayload {
  /** Schema version */
  v: 1;
  /** Subject ID */
  s: string;
  /** Challenger display name (sanitized, <= 24 chars) */
  n: string;
  /** Challenger integer score (0..q.length) */
  sc: number;
  /** Challenger elapsed seconds (>= 0 integer) */
  t: number;
  /** Exact ordered list of question IDs (1..25) */
  q: string[];
  /** Optional compact per-question result string ('1' correct, '0' wrong, length === q.length) */
  r?: string;
}

export type DuelOutcome = 'win' | 'loss' | 'draw';

export type DuelDecodeResult =
  | { ok: true; payload: DuelPayload }
  | { ok: false; reason: 'empty' | 'malformed' | 'version' | 'invalid' };

export type DuelResolveResult =
  | { ok: true; subject: Subject; questions: Question[] }
  | { ok: false; reason: 'subject_missing' | 'questions_missing'; missingCount: number; totalCount: number };

const BASE64URL_SAFE_RE = /^[A-Za-z0-9_-]+$/;
const RESULTS_BITMASK_RE = /^[01]+$/;

/**
 * Strips control characters, collapses internal whitespace, and caps display name length.
 */
export function sanitizeDuelName(raw: string, fallback = 'Student'): string {
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, DUEL_NAME_MAX_LEN)
    .trim();
  return cleaned || fallback;
}

/**
 * UTF-8 safe bytes -> Base64URL string (handles Arabic and emoji safely).
 */
function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

/**
 * Base64URL string -> UTF-8 safe bytes. Throws on invalid base64.
 */
function base64UrlToBytes(input: string): Uint8Array {
  if (!input || !BASE64URL_SAFE_RE.test(input)) {
    throw new Error('Invalid base64url characters');
  }
  const padded = input
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(input.length / 4) * 4, '=');

  if (typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

export function validateDuelPayload(raw: unknown): DuelDecodeResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, reason: 'invalid' };
  }
  const obj = raw as Record<string, unknown>;

  if (obj.v !== DUEL_VERSION) {
    return { ok: false, reason: 'version' };
  }

  if (typeof obj.s !== 'string' || !obj.s.trim() || obj.s.length > 80) {
    return { ok: false, reason: 'invalid' };
  }
  const s = obj.s.trim();

  if (typeof obj.n !== 'string') {
    return { ok: false, reason: 'invalid' };
  }
  const n = sanitizeDuelName(obj.n, '');
  if (!n) {
    return { ok: false, reason: 'invalid' };
  }

  if (!Array.isArray(obj.q) || obj.q.length === 0 || obj.q.length > DUEL_MAX_QUESTIONS) {
    return { ok: false, reason: 'invalid' };
  }
  const q: string[] = [];
  const seen = new Set<string>();
  for (const item of obj.q) {
    if (typeof item !== 'string' || !item.trim() || item.length > 100) {
      return { ok: false, reason: 'invalid' };
    }
    const id = item.trim();
    if (seen.has(id)) {
      return { ok: false, reason: 'invalid' };
    }
    seen.add(id);
    q.push(id);
  }

  if (
    typeof obj.sc !== 'number' ||
    !Number.isInteger(obj.sc) ||
    obj.sc < 0 ||
    obj.sc > q.length
  ) {
    return { ok: false, reason: 'invalid' };
  }

  if (
    typeof obj.t !== 'number' ||
    !Number.isInteger(obj.t) ||
    obj.t < 0 ||
    obj.t > 86_400
  ) {
    return { ok: false, reason: 'invalid' };
  }

  let r: string | undefined;
  if (obj.r !== undefined) {
    if (
      typeof obj.r !== 'string' ||
      obj.r.length !== q.length ||
      !RESULTS_BITMASK_RE.test(obj.r)
    ) {
      return { ok: false, reason: 'invalid' };
    }
    r = obj.r;
  }

  // Strip any unexpected fields strictly
  const clean: DuelPayload = r !== undefined
    ? { v: DUEL_VERSION, s, n, sc: obj.sc, t: obj.t, q, r }
    : { v: DUEL_VERSION, s, n, sc: obj.sc, t: obj.t, q };

  return { ok: true, payload: clean };
}

export function encodeDuelPayload(payload: DuelPayload): string {
  const checked = validateDuelPayload(payload);
  if (!checked.ok) {
    throw new Error(`Cannot encode invalid duel payload (${checked.reason})`);
  }
  const json = JSON.stringify(checked.payload);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeDuelPayload(encoded: string): DuelDecodeResult {
  const trimmed = (encoded ?? '').trim();
  if (!trimmed) {
    return { ok: false, reason: 'empty' };
  }
  try {
    const bytes = base64UrlToBytes(trimmed);
    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const parsed: unknown = JSON.parse(json);
    return validateDuelPayload(parsed);
  } catch {
    return { ok: false, reason: 'malformed' };
  }
}

/**
 * Prepares a compact DuelPayload from a finished quiz attempt.
 * If the attempt has more than 25 questions, selects the first 20 unique questions
 * and recomputes score + result bits strictly for those 20 so the URL stays reliable.
 */
export function prepareDuelPayloadFromAttempt(params: {
  subjectId: string;
  name: string;
  answers: readonly QuizAnswerRecord[];
  elapsedSeconds: number;
  fallbackName?: string;
}): { payload: DuelPayload; trimmedFrom: number | null } {
  const { subjectId, name, answers, elapsedSeconds, fallbackName = 'Student' } = params;

  const unique: QuizAnswerRecord[] = [];
  const seen = new Set<string>();
  for (const a of answers) {
    if (!a.questionId || seen.has(a.questionId)) continue;
    seen.add(a.questionId);
    unique.push(a);
  }

  const trimmedFrom = unique.length > DUEL_MAX_QUESTIONS ? unique.length : null;
  const selected = trimmedFrom !== null ? unique.slice(0, DUEL_SAMPLE_SIZE) : unique;

  const q = selected.map((a) => a.questionId);
  const r = selected.map((a) => (a.isCorrect ? '1' : '0')).join('');
  const sc = selected.reduce((sum, a) => sum + (a.isCorrect ? 1 : 0), 0);
  const t = Math.max(0, Math.min(86_400, Math.round(elapsedSeconds)));

  return {
    payload: {
      v: DUEL_VERSION,
      s: subjectId.trim(),
      n: sanitizeDuelName(name, fallbackName),
      sc,
      t,
      q,
      r,
    },
    trimmedFrom,
  };
}

/**
 * Verifies subjectId and every questionId in a decoded payload against the live registry.
 */
export function resolveDuelQuestions(
  payload: DuelPayload,
  subjects: readonly Subject[]
): DuelResolveResult {
  const subject = subjects.find((item) => item.id === payload.s);
  if (!subject) {
    return {
      ok: false,
      reason: 'subject_missing',
      missingCount: payload.q.length,
      totalCount: payload.q.length,
    };
  }

  const byId = new Map<string, Question>(subject.questionBank.map((q) => [q.id, q]));
  const questions: Question[] = [];
  let missingCount = 0;

  for (const qid of payload.q) {
    const found = byId.get(qid);
    if (!found) {
      missingCount += 1;
    } else {
      questions.push(found);
    }
  }

  if (missingCount > 0 || questions.length === 0) {
    return {
      ok: false,
      reason: 'questions_missing',
      missingCount,
      totalCount: payload.q.length,
    };
  }

  return { ok: true, subject, questions };
}

/**
 * Pure head-to-head winner logic:
 * 1) Higher score wins.
 * 2) Equal score -> faster elapsed time wins.
 * 3) Equal score & time -> draw.
 */
export function computeDuelOutcome(params: {
  playerScore: number;
  playerTimeSeconds: number;
  challengerScore: number;
  challengerTimeSeconds: number;
}): DuelOutcome {
  if (params.playerScore > params.challengerScore) return 'win';
  if (params.playerScore < params.challengerScore) return 'loss';
  if (params.playerTimeSeconds < params.challengerTimeSeconds) return 'win';
  if (params.playerTimeSeconds > params.challengerTimeSeconds) return 'loss';
  return 'draw';
}

export function formatDuelClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Builds a Cloudflare-safe hash URL so shared Duel links never 404 on static hosting.
 */
export function buildDuelShareUrl(encoded: string): string {
  const hash = `#/duel/${encoded}`;
  if (typeof window === 'undefined') return hash;
  return `${window.location.origin}${window.location.pathname}${hash}`;
}

export function loadDuelPlayerName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(DUEL_NAME_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveDuelPlayerName(name: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = name
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, DUEL_NAME_MAX_LEN);
    if (clean) {
      window.localStorage.setItem(DUEL_NAME_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(DUEL_NAME_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
