export type TextDirection = 'rtl' | 'ltr';

export interface BaseBlock {
  id?: string;
  dir?: TextDirection;
  lang?: string;
}

export interface HeadingBlock extends BaseBlock {
  type: 'heading';
  level: 2 | 3 | 4;
  text: string;
}

export interface ParagraphBlock extends BaseBlock {
  type: 'paragraph';
  text: string;
}

export interface BulletsBlock extends BaseBlock {
  type: 'bullets';
  items: string[];
  ordered?: boolean;
}

export interface TableBlock extends BaseBlock {
  type: 'table';
  headers: string[];
  rows: string[][];
  caption?: string;
}

export interface CodeBlock extends BaseBlock {
  type: 'code';
  code: string;
  language?: string;
  title?: string;
}

export interface FormulaBlock extends BaseBlock {
  type: 'formula';
  expression: string;
  label?: string;
  explanation?: string;
}

export interface CalloutBlock extends BaseBlock {
  type: 'callout';
  variant: 'info' | 'tip' | 'warning' | 'danger';
  title?: string;
  text: string;
}

export interface ComparisonColumn {
  title: string;
  items: string[];
}

export interface ComparisonBlock extends BaseBlock {
  type: 'comparison';
  columns: ComparisonColumn[];
  title?: string;
}

export type ContentBlock =
  | HeadingBlock
  | ParagraphBlock
  | BulletsBlock
  | TableBlock
  | CodeBlock
  | FormulaBlock
  | CalloutBlock
  | ComparisonBlock;

export interface FormulaCard {
  id: string;
  title: string;
  titleAr?: string;
  expression: string;
  variables?: string;
  note?: string;
  skillId?: string;
}

export interface ErrataItem {
  id: string;
  sourceRef: string;
  written: string;
  correct: string;
  note: string;
}

export interface WorkedExample {
  id: string;
  title: string;
  prompt: string;
  steps: ContentBlock[];
  finalAnswer: string;
  skillId?: string;
}

export interface QuestionOption {
  id: string;
  text: string;
}

export type QuestionType = 'mcq' | 'tf' | 'short';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface Question {
  id: string;
  skillId: string;
  lessonId?: string;
  /** Optional source section/sheet label (e.g. "Sheet #4") used to narrow quizzes and exams. */
  section?: string;
  type: QuestionType;
  prompt: string;
  codeSnippet?: string;
  options?: QuestionOption[];
  correctAnswer: string;
  explanation: string;
  difficulty?: DifficultyLevel;
}

export interface SkillDefinition {
  id: string;
  name: string;
  nameAr?: string;
  description: string;
  simplifiedExplanation: ContentBlock[];
}

export type LessonType = 'lecture' | 'sheet' | 'summary';

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  titleAr?: string;
  order: number;
  estimatedMinutes: number;
  type: LessonType;
  skillIds: string[];
  tags?: string[];
  isStarterDemo?: boolean;
  blocks: ContentBlock[];
  formulas?: FormulaCard[];
  errata?: ErrataItem[];
  workedExamples?: WorkedExample[];
  questionIds?: string[];
}

export interface Module {
  id: string;
  title: string;
  titleAr?: string;
  order: number;
  description?: string;
  lessons: Lesson[];
}

export type SubjectStatus = 'active' | 'coming_soon';

export interface Subject {
  id: string;
  title: string;
  titleAr?: string;
  code?: string;
  description: string;
  descriptionAr?: string;
  status: SubjectStatus;
  accentColor?: string;
  skills: SkillDefinition[];
  modules: Module[];
  questionBank: Question[];
}

export interface SubjectMeta {
  id: string;
  title: string;
  titleAr?: string;
  code?: string;
  status: SubjectStatus;
  accentColor?: string;
}
