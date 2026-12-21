import type { Subject, SubjectStatus } from '../types/curriculum';
import { lessonKey } from '../types/progress';

export interface SubjectGroup {
  id: 'math' | 'physics';
  title: string;
  titleAr: string;
  code: string;
  description: string;
  descriptionAr: string;
  accentColor: string;
  /** Legacy subject ID used in examSchedule.ts and old links */
  legacySubjectId: string;
  /** Old route IDs that alias cleanly to this parent branch selection page */
  aliasSubjectIds: readonly string[];
  /** Independent child subject IDs shown on the branch selection page */
  childIds: readonly string[];
}

export interface GroupStats {
  status: SubjectStatus;
  activeBranches: number;
  totalBranches: number;
  totalLessons: number;
  totalQuestions: number;
  completedLessons: number;
  completionPct: number;
}

export const SUBJECT_GROUPS: readonly SubjectGroup[] = [
  {
    id: 'math',
    title: 'Math',
    titleAr: 'الرياضيات',
    code: 'SIM-MATH-1',
    description: 'Math 0 foundations and Math 1 (Calculus, limits, derivatives, and integration).',
    descriptionAr: 'تأسيس Math 0 ورياضيات Math 1 (النهايات، التفاضل، قواعد الاشتقاق، وأساسيات التكامل).',
    accentColor: '#10B981',
    legacySubjectId: 'calculus',
    aliasSubjectIds: ['calculus'],
    childIds: ['math-0', 'math-1'],
  },
  {
    id: 'physics',
    title: 'Physics',
    titleAr: 'الفيزياء',
    code: 'SIM-PHYS-1',
    description: 'Heat (thermal expansion, heat transfer, thermodynamics) and Properties of Matter.',
    descriptionAr: 'الحرارة (التمدد الحراري، انتقال الحرارة، الديناميكا الحرارية) وخواص المادة.',
    accentColor: '#F59E0B',
    legacySubjectId: 'physics',
    aliasSubjectIds: ['physics'],
    childIds: ['physics-heat', 'physics-properties'],
  },
];

export const LEGACY_GROUP_SUBJECT_IDS: ReadonlySet<string> = new Set(
  SUBJECT_GROUPS.flatMap((g) => g.aliasSubjectIds)
);

export const CHILD_BRANCH_IDS: ReadonlySet<string> = new Set(
  SUBJECT_GROUPS.flatMap((g) => g.childIds)
);

export function getAllSubjectGroups(): readonly SubjectGroup[] {
  return SUBJECT_GROUPS;
}

export function getSubjectGroupById(groupId: string): SubjectGroup | undefined {
  return SUBJECT_GROUPS.find((g) => g.id === groupId);
}

export function getGroupForLegacySubjectId(subjectId: string): SubjectGroup | undefined {
  return SUBJECT_GROUPS.find((g) => g.aliasSubjectIds.includes(subjectId));
}

export function getGroupForChildSubjectId(subjectId: string): SubjectGroup | undefined {
  return SUBJECT_GROUPS.find((g) => g.childIds.includes(subjectId));
}

export function getSubjectLessonsCount(subject: Subject): number {
  return subject.modules.reduce((sum, mod) => sum + mod.lessons.length, 0);
}

export function isBranchSubjectActive(subject: Subject): boolean {
  return (
    subject.status === 'active' &&
    (getSubjectLessonsCount(subject) > 0 || subject.questionBank.length > 0)
  );
}

export function computeGroupStats(
  group: SubjectGroup,
  subjects: readonly Subject[],
  completedLessonIds: readonly string[] = []
): GroupStats {
  const children = group.childIds
    .map((id) => subjects.find((s) => s.id === id))
    .filter((s): s is Subject => Boolean(s));

  let activeBranches = 0;
  let totalLessons = 0;
  let totalQuestions = 0;
  let completedLessons = 0;

  for (const child of children) {
    const lessonIds = child.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const hasContent = isBranchSubjectActive(child);
    if (hasContent) activeBranches += 1;

    totalLessons += lessonIds.length;
    totalQuestions += child.questionBank.length;

    for (const lid of lessonIds) {
      if (completedLessonIds.includes(lessonKey(child.id, lid))) {
        completedLessons += 1;
      }
    }
  }

  return {
    status: activeBranches > 0 ? 'active' : 'coming_soon',
    activeBranches,
    totalBranches: group.childIds.length,
    totalLessons,
    totalQuestions,
    completedLessons,
    completionPct: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
  };
}
