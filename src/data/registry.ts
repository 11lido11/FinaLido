import type {
  ErrataItem,
  FormulaCard,
  Lesson,
  Module,
  SkillDefinition,
  Subject,
} from '../types/curriculum';
import computerProgramming1 from './subjects/computer-programming-1.json';
import introComputingTech from './subjects/intro-computing-tech.json';
import calculus from './subjects/calculus.json';
import physics from './subjects/physics.json';
import math0 from './subjects/math-0.json';
import math1 from './subjects/math-1.json';
import physicsHeat from './subjects/physics-heat.json';
import physicsProperties from './subjects/physics-properties.json';
import psychology from './subjects/psychology.json';
import selfManagement from './subjects/self-management.json';
import englishSim from './subjects/english-sim.json';
import {
  CHILD_BRANCH_IDS,
  LEGACY_GROUP_SUBJECT_IDS,
  isBranchSubjectActive,
} from './subjectGroups';

/**
 * Single static registry for all SIM subjects.
 * Adding a new subject later only requires dropping a JSON file in
 * `src/data/subjects/` and registering it in this array.
 */
export const SUBJECT_REGISTRY: readonly Subject[] = [
  computerProgramming1 as Subject,
  introComputingTech as Subject,
  calculus as Subject,
  physics as Subject,
  math0 as Subject,
  math1 as Subject,
  physicsHeat as Subject,
  physicsProperties as Subject,
  psychology as Subject,
selfManagement as Subject,
  englishSim as Subject,
];

export function getAllSubjects(): readonly Subject[] {
  return SUBJECT_REGISTRY;
}

/**
 * Returns standalone top-level subjects shown directly on the Home grid
 * (excludes child branches and empty legacy group alias shells).
 */
export function getHomeStandaloneSubjects(): readonly Subject[] {
  return SUBJECT_REGISTRY.filter(
    (s) => !LEGACY_GROUP_SUBJECT_IDS.has(s.id) && !CHILD_BRANCH_IDS.has(s.id)
  );
}

/**
 * Returns subjects suitable for search/filter dropdowns without duplicating
 * empty legacy alias shells (`calculus`, `physics`) once parent groups exist.
 */
export function getCatalogSubjects(): readonly Subject[] {
  return SUBJECT_REGISTRY.filter((s) => {
    if (LEGACY_GROUP_SUBJECT_IDS.has(s.id)) {
      return isBranchSubjectActive(s);
    }
    return true;
  });
}

export function getSubjectById(subjectId: string): Subject | undefined {
  return SUBJECT_REGISTRY.find((s) => s.id === subjectId);
}

export function getOrderedLessons(subject: Subject): Array<{
  module: Module;
  lesson: Lesson;
}> {
  const modules = [...subject.modules].sort((a, b) => a.order - b.order);
  const result: Array<{ module: Module; lesson: Lesson }> = [];
  for (const mod of modules) {
    const lessons = [...mod.lessons].sort((a, b) => a.order - b.order);
    for (const lesson of lessons) {
      result.push({ module: mod, lesson });
    }
  }
  return result;
}

export function getLessonByIds(
  subjectId: string,
  lessonId: string
): { subject: Subject; module: Module; lesson: Lesson } | undefined {
  const subject = getSubjectById(subjectId);
  if (!subject) return undefined;
  for (const mod of subject.modules) {
    const lesson = mod.lessons.find((l) => l.id === lessonId);
    if (lesson) {
      return { subject, module: mod, lesson };
    }
  }
  return undefined;
}

export function getSkillById(
  skillId: string
): { subject: Subject; skill: SkillDefinition } | undefined {
  for (const subject of SUBJECT_REGISTRY) {
    const skill = subject.skills.find((k) => k.id === skillId);
    if (skill) {
      return { subject, skill };
    }
  }
  return undefined;
}

export function getAllFormulas(): Array<{
  subject: Subject;
  lesson: Lesson;
  formula: FormulaCard;
}> {
  const out: Array<{ subject: Subject; lesson: Lesson; formula: FormulaCard }> = [];
  for (const subject of SUBJECT_REGISTRY) {
    for (const mod of subject.modules) {
      for (const lesson of mod.lessons) {
        for (const formula of lesson.formulas ?? []) {
          out.push({ subject, lesson, formula });
        }
      }
    }
  }
  return out;
}

export function getAllErrata(): Array<{
  subject: Subject;
  lesson: Lesson;
  errata: ErrataItem;
}> {
  const out: Array<{ subject: Subject; lesson: Lesson; errata: ErrataItem }> = [];
  for (const subject of SUBJECT_REGISTRY) {
    for (const mod of subject.modules) {
      for (const lesson of mod.lessons) {
        for (const errata of lesson.errata ?? []) {
          out.push({ subject, lesson, errata });
        }
      }
    }
  }
  return out;
}

export function getTotalLessonsCount(): number {
  let count = 0;
  for (const subject of SUBJECT_REGISTRY) {
    for (const mod of subject.modules) {
      count += mod.lessons.length;
    }
  }
  return count;
}

export function getTotalSkillsCount(): number {
  return SUBJECT_REGISTRY.reduce((sum, s) => sum + s.skills.length, 0);
}

export function getAllQuestions() {
  return SUBJECT_REGISTRY.flatMap((subject) =>
    subject.questionBank.map((question) => ({ subject, question }))
  );
}

export function getQuestionById(questionId: string) {
  for (const subject of SUBJECT_REGISTRY) {
    const question = subject.questionBank.find((q) => q.id === questionId);
    if (question) return { subject, question };
  }
  return undefined;
}
