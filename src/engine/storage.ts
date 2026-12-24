import type {
  ExportedProgressBundle,
  LastLessonRef,
  StudentProgress,
  StudyMode,
  UILanguage,
} from '../types/progress';
import { lessonKey } from '../types/progress';

export const STORAGE_PREFIX = 'finalido_v1_';
export const PROGRESS_STORAGE_KEY = `${STORAGE_PREFIX}progress`;
export const SCHEMA_VERSION = 1;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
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

export function getTodayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyProgress(): StudentProgress {
  return {
    version: SCHEMA_VERSION,
    completedLessonIds: [],
    bookmarkedLessonIds: [],
    skillMetrics: {},
    quizHistory: [],
    lastLesson: null,
    studyDates: [],
    preferences: {
      studyMode: 'course',
      language: 'bilingual',
      soundEnabled: true,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function sanitizeProgress(raw: unknown): StudentProgress {
  const base = createEmptyProgress();
  if (!raw || typeof raw !== 'object') return base;

  const obj = raw as Partial<StudentProgress>;

  const completedLessonIds = Array.isArray(obj.completedLessonIds)
    ? Array.from(new Set(obj.completedLessonIds.filter((v): v is string => typeof v === 'string')))
    : [];

  const bookmarkedLessonIds = Array.isArray(obj.bookmarkedLessonIds)
    ? Array.from(new Set(obj.bookmarkedLessonIds.filter((v): v is string => typeof v === 'string')))
    : [];

  const skillMetrics: StudentProgress['skillMetrics'] = {};
  if (obj.skillMetrics && typeof obj.skillMetrics === 'object') {
    for (const [k, v] of Object.entries(obj.skillMetrics)) {
      if (v && typeof v === 'object') {
        const m = v as Partial<StudentProgress['skillMetrics'][string]>;
        skillMetrics[k] = {
          skillId: typeof m.skillId === 'string' ? m.skillId : k,
          subjectId: typeof m.subjectId === 'string' ? m.subjectId : '',
          attempts: typeof m.attempts === 'number' && Number.isFinite(m.attempts) ? Math.max(0, m.attempts) : 0,
          correct: typeof m.correct === 'number' && Number.isFinite(m.correct) ? Math.max(0, m.correct) : 0,
          consecutiveWrong:
            typeof m.consecutiveWrong === 'number' && Number.isFinite(m.consecutiveWrong)
              ? Math.max(0, m.consecutiveWrong)
              : 0,
          consecutiveCorrect:
            typeof m.consecutiveCorrect === 'number' && Number.isFinite(m.consecutiveCorrect)
              ? Math.max(0, m.consecutiveCorrect)
              : 0,
          totalWrong:
            typeof m.totalWrong === 'number' && Number.isFinite(m.totalWrong) ? Math.max(0, m.totalWrong) : 0,
          masteryScore:
            typeof m.masteryScore === 'number' && Number.isFinite(m.masteryScore)
              ? Math.min(100, Math.max(0, Math.round(m.masteryScore)))
              : 0,
          needsRemediation: Boolean(m.needsRemediation),
          remediationAlertShown: Boolean(m.remediationAlertShown),
          remediationAlertShownAt:
            typeof m.remediationAlertShownAt === 'string' ? m.remediationAlertShownAt : undefined,
          remediationCompletedAt:
            typeof m.remediationCompletedAt === 'string' ? m.remediationCompletedAt : undefined,
          lastReviewed: typeof m.lastReviewed === 'string' ? m.lastReviewed : new Date().toISOString(),
        };
      }
    }
  }

  const quizHistory = Array.isArray(obj.quizHistory)
    ? obj.quizHistory
        .filter((q): q is StudentProgress['quizHistory'][number] => {
          return (
            Boolean(q) &&
            typeof q === 'object' &&
            typeof q.id === 'string' &&
            typeof q.subjectId === 'string' &&
            typeof q.total === 'number' &&
            typeof q.correct === 'number'
          );
        })
        .slice(0, 60)
    : [];

  const studyDates = Array.isArray(obj.studyDates)
    ? Array.from(new Set(obj.studyDates.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))))
        .sort()
        .slice(-90)
    : [];

  const lastLesson: LastLessonRef | null =
    obj.lastLesson &&
    typeof obj.lastLesson === 'object' &&
    typeof obj.lastLesson.subjectId === 'string' &&
    typeof obj.lastLesson.lessonId === 'string'
      ? {
          subjectId: obj.lastLesson.subjectId,
          lessonId: obj.lastLesson.lessonId,
          title: typeof obj.lastLesson.title === 'string' ? obj.lastLesson.title : 'Lesson',
          subjectTitle: typeof obj.lastLesson.subjectTitle === 'string' ? obj.lastLesson.subjectTitle : '',
          visitedAt: typeof obj.lastLesson.visitedAt === 'string' ? obj.lastLesson.visitedAt : new Date().toISOString(),
        }
      : null;

  const studyMode: StudyMode =
    obj.preferences?.studyMode === 'explore' ? 'explore' : 'course';
  const language: UILanguage =
    obj.preferences?.language === 'en' ? 'en' : 'bilingual';

  const soundEnabled =
    typeof obj.preferences?.soundEnabled === 'boolean' ? obj.preferences.soundEnabled : true;

  return {
    version: SCHEMA_VERSION,
    completedLessonIds,
    bookmarkedLessonIds,
    skillMetrics,
    quizHistory,
    lastLesson,
    studyDates,
    preferences: { studyMode, language, soundEnabled },
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

export function loadProgress(storage: StorageLike | null = getBrowserStorage()): StudentProgress {
  if (!storage) return createEmptyProgress();
  try {
    const raw = storage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(
  progress: StudentProgress,
  storage: StorageLike | null = getBrowserStorage()
): StudentProgress {
  const next: StudentProgress = {
    ...progress,
    version: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  };
  if (storage) {
    try {
      storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Gracefully ignore storage quota issues
    }
  }
  return next;
}

export function resetProgress(storage: StorageLike | null = getBrowserStorage()): StudentProgress {
  const fresh = createEmptyProgress();
  if (storage) {
    try {
      storage.removeItem(PROGRESS_STORAGE_KEY);
      storage.removeItem(`${STORAGE_PREFIX}quiz_sessions`);
    } catch {
      // Ignore
    }
  }
  return fresh;
}

export function touchStudyDate(progress: StudentProgress, date: Date = new Date()): StudentProgress {
  const today = getTodayKey(date);
  if (progress.studyDates.includes(today)) {
    return progress;
  }
  return {
    ...progress,
    studyDates: [...progress.studyDates, today].sort().slice(-90),
  };
}

export function calculateStreak(studyDates: string[], today: Date = new Date()): number {
  if (studyDates.length === 0) return 0;
  const set = new Set(studyDates);
  let streak = 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  // If user hasn't studied today yet, allow counting streak up to yesterday
  if (!set.has(getTodayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (set.has(getTodayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function toggleLessonCompletion(
  progress: StudentProgress,
  subjectId: string,
  lessonId: string
): StudentProgress {
  const key = lessonKey(subjectId, lessonId);
  const exists = progress.completedLessonIds.includes(key);
  const completedLessonIds = exists
    ? progress.completedLessonIds.filter((id) => id !== key)
    : [...progress.completedLessonIds, key];

  const withDate = exists ? progress : touchStudyDate(progress);
  return {
    ...withDate,
    completedLessonIds,
  };
}

export function toggleLessonBookmark(
  progress: StudentProgress,
  subjectId: string,
  lessonId: string
): StudentProgress {
  const key = lessonKey(subjectId, lessonId);
  const exists = progress.bookmarkedLessonIds.includes(key);
  const bookmarkedLessonIds = exists
    ? progress.bookmarkedLessonIds.filter((id) => id !== key)
    : [...progress.bookmarkedLessonIds, key];

  return {
    ...progress,
    bookmarkedLessonIds,
  };
}

export function setLastLesson(
  progress: StudentProgress,
  ref: Omit<LastLessonRef, 'visitedAt'>
): StudentProgress {
  const withDate = touchStudyDate(progress);
  return {
    ...withDate,
    lastLesson: {
      ...ref,
      visitedAt: new Date().toISOString(),
    },
  };
}

export function exportProgressJSON(progress: StudentProgress): string {
  const bundle: ExportedProgressBundle = {
    app: 'FINALIDO',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    progress,
  };
  return JSON.stringify(bundle, null, 2);
}

export function parseImportedProgress(jsonText: string): {
  ok: true;
  progress: StudentProgress;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(jsonText) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'The selected file does not contain a valid JSON object.' };
    }
    const obj = parsed as Partial<ExportedProgressBundle> & Partial<StudentProgress>;
    if (obj.app === 'FINALIDO' && obj.progress) {
      return { ok: true, progress: sanitizeProgress(obj.progress) };
    }
    if (Array.isArray(obj.completedLessonIds) || typeof obj.skillMetrics === 'object') {
      return { ok: true, progress: sanitizeProgress(obj) };
    }
    return { ok: false, error: 'Unrecognized backup format. Please select a FINALIDO progress JSON export.' };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please check the file and try again.' };
  }
}
