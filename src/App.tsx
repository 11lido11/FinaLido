import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  ChevronRight,
  Cpu,
  Home,
  Menu,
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
import { getLessonByIds, getSkillById, getSubjectById } from './data/registry';
import type { StudentProgress, StudyMode, UILanguage } from './types/progress';
import { BrandLogo } from './components/BrandLogo';
import { CelebrationBurst } from './components/CelebrationBurst';
import { ModeSwitch } from './components/ModeSwitch';
import { CommandPalette } from './components/CommandPalette';
import { CreatorModal } from './components/CreatorModal';
import { MobileBottomSheet } from './components/MobileBottomSheet';
import { RemediationModal } from './components/RemediationModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ToastContainer, type ToastItem } from './components/Toast';
import { HomePage } from './pages/HomePage';
import { SubjectPage } from './pages/SubjectPage';
import { LecturePage } from './pages/LecturePage';
import { ExplorePage } from './pages/ExplorePage';
import { AssessmentPage } from './pages/AssessmentPage';
import { MistakeVaultPage } from './pages/MistakeVaultPage';
import { ExamPage } from './pages/ExamPage';
import { LabPage } from './pages/LabPage';

interface RemediationState {
  open: boolean;
  subjectId: string;
  skillId: string;
  consecutiveWrong: number;
}

