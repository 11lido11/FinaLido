import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Cpu,
  Gamepad2,
  Home,
  Menu,
  MessageCircle,
  Search,
  SlidersHorizontal,
  Sparkles,
  Timer,
} from 'lucide-react';
import { useHashRoute } from './engine/router';
import {
  loadProgress,
  resetProgress,
  saveProgress,
  setLastLesson,
  toggleLessonBookmark,
  toggleLessonCompletion,
} from './engine/storage';
import { markSkillRemediationReviewed } from './engine/assessmentEngine';
import {
  applyMistakeVaultUpdate,
  clearMistakeVaultStorage,
  loadMistakeVault,
  saveMistakeVault,
  type MistakeVaultMap,
} from './engine/mistakeVault';
import { getLessonByIds, getQuestionById, getSkillById, getSubjectById } from './data/registry';
import {
  getGroupForChildSubjectId,
  getSubjectGroupById,
} from './data/subjectGroups';
import { loadHiddenExamIds, saveHiddenExamIds } from './data/examSchedule';
import { useLanguage } from './i18n/LanguageContext';
import type { StudentProgress, UILanguage } from './types/progress';
import { BrandLogo } from './components/BrandLogo';
import { CelebrationBurst } from './components/CelebrationBurst';
import { LanguageSwitch } from './components/LanguageSwitch';
import { ThemeToggle } from './components/ThemeToggle';
import { CommandPalette } from './components/CommandPalette';
import { CreatorModal } from './components/CreatorModal';
import { ContactLidoModal } from './components/ContactLidoModal';
import { MobileBottomSheet } from './components/MobileBottomSheet';
import { RemediationModal } from './components/RemediationModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ToastContainer, type ToastItem } from './components/Toast';
import { LidoMascot } from './components/LidoMascot';
const BreakSnakeModal = lazy(() =>
  import('./components/BreakSnakeModal').then((m) => ({ default: m.BreakSnakeModal }))
);
import { HomePage } from './pages/HomePage';
const SubjectGroupPage = lazy(() =>
  import('./pages/SubjectGroupPage').then((m) => ({ default: m.SubjectGroupPage }))
);
const SubjectPage = lazy(() =>
  import('./pages/SubjectPage').then((m) => ({ default: m.SubjectPage }))
);
const LecturePage = lazy(() =>
  import('./pages/LecturePage').then((m) => ({ default: m.LecturePage }))
);
const AssessmentPage = lazy(() =>
  import('./pages/AssessmentPage').then((m) => ({ default: m.AssessmentPage }))
);
const MistakeVaultPage = lazy(() =>
  import('./pages/MistakeVaultPage').then((m) => ({ default: m.MistakeVaultPage }))
);
const ExamPage = lazy(() =>
  import('./pages/ExamPage').then((m) => ({ default: m.ExamPage }))
);
const LabPage = lazy(() =>
  import('./pages/LabPage').then((m) => ({ default: m.LabPage }))
);
const SchedulePage = lazy(() =>
  import('./pages/SchedulePage').then((m) => ({ default: m.SchedulePage }))
);
const RescueModePage = lazy(() =>
  import('./pages/RescueModePage').then((m) => ({ default: m.RescueModePage }))
);
const DuelPage = lazy(() =>
  import('./pages/DuelPage').then((m) => ({ default: m.DuelPage }))
);

interface RemediationState {
  open: boolean;
  subjectId: string;
  skillId: string;
  consecutiveWrong: number;
  questionId?: string;
}

