export type StudyMode = 'course' | 'explore';
export type UILanguage = 'bilingual' | 'en';

export interface SkillProgress {
  skillId: string;
  subjectId: string;
  attempts: number;
  correct: number;
  consecutiveWrong: number;
  consecutiveCorrect: number;
  totalWrong: number;
  masteryScore: number; // 0-100
  needsRemediation: boolean;
  remediationAlertShown?: boolean;
  remediationAlertShownAt?: string;
  remediationCompletedAt?: string;
  lastReviewed: string;
}

export interface QuizAnswerRecord {
  questionId: string;
  skillId: string;
  userAnswer: string;
  isCorrect: boolean;
}

export interface QuizSessionRecord {
  id: string;
  subjectId: string;
  mode: 'subject' | 'lesson' | 'skill' | 'weak' | 'remediation';
  label: string;
  completedAt: string;
  total: number;
  correct: number;
  scorePercent: number;
  skillIds: string[];
  answers: QuizAnswerRecord[];
}

export interface LastLessonRef {
  subjectId: string;
  lessonId: string;
  title: string;
  subjectTitle: string;
  visitedAt: string;
}

export interface UserPreferences {
  studyMode: StudyMode;
  language: UILanguage;
  soundEnabled?: boolean;
}

export interface StudentProgress {
  version: number;
  completedLessonIds: string[]; // format: `${subjectId}::${lessonId}`
  bookmarkedLessonIds: string[]; // format: `${subjectId}::${lessonId}`
  skillMetrics: Record<string, SkillProgress>; // keyed by skillId
  quizHistory: QuizSessionRecord[];
  lastLesson: LastLessonRef | null;
  studyDates: string[]; // YYYY-MM-DD local dates for streak
  preferences: UserPreferences;
  updatedAt: string;
}

export interface ExportedProgressBundle {
  app: 'FINALIDO';
  schemaVersion: number;
  exportedAt: string;
  progress: StudentProgress;
}

export function lessonKey(subjectId: string, lessonId: string): string {
  return `${subjectId}::${lessonId}`;
}