export default function App() {
  const { route, navigate } = useHashRoute();
  const [progress, setProgress] = useState<StudentProgress>(() => loadProgress());
  const [mistakeVault, setMistakeVault] = useState<MistakeVaultMap>(() => loadMistakeVault());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(false);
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

  // Global Ctrl+K / Cmd+K Command Palette shortcut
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
          pushToast('تم الإتقان وشلناه من الكراسة!', 'success');
        }
        return result.vault;
      });
    },
    [pushToast]
  );

  const handleClearVault = useCallback(() => {
    setMistakeVault(clearMistakeVaultStorage());
  }, []);

  const vaultCount = useMemo(() => Object.keys(mistakeVault).length, [mistakeVault]);

  const handleModeChange = useCallback(
    (studyMode: StudyMode) => {
      updateProgress({
        ...progress,
        preferences: { ...progress.preferences, studyMode },
      });
      pushToast(
        studyMode === 'explore' ? 'تم التبديل لوضع الاستكشاف' : 'تم التبديل لوضع المسار',
        'info'
      );
      if (studyMode === 'explore' && route.name !== 'explore') {
        navigate({ name: 'explore' });
      } else if (studyMode === 'course' && route.name === 'explore') {
        navigate({ name: 'home' });
      }
    },
    [progress, updateProgress, pushToast, route.name, navigate]
  );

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

  const handleTriggerRemediation = useCallback(
    (subjectId: string, skillId: string, consecutiveWrong: number) => {
      setRemediation({
        open: true,
        subjectId,
        skillId,
        consecutiveWrong,
      });
    },
    []
  );

  const handleOpenSkillRemediation = useCallback(
    (subjectId: string, skillId: string) => {
      const metric = progress.skillMetrics[skillId];
      setRemediation({
        open: true,
        subjectId,
        skillId,
        consecutiveWrong: metric?.consecutiveWrong ?? 2,
      });
    },
    [progress.skillMetrics]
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
      pushToast('تم تصفية التنبيه — عاش عليك!', 'success');
    },
    [progress, remediation.subjectId, updateProgress, pushToast]
  );

  const handleReset = useCallback(() => {
    setProgress(resetProgress());
    pushToast('تم تصفير كل التقدم المحفوظ على جهازك', 'warning');
  }, [pushToast]);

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
    if (route.name === 'explore') {
      return [{ label: 'استكشاف' }];
    }
    if (route.name === 'assessment') {
      return [{ label: 'مركز الكويزات' }];
    }
    if (route.name === 'mistakes') {
      return [{ label: 'كراسة الغلطات' }];
    }
    if (route.name === 'exam') {
      return [{ label: 'محاكي الامتحان' }];
    }
    if (route.name === 'lab') {
      return [{ label: 'مختبر Computing Tech' }];
    }
    if (route.name === 'subject') {
      const sub = getSubjectById(route.subjectId);
      return [{ label: sub?.code ?? sub?.title ?? route.subjectId }];
    }
    if (route.name === 'lesson') {
      const found = getLessonByIds(route.subjectId, route.lessonId);
      return [
        {
          label: found?.subject.code ?? found?.subject.title ?? route.subjectId,
          onClick: () => navigate({ name: 'subject', subjectId: route.subjectId }),
        },
        { label: found?.lesson.title ?? route.lessonId },
      ];
    }
    return null;
  }, [route, navigate]);

  const activeSkillInfo = remediation.skillId
    ? getSkillById(remediation.skillId)
    : undefined;

  const containerWidth =
    route.name === 'subject' || route.name === 'lesson' ? 'max-w-[1440px]' : 'max-w-6xl';

  return (
    <div className="min-h-screen flex flex-col bg-[#070B14] text-[#F8FAFC] relative">
      {/* Minimal Print Header (only visible on print / PDF export) */}
      <div className="print-only-header">
        <strong>FINALIDO</strong> — Term 1 Study Sheet · SIM Department, Alexandria University
      </div>

      {/* Ambient architectural dot-grid + living slowly drifting aurora glow blobs */}
      <div
        aria-hidden="true"
        className="print-hide pointer-events-none fixed inset-0 bg-tech-grid opacity-60"
      />
      <div
        aria-hidden="true"
        className="print-hide pointer-events-none fixed inset-x-0 top-0 h-[660px] overflow-hidden"
      >
        <div className="aurora-blob-blue absolute -top-44 left-[6%] w-[520px] h-[520px] rounded-full blur-3xl" />
        <div className="aurora-blob-indigo absolute -top-52 right-[4%] w-[500px] h-[500px] rounded-full blur-3xl" />
        <div className="aurora-blob-cyan absolute top-12 left-[36%] w-[440px] h-[380px] rounded-full blur-3xl" />
      </div>

      {/* Sleek Persistent Top Navbar */}
      <header className="print-hide sticky top-0 z-40 h-14 sm:h-16 border-b border-white/[0.07] bg-[#070B14]/82 backdrop-blur-xl">
        <div className={`${containerWidth} mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4`}>
          {/* Left: Logo + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate({ name: 'home' })}
              className="whitespace-nowrap shrink-0 cursor-pointer focus-visible:rounded-md"
              aria-label="FINALIDO الرئيسية"
            >
              <BrandLogo size="sm" />
            </button>

            {breadcrumb && (
              <nav
                aria-label="مسار التنقل"
                className="hidden sm:flex items-center gap-1.5 text-xs text-[#94A3B8] min-w-0 pl-2.5 border-l border-white/[0.12]"
              >
                {breadcrumb.map((crumb, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 min-w-0">
                    {i > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />}
                    {crumb.onClick ? (
                      <button
                        type="button"
                        onClick={crumb.onClick}
                        className="hover:text-[#F8FAFC] transition-colors truncate max-w-[140px] cursor-pointer"
                      >
                        {crumb.label}
                      </button>
                    ) : (
                      <span className="text-[#E2E8F0] font-medium truncate max-w-[210px]">
                        {crumb.label}
                      </span>
                    )}
                  </span>
                ))}
              </nav>
            )}
          </div>

          {/* Center: المسار / استكشاف segmented pill switch (desktop) */}
          <div className="hidden md:flex items-center justify-center shrink-0">
            <ModeSwitch
              mode={progress.preferences.studyMode}
              onChange={handleModeChange}
              language={progress.preferences.language}
            />
          </div>

          {/* Right: Ctrl+K trigger + Settings + Mobile Sheet button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              dir="rtl"
              onClick={() => setPaletteOpen(true)}
              aria-label="بحث سريع"
              className="hidden sm:inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-white/[0.09] bg-[#0F1624]/90 text-xs text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
              <span className="hidden lg:inline font-medium">بحث سريع</span>
              <kbd className="ltr-isolate font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#070B14] border border-white/[0.08] text-[#94A3B8]">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="الإعدادات"
              title="الإعدادات"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/[0.09] bg-[#0F1624]/90 text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-colors cursor-pointer shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              aria-label="فتح القائمة"
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/[0.09] bg-[#0F1624]/90 text-[#F8FAFC] cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content with smooth route fade + slide transitions */}
      <main className={`relative z-10 flex-1 w-full ${containerWidth} mx-auto px-4 sm:px-6 pt-4`}>
        <div
          key={
            route.name === 'subject'
              ? `subject-${route.subjectId}`
              : route.name === 'lesson'
              ? `lesson-${route.subjectId}-${route.lessonId}`
              : route.name === 'assessment'
              ? `assessment-${route.mode ?? 'default'}-${route.subjectId ?? ''}-${route.lessonId ?? ''}-${route.skillId ?? ''}`
              : route.name
          }
          className="animate-page-enter"
        >
          {route.name === 'home' && (
            <HomePage
              progress={progress}
              vaultCount={vaultCount}
              onNavigate={navigate}
              onOpenCommandPalette={() => setPaletteOpen(true)}
              onOpenCreatorModal={() => setCreatorOpen(true)}
              onOpenSkillRemediation={handleOpenSkillRemediation}
              onToast={pushToast}
            />
          )}

          {route.name === 'subject' && (
            <SubjectPage
              subjectId={route.subjectId}
              progress={progress}
              onNavigate={navigate}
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

          {route.name === 'explore' && (
            <ExplorePage
              initialQuery={route.query}
              initialFilter={route.filter}
              progress={progress}
              vaultCount={vaultCount}
              onNavigate={navigate}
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
              vault={mistakeVault}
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
        </div>
      </main>

      {/* Minimal Sleek Footer */}
      <footer
        dir="rtl"
        className="print-hide relative z-10 border-t border-white/[0.07] bg-[#070B14]/90 backdrop-blur-md pt-6 pb-20 md:pb-6"
      >
        <div className={`${containerWidth} mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#94A3B8]`}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 font-semibold text-[#E2E8F0]">
              <img
                src="/logo-icon.png"
                alt="FINALIDO"
                width={22}
                height={22}
                className="w-5.5 h-5.5 rounded-md object-cover ring-1 ring-white/10"
              />
              <span dir="ltr" className="ltr-isolate font-display">FINALIDO</span>
              <span className="text-[#64748B]">—</span>
              <span>فاينل الترم الأول</span>
            </span>

            <button
              type="button"
              dir="ltr"
              onClick={() => setCreatorOpen(true)}
              className="ltr-isolate inline-flex items-center gap-1 text-[11px] font-medium text-[#22D3EE] hover:text-[#67E8F9] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>Who made this peak?</span>
            </button>
          </div>

          <p className="leading-relaxed text-right">
            لو لقيت غلطة أو معاك ماتريال زيادة، بلّغنا من داخل أي درس.
          </p>
        </div>
      </footer>

      {/* Compact Mobile Bottom Navigation Bar */}
      <nav
        dir="rtl"
        aria-label="التنقل السريع"
        className="print-hide md:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-white/[0.08] bg-[#070B14]/92 backdrop-blur-xl px-1 grid grid-cols-5 items-center"
      >
        {[
          { label: 'الرئيسية', icon: Home, active: route.name === 'home', onClick: () => navigate({ name: 'home' }) },
          {
            label: 'المواد',
            icon: BookOpen,
            active: route.name === 'subject' || route.name === 'lesson',
            onClick: handleSubjectsNav,
          },
          { label: 'المختبر', icon: Cpu, active: route.name === 'lab', onClick: () => navigate({ name: 'lab', tab: 'converter' }) },
          { label: 'الامتحان', icon: Timer, active: route.name === 'exam', onClick: () => navigate({ name: 'exam' }) },
          {
            label: 'الغلطات',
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
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                item.active ? 'text-[#22D3EE]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <span className="relative">
                <Icon className="w-4 h-4" aria-hidden="true" />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="ltr-isolate absolute -top-1.5 -left-2.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#F59E0B] text-[#070B14] font-mono text-[9px] font-bold flex items-center justify-center tabular-nums leading-none">
                    {item.badge > 99 ? '99' : item.badge}
                  </span>
                )}
              </span>
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Raycast-style Ctrl+K Command Palette */}
      <CommandPalette
        open={paletteOpen}
        progress={progress}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Creator Modal */}
      <CreatorModal open={creatorOpen} onClose={() => setCreatorOpen(false)} />

      {/* Mobile Bottom-Sheet Navigation */}
      <MobileBottomSheet
        open={mobileSheetOpen}
        activeRoute={route}
        studyMode={progress.preferences.studyMode}
        language={progress.preferences.language}
        vaultCount={vaultCount}
        onClose={() => setMobileSheetOpen(false)}
        onNavigate={navigate}
        onSubjectsClick={handleSubjectsNav}
        onModeChange={handleModeChange}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Interactive Weak-Skill Trigger Modal */}
      <RemediationModal
        open={remediation.open}
        skill={activeSkillInfo?.skill ?? null}
        subjectTitle={activeSkillInfo?.subject.title}
        consecutiveWrong={remediation.consecutiveWrong}
        language={progress.preferences.language}
        onClose={() => setRemediation((r) => ({ ...r, open: false }))}
        onStartMiniQuiz={handleStartMiniQuizFromModal}
        onMarkReviewed={handleMarkSkillReviewed}
      />

      {/* Settings, Sound, PWA & Local Backup Drawer */}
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
          pushToast('تم استرجاع النسخة الاحتياطية بنجاح', 'success');
        }}
        onResetProgress={handleReset}
      />

      {/* Celebration Confetti Burst */}
      <CelebrationBurst burstKey={celebrationKey} />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