export default function App() {
  const { isRTL, t } = useLanguage();
  const { route, navigate } = useHashRoute();
  const [progress, setProgress] = useState<StudentProgress>(() => loadProgress());
  const [mistakeVault, setMistakeVault] = useState<MistakeVaultMap>(() => loadMistakeVault());
  const [hiddenExamIds, setHiddenExamIds] = useState<string[]>(() => loadHiddenExamIds());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [breakOpen, setBreakOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [remediation, setRemediation] = useState<RemediationState>({
    open: false,
    subjectId: '',
    skillId: '',
    consecutiveWrong: 0,
  });

  const triggerCelebration = useCallback(() => {
    setCelebrationKey((k) => k + 1);
  }, []);

  const pushToast = useCallback(
    (message: string, variant: ToastItem['variant'] = 'success') => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 2800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Warm secondary lazy route chunks during browser idle so first tab click is instant
  useEffect(() => {
    const prefetch = () => {
      void import('./pages/SubjectPage');
      void import('./pages/LecturePage');
      void import('./pages/SchedulePage');
      void import('./pages/ExamPage');
      void import('./pages/MistakeVaultPage');
      void import('./pages/LabPage');
      void import('./pages/AssessmentPage');
      void import('./pages/SubjectGroupPage');
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(prefetch, { timeout: 1500 });
      return () => {
        win.cancelIdleCallback?.(id);
      };
    }
    const tid = globalThis.setTimeout(prefetch, 600);
    return () => globalThis.clearTimeout(tid);
  }, []);

  const updateProgress = useCallback((next: StudentProgress) => {
    const saved = saveProgress(next);
    setProgress(saved);
  }, []);

  const handleRecordVaultAnswer = useCallback(
    (payload: {
      questionId: string;
      subjectId: string;
      skillId: string;
      isCorrect: boolean;
      userAnswer: string;
    }) => {
      setMistakeVault((prev) => {
        const result = applyMistakeVaultUpdate(prev, payload);
        if (result.vault !== prev) {
          saveMistakeVault(result.vault);
        }
        if (result.graduated) {
          pushToast(t.mistakes.masteredToast, 'success');
        }
        return result.vault;
      });
    },
    [pushToast, t.mistakes.masteredToast]
  );

  const handleClearVault = useCallback(() => {
    setMistakeVault(clearMistakeVaultStorage());
  }, []);

  const vaultCount = useMemo(() => Object.keys(mistakeVault).length, [mistakeVault]);

  const handleToggleHideExam = useCallback((examId: string) => {
    setHiddenExamIds((prev) => {
      const next = prev.includes(examId)
        ? prev.filter((id) => id !== examId)
        : [...prev, examId];
      return saveHiddenExamIds(next);
    });
  }, []);

  const handleShowAllHiddenExams = useCallback(() => {
    setHiddenExamIds(saveHiddenExamIds([]));
  }, []);

  const handleLanguageChange = useCallback(
    (language: UILanguage) => {
      updateProgress({
        ...progress,
        preferences: { ...progress.preferences, language },
      });
    },
    [progress, updateProgress]
  );

  const handleToggleComplete = useCallback(
    (subjectId: string, lessonId: string) => {
      updateProgress(toggleLessonCompletion(progress, subjectId, lessonId));
    },
    [progress, updateProgress]
  );

  const handleToggleBookmark = useCallback(
    (subjectId: string, lessonId: string) => {
      updateProgress(toggleLessonBookmark(progress, subjectId, lessonId));
    },
    [progress, updateProgress]
  );

  const handleVisitLesson = useCallback(
    (subjectId: string, lessonId: string, title: string, subjectTitle: string) => {
      setProgress((prev) => {
        if (
          prev.lastLesson?.subjectId === subjectId &&
          prev.lastLesson?.lessonId === lessonId
        ) {
          return prev;
        }
        return saveProgress(setLastLesson(prev, { subjectId, lessonId, title, subjectTitle }));
      });
    },
    []
  );

  const resolveLatestWrongQuestionId = useCallback(
    (skillId: string): string | undefined => {
      const vaultMatches = Object.values(mistakeVault)
        .filter((entry) => entry.skillId === skillId)
        .sort((a, b) => b.lastMissedAt.localeCompare(a.lastMissedAt));
      if (vaultMatches.length > 0) {
        return vaultMatches[0].questionId;
      }
      for (const session of progress.quizHistory) {
        const wrong = [...session.answers]
          .reverse()
          .find((a) => a.skillId === skillId && !a.isCorrect);
        if (wrong) return wrong.questionId;
      }
      return undefined;
    },
    [mistakeVault, progress.quizHistory]
  );

  const handleTriggerRemediation = useCallback(
    (subjectId: string, skillId: string, consecutiveWrong: number, questionId?: string) => {
      setRemediation({
        open: true,
        subjectId,
        skillId,
        consecutiveWrong,
        questionId: questionId ?? resolveLatestWrongQuestionId(skillId),
      });
    },
    [resolveLatestWrongQuestionId]
  );

  const handleOpenSkillRemediation = useCallback(
    (subjectId: string, skillId: string) => {
      const metric = progress.skillMetrics[skillId];
      setRemediation({
        open: true,
        subjectId,
        skillId,
        consecutiveWrong: metric?.consecutiveWrong ?? 2,
        questionId: resolveLatestWrongQuestionId(skillId),
      });
    },
    [progress.skillMetrics, resolveLatestWrongQuestionId]
  );

  const handleStartMiniQuizFromModal = useCallback(
    (skillId: string) => {
      const found = getSkillById(skillId);
      setRemediation((r) => ({ ...r, open: false }));
      navigate({
        name: 'assessment',
        mode: 'skill',
        subjectId: found?.subject.id ?? remediation.subjectId,
        skillId,
      });
    },
    [navigate, remediation.subjectId]
  );

  const handleMarkSkillReviewed = useCallback(
    (skillId: string) => {
      const found = getSkillById(skillId);
      updateProgress(
        markSkillRemediationReviewed(
          progress,
          found?.subject.id ?? remediation.subjectId,
          skillId
        )
      );
      pushToast(
        isRTL ? 'تم تصفية التنبيه — عاش عليك!' : 'Review cleared — nice work!',
        'success'
      );
    },
    [progress, remediation.subjectId, updateProgress, pushToast, isRTL]
  );

  const handleReset = useCallback(() => {
    setProgress(resetProgress());
    pushToast(t.settings.resetDoneToast, 'warning');
  }, [pushToast, t.settings.resetDoneToast]);

  const handleSubjectsNav = useCallback(() => {
    if (route.name === 'home') {
      document.getElementById('subjects-section')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate({ name: 'home' });
      setTimeout(() => {
        document.getElementById('subjects-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    }
  }, [navigate, route.name]);

  const breadcrumb = useMemo(() => {
    if (route.name === 'home') return null;
    if (route.name === 'assessment') {
      return [{ label: t.assessment.title }];
    }
    if (route.name === 'mistakes') {
      return [{ label: t.mistakes.title }];
    }
    if (route.name === 'exam') {
      return [{ label: t.exam.title }];
    }
    if (route.name === 'lab') {
      return [{ label: t.nav.lab }];
    }
    if (route.name === 'schedule') {
      return [{ label: t.schedule.title }];
    }
    if (route.name === 'group') {
      const grp = getSubjectGroupById(route.groupId);
      return [{ label: grp ? (isRTL ? grp.titleAr : grp.title) : route.groupId }];
    }
    if (route.name === 'subject') {
      const sub = getSubjectById(route.subjectId);
      const parentGrp = getGroupForChildSubjectId(route.subjectId);
      if (parentGrp) {
        return [
          {
            label: isRTL ? parentGrp.titleAr : parentGrp.title,
            onClick: () => navigate({ name: 'group', groupId: parentGrp.id }),
          },
          { label: sub?.title ?? route.subjectId },
        ];
      }
      return [{ label: sub?.code ?? sub?.title ?? route.subjectId }];
    }
    if (route.name === 'lesson') {
      const found = getLessonByIds(route.subjectId, route.lessonId);
      const parentGrp = getGroupForChildSubjectId(route.subjectId);
      const crumbs: Array<{ label: string; onClick?: () => void }> = [];
      if (parentGrp) {
        crumbs.push({
          label: isRTL ? parentGrp.titleAr : parentGrp.title,
          onClick: () => navigate({ name: 'group', groupId: parentGrp.id }),
        });
      }
      crumbs.push({
        label: found?.subject.code ?? found?.subject.title ?? route.subjectId,
        onClick: () => navigate({ name: 'subject', subjectId: route.subjectId }),
      });
      crumbs.push({ label: found?.lesson.title ?? route.lessonId });
      return crumbs;
    }
    if (route.name === 'rescue') {
      const sub = getSubjectById(route.subjectId);
      const parentGrp = getGroupForChildSubjectId(route.subjectId);
      const crumbs: Array<{ label: string; onClick?: () => void }> = [];
      if (parentGrp) {
        crumbs.push({
          label: isRTL ? parentGrp.titleAr : parentGrp.title,
          onClick: () => navigate({ name: 'group', groupId: parentGrp.id }),
        });
      }
      crumbs.push({
        label: sub?.code ?? sub?.title ?? route.subjectId,
        onClick: () => navigate({ name: 'subject', subjectId: route.subjectId }),
      });
      crumbs.push({ label: t.rescue.badgeLabel });
      return crumbs;
    }
    if (route.name === 'duel') {
      return [{ label: t.duel.breadcrumbLabel }];
    }
    return null;
  }, [route, navigate, t, isRTL]);

  const activeSkillInfo = remediation.skillId
    ? getSkillById(remediation.skillId)
    : undefined;
  const activeQuestionInfo = remediation.questionId
    ? getQuestionById(remediation.questionId)
    : undefined;

  const containerWidth =
    route.name === 'subject' || route.name === 'lesson' ? 'max-w-[1440px]' : 'max-w-6xl';

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="min-h-screen flex flex-col bg-[#070B14] text-[#F8FAFC] relative">
      {route.name !== 'schedule' && (
        <div className="print-only-header" dir={isRTL ? 'rtl' : 'ltr'}>
          {t.print.brandHeader}
        </div>
      )}

      <div
        aria-hidden="true"
        className="print-hide pointer-events-none fixed inset-0 bg-tech-grid opacity-60 [contain:strict]"
      />
      <div
        aria-hidden="true"
        className="print-hide pointer-events-none fixed inset-x-0 top-0 h-[660px] overflow-hidden [contain:layout_style_paint]"
      >
        <div className="aurora-blob-blue absolute -top-44 left-[6%] w-[520px] h-[520px] rounded-full" />
        <div className="aurora-blob-indigo absolute -top-52 right-[4%] w-[500px] h-[500px] rounded-full" />
        <div className="aurora-blob-cyan absolute top-12 left-[36%] w-[440px] h-[380px] rounded-full" />
      </div>

      {/* Persistent Top Navbar */}
      <header className="app-header print-hide sticky top-0 z-40 h-14 sm:h-16 border-b border-white/[0.07] bg-[#070B14]">
        <div className={`${containerWidth} mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4`}>
          {/* Brand + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate({ name: 'home' })}
              className="whitespace-nowrap shrink-0 cursor-pointer focus-visible:rounded-md"
              aria-label={`FINALIDO ${t.nav.home}`}
            >
              <BrandLogo size="sm" />
            </button>

            {breadcrumb && (
              <nav
                aria-label={t.nav.primaryNavAria}
                className={`hidden sm:flex items-center gap-1.5 text-xs text-[#94A3B8] min-w-0 ${
                  isRTL ? 'pr-2.5 border-r border-white/[0.12]' : 'pl-2.5 border-l border-white/[0.12]'
                }`}
              >
                {breadcrumb.map((crumb, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 min-w-0">
                    {i > 0 && (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60 rtl:rotate-180" aria-hidden="true" />
                    )}
                    {crumb.onClick ? (
                      <button
                        type="button"
                        onClick={crumb.onClick}
                        className="hover:text-[#F8FAFC] transition-colors truncate max-w-[140px] cursor-pointer"
                      >
                        {crumb.label}
                      </button>
                    ) : (
                      <span className="text-[#E2E8F0] font-medium truncate max-w-[200px]">
                        {crumb.label}
                      </span>
                    )}
                  </span>
                ))}
              </nav>
            )}
          </div>

          {/* Center Direct Nav Links (desktop) */}
          <nav
            aria-label={t.nav.primaryNavAria}
            className="hidden md:flex items-center justify-center gap-0.5 lg:gap-1 shrink-0"
          >
            {[
              { label: t.nav.path, active: route.name === 'home', onClick: () => navigate({ name: 'home' }) },
              { label: t.nav.schedule, active: route.name === 'schedule', onClick: () => navigate({ name: 'schedule' }) },
              { label: t.nav.exam, active: route.name === 'exam', onClick: () => navigate({ name: 'exam' }) },
              { label: t.nav.mistakes, active: route.name === 'mistakes', badge: vaultCount, onClick: () => navigate({ name: 'mistakes' }) },
              { label: t.nav.lab, active: route.name === 'lab', onClick: () => navigate({ name: 'lab', tab: 'converter' }) },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`relative inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  item.active
                    ? 'bg-[#06B6D4]/15 text-[#22D3EE] border border-[#06B6D4]/30'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.05] border border-transparent'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="ltr-isolate min-w-[16px] h-[16px] px-1 rounded-full bg-[#F59E0B] text-[#070B14] font-mono text-[9.5px] font-bold inline-flex items-center justify-center tabular-nums leading-none">
                    {item.badge > 99 ? '99' : item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* Actions: AR/EN switcher + Ctrl+K + Settings + Mobile Sheet */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="flex sm:hidden">
              <LanguageSwitch compact />
            </div>
            <div className="hidden sm:flex">
              <LanguageSwitch />
            </div>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label={t.nav.search}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/[0.09] bg-[#0F1624]/90 text-xs text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
              <span className="hidden lg:inline font-medium">{t.nav.search}</span>
              <kbd className="ltr-isolate font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#070B14] border border-white/[0.08] text-[#94A3B8]">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t.nav.settings}
              title={t.nav.settings}
              className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-white/[0.09] bg-[#0F1624]/90 text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-colors cursor-pointer shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              aria-label={t.nav.openMenuAria}
              className="md:hidden inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-white/[0.09] bg-[#0F1624]/90 text-[#F8FAFC] cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className={`relative z-10 flex-1 w-full ${containerWidth} mx-auto px-4 sm:px-6 pt-4`}>
        <div
          key={
            route.name === 'group'
              ? `group-${route.groupId}`
              : route.name === 'subject'
              ? `subject-${route.subjectId}`
              : route.name === 'lesson'
              ? `lesson-${route.subjectId}-${route.lessonId}`
              : route.name === 'assessment'
              ? `assessment-${route.mode ?? 'default'}-${route.subjectId ?? ''}-${route.lessonId ?? ''}-${route.skillId ?? ''}`
              : route.name === 'duel'
              ? `duel-${route.payload.slice(0, 24)}`
              : route.name
          }
          className="animate-page-enter"
        >
          <Suspense fallback={<div className="min-h-[42vh]" aria-busy="true" />}>
          {route.name === 'home' && (
            <HomePage
              progress={progress}
              vaultCount={vaultCount}
              hiddenExamIds={hiddenExamIds}
              onNavigate={navigate}
              onOpenCommandPalette={() => setPaletteOpen(true)}
              onOpenCreatorModal={() => setCreatorOpen(true)}
              onOpenSkillRemediation={handleOpenSkillRemediation}
              onToast={pushToast}
            />
          )}

          {route.name === 'group' && (
            <SubjectGroupPage
              groupId={route.groupId}
              progress={progress}
              hiddenExamIds={hiddenExamIds}
              onNavigate={navigate}
            />
          )}

          {route.name === 'subject' && (
            <SubjectPage
              subjectId={route.subjectId}
              progress={progress}
              vault={mistakeVault}
              hiddenExamIds={hiddenExamIds}
              onNavigate={navigate}
            />
          )}

          {route.name === 'rescue' && (
            <RescueModePage
              subjectId={route.subjectId}
              progress={progress}
              vault={mistakeVault}
              hiddenExamIds={hiddenExamIds}
              onUpdateProgress={updateProgress}
              onRecordVaultAnswer={handleRecordVaultAnswer}
              onTriggerRemediation={handleTriggerRemediation}
              onNavigate={navigate}
              onToast={pushToast}
              onCelebrate={triggerCelebration}
            />
          )}

          {route.name === 'lesson' && (
            <LecturePage
              subjectId={route.subjectId}
              lessonId={route.lessonId}
              initialTab={route.tab}
              progress={progress}
              onUpdateProgress={updateProgress}
              onRecordVaultAnswer={handleRecordVaultAnswer}
              onToggleComplete={handleToggleComplete}
              onToggleBookmark={handleToggleBookmark}
              onVisitLesson={handleVisitLesson}
              onTriggerRemediation={handleTriggerRemediation}
              onNavigate={navigate}
              onToast={pushToast}
              onCelebrate={triggerCelebration}
            />
          )}

          {route.name === 'assessment' && (
            <AssessmentPage
              key={`${route.mode ?? 'default'}-${route.subjectId ?? ''}-${route.lessonId ?? ''}-${route.skillId ?? ''}`}
              initialMode={route.mode}
              initialSubjectId={route.subjectId}
              initialLessonId={route.lessonId}
              initialSkillId={route.skillId}
              progress={progress}
              onUpdateProgress={updateProgress}
              onRecordVaultAnswer={handleRecordVaultAnswer}
              onOpenExamMode={(subId) => navigate({ name: 'exam', subjectId: subId })}
              onTriggerRemediation={handleTriggerRemediation}
              onToast={pushToast}
              onCelebrate={triggerCelebration}
            />
          )}

          {route.name === 'mistakes' && (
            <MistakeVaultPage
              key={route.subjectId ?? 'all'}
              vault={mistakeVault}
              initialSubjectId={route.subjectId}
              progress={progress}
              onUpdateProgress={updateProgress}
              onRecordVaultAnswer={handleRecordVaultAnswer}
              onClearVault={handleClearVault}
              onTriggerRemediation={handleTriggerRemediation}
              onNavigate={navigate}
              onToast={pushToast}
              onCelebrate={triggerCelebration}
            />
          )}

          {route.name === 'exam' && (
            <ExamPage
              initialSubjectId={route.subjectId}
              progress={progress}
              onUpdateProgress={updateProgress}
              onRecordVaultAnswer={handleRecordVaultAnswer}
              onTriggerRemediation={handleTriggerRemediation}
              onOpenSkillRemediation={handleOpenSkillRemediation}
              onNavigate={navigate}
              onToast={pushToast}
              onCelebrate={triggerCelebration}
            />
          )}

          {route.name === 'lab' && (
            <LabPage
              initialTab={route.tab}
              onNavigate={navigate}
              onToast={pushToast}
            />
          )}

          {route.name === 'schedule' && (
            <SchedulePage
              hiddenExamIds={hiddenExamIds}
              onToggleHideExam={handleToggleHideExam}
              onShowAllHidden={handleShowAllHiddenExams}
              onNavigate={navigate}
            />
          )}

          {route.name === 'duel' && (
            <DuelPage
              key={route.payload}
              encodedPayload={route.payload}
              progress={progress}
              onUpdateProgress={updateProgress}
              onRecordVaultAnswer={handleRecordVaultAnswer}
              onTriggerRemediation={handleTriggerRemediation}
              onNavigate={navigate}
              onToast={pushToast}
              onCelebrate={triggerCelebration}
            />
          )}
          </Suspense>
        </div>
      </main>

      {/* Footer */}
      <footer
        dir={isRTL ? 'rtl' : 'ltr'}
        className="app-footer print-hide relative z-10 border-t border-white/[0.07] bg-[#070B14] pt-6 pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-6"
      >
        <div className={`${containerWidth} mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#94A3B8]`}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 font-semibold text-[#E2E8F0]">
              <img
                src="/logo-nav.png"
                alt="FINALIDO"
                width={22}
                height={22}
                className="w-5.5 h-5.5 rounded-md object-cover ring-1 ring-white/10"
              />
              <span dir="ltr" className="ltr-isolate font-display">FINALIDO</span>
              <span className="text-[#64748B]">—</span>
              <span>{t.hero.badge}</span>
            </span>

            <button
              type="button"
              onClick={() => setCreatorOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22D3EE] hover:text-[#67E8F9] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>{t.footer.creatorLink}</span>
            </button>

            <button
              type="button"
              onClick={() => setContactOpen(true)}
              aria-label={t.contact.triggerAria}
              className="contact-lido-pill active:scale-[0.97] inline-flex items-center gap-1.5 bg-[#10B981]/10 border border-[#10B981]/30 text-[#6EE7B7] hover:border-[#10B981]/60 hover:bg-[#10B981]/18 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isRTL ? (
                  t.contact.triggerLabel
                ) : (
                  <>
                    Text <span dir="ltr" className="ltr-isolate">LIDO</span>
                  </>
                )}
              </span>
            </button>

            {route.name !== 'exam' && (
              <button
                type="button"
                onClick={() => setBreakOpen(true)}
                className="inline-flex items-center gap-1.5 bg-slate-900/80 border border-cyan-500/25 text-cyan-200/90 hover:border-cyan-400/60 hover:bg-slate-800/90 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                <span>{isRTL ? 'عايز أفصل شوية' : 'Take a Break'}</span>
              </button>
            )}
          </div>

          <p className="leading-relaxed">{t.footer.tagline}</p>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (6 tabs including Schedule) */}
      <nav
        dir={isRTL ? 'rtl' : 'ltr'}
        aria-label={t.nav.mobileNavAria}
        className="app-bottom-nav print-hide md:hidden fixed bottom-0 inset-x-0 z-40 min-h-14 pb-[env(safe-area-inset-bottom)] border-t border-white/[0.09] bg-[#070B14] px-1 grid grid-cols-6 items-center"
      >
        {[
          { label: t.nav.home, icon: Home, active: route.name === 'home', onClick: () => navigate({ name: 'home' }) },
          {
            label: t.nav.subjects,
            icon: BookOpen,
            active:
              route.name === 'group' ||
              route.name === 'subject' ||
              route.name === 'lesson' ||
              route.name === 'rescue',
            onClick: handleSubjectsNav,
          },
          { label: t.nav.schedule, icon: CalendarDays, active: route.name === 'schedule', onClick: () => navigate({ name: 'schedule' }) },
          { label: t.nav.lab, icon: Cpu, active: route.name === 'lab', onClick: () => navigate({ name: 'lab', tab: 'converter' }) },
          { label: t.nav.exam, icon: Timer, active: route.name === 'exam', onClick: () => navigate({ name: 'exam' }) },
          {
            label: t.nav.mistakes,
            icon: Archive,
            active: route.name === 'mistakes',
            badge: vaultCount,
            onClick: () => navigate({ name: 'mistakes' }),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`app-bottom-nav-tab relative flex flex-col items-center justify-center gap-0.5 py-2 text-[9.5px] font-semibold cursor-pointer ${
                item.active
                  ? 'app-bottom-nav-tab-active text-[#22D3EE]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <span className="relative">
                <Icon className="w-4 h-4" aria-hidden="true" />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="ltr-isolate absolute -top-1.5 -end-2.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#F59E0B] text-[#070B14] font-mono text-[9px] font-bold flex items-center justify-center tabular-nums leading-none">
                    {item.badge > 99 ? '99' : item.badge}
                  </span>
                )}
              </span>
              <span className="whitespace-nowrap truncate max-w-full px-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <CommandPalette
        open={paletteOpen}
        progress={progress}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenCreator={() => setCreatorOpen(true)}
      />

      <CreatorModal open={creatorOpen} onClose={() => setCreatorOpen(false)} />
      <ContactLidoModal open={contactOpen} onClose={() => setContactOpen(false)} />
      {breakOpen && (
        <Suspense fallback={null}>
          <BreakSnakeModal open={breakOpen} onClose={() => setBreakOpen(false)} />
        </Suspense>
      )}

      <MobileBottomSheet
        open={mobileSheetOpen}
        activeRoute={route}
        vaultCount={vaultCount}
        onClose={() => setMobileSheetOpen(false)}
        onNavigate={navigate}
        onSubjectsClick={handleSubjectsNav}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <RemediationModal
        open={remediation.open}
        skill={activeSkillInfo?.skill ?? null}
        subjectId={activeQuestionInfo?.subject.id ?? activeSkillInfo?.subject.id ?? remediation.subjectId}
        subjectTitle={activeSkillInfo?.subject.title}
        question={activeQuestionInfo?.question ?? null}
        consecutiveWrong={remediation.consecutiveWrong}
        language={progress.preferences.language}
        onClose={() => setRemediation((r) => ({ ...r, open: false }))}
        onOpenLesson={(subjectId, lessonId) => {
          setRemediation((r) => ({ ...r, open: false }));
          navigate({ name: 'lesson', subjectId, lessonId });
        }}
        onStartMiniQuiz={handleStartMiniQuizFromModal}
        onMarkReviewed={handleMarkSkillReviewed}
      />

      <SettingsDrawer
        open={settingsOpen}
        progress={progress}
        onClose={() => setSettingsOpen(false)}
        onLanguageChange={handleLanguageChange}
        onToggleSound={(enabled) => {
          updateProgress({
            ...progress,
            preferences: { ...progress.preferences, soundEnabled: enabled },
          });
        }}
        onImportProgress={(p) => {
          updateProgress(p);
          pushToast(t.settings.importedToast, 'success');
        }}
        onResetProgress={handleReset}
      />

      <CelebrationBurst burstKey={celebrationKey} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <LidoMascot
        suppressBubble={remediation.open}
        onReviewConcept={(skillId) => {
          const found = getSkillById(skillId);
          handleOpenSkillRemediation(found?.subject.id ?? '', skillId);
        }}
      />
    </div>
  );
}
