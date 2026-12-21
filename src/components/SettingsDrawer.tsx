import { useRef, useState } from 'react';
import {
  Download,
  Globe,
  Languages,
  Moon,
  RotateCcw,
  Smartphone,
  Sun,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { StudentProgress, UILanguage } from '../types/progress';
import { exportProgressJSON, parseImportedProgress } from '../engine/storage';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../context/ThemeContext';

interface SettingsDrawerProps {
  open: boolean;
  progress: StudentProgress;
  onClose: () => void;
  onLanguageChange: (lang: UILanguage) => void;
  onToggleSound?: (enabled: boolean) => void;
  onImportProgress: (next: StudentProgress) => void;
  onResetProgress: () => void;
}

export function SettingsDrawer({
  open,
  progress,
  onClose,
  onLanguageChange,
  onToggleSound,
  onImportProgress,
  onResetProgress,
}: SettingsDrawerProps) {
  const { lang, isRTL, setLang, t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const pwa = usePWAInstall();
  const { rendered, closing } = useAnimatedMount(open, 180);
  const soundEnabled = progress.preferences.soundEnabled !== false;

  if (!rendered) return null;

  const handleExport = () => {
    const json = exportProgressJSON(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `finalido-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatusMessage({ type: 'ok', text: t.settings.exportedToast });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportedProgress(text);
      if (result.ok) {
        onImportProgress(result.progress);
        setStatusMessage({ type: 'ok', text: t.settings.importedToast });
      } else {
        setStatusMessage({ type: 'error', text: result.error || t.settings.importErrorToast });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className={`fixed inset-0 z-50 flex justify-end bg-[#070B14]/90 ${
        closing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-drawer-title"
    >
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside
        className={`w-full max-w-sm bg-[#0F1624] h-full flex flex-col shadow-2xl shadow-black/60 ${
          isRTL
            ? `border-r border-white/[0.08] ${closing ? 'animate-drawer-out-left' : 'animate-drawer-in-left'}`
            : `border-l border-white/[0.08] ${closing ? 'animate-drawer-out-right' : 'animate-drawer-in-right'}`
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.07]">
          <h2 id="settings-drawer-title" className="text-base font-bold text-[#F8FAFC]">
            {t.settings.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.settings.closeAria}
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#070B14] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Site-wide UI Language */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
              <Globe className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
              <span>{t.settings.uiLanguageTitle}</span>
            </div>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {t.settings.uiLanguageDesc}
            </p>
            <div dir="ltr" className="ltr-isolate grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                aria-pressed={lang === 'ar'}
                onClick={() => setLang('ar')}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  lang === 'ar'
                    ? 'btn-primary-tech'
                    : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                AR · العربية
              </button>
              <button
                type="button"
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'btn-primary-tech'
                    : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                EN · English
              </button>
            </div>
          </section>

          <hr className="border-white/[0.07]" />

          {/* Theme Mode (Dark / Light) */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
              )}
              <span>{t.settings.themeTitle}</span>
            </div>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {t.settings.themeDesc}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                aria-pressed={theme === 'dark'}
                onClick={() => setTheme('dark')}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'btn-primary-tech'
                    : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.settings.themeDark}</span>
              </button>
              <button
                type="button"
                aria-pressed={theme === 'light'}
                onClick={() => setTheme('light')}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'btn-primary-tech'
                    : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.settings.themeLight}</span>
              </button>
            </div>
          </section>

          <hr className="border-white/[0.07]" />

          {/* Sound effects toggle */}
          {onToggleSound && (
            <>
              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    <span>{t.settings.soundTitle}</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={soundEnabled}
                    onClick={() => onToggleSound(!soundEnabled)}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer border ${
                      soundEnabled
                        ? 'bg-[#06B6D4] border-[#06B6D4]'
                        : 'bg-[#070B14] border-white/[0.15]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-4.5 h-4.5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
                        soundEnabled ? 'translate-x-0' : 'translate-x-5'
                      }`}
                    />
                  </button>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {t.settings.soundDesc}
                </p>
              </section>
              <hr className="border-white/[0.07]" />
            </>
          )}

          {/* Lesson Content Display Preference */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
              <Languages className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
              <span>{t.settings.lessonLangTitle}</span>
            </div>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {t.settings.lessonLangDesc}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onLanguageChange('bilingual')}
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  progress.preferences.language === 'bilingual'
                    ? 'btn-primary-tech'
                    : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {t.settings.lessonBilingual}
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange('en')}
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  progress.preferences.language === 'en'
                    ? 'btn-primary-tech'
                    : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {t.settings.lessonEnglishOnly}
              </button>
            </div>
          </section>

          <hr className="border-white/[0.07]" />

          {/* Export / Import */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">{t.settings.backupTitle}</h3>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {t.settings.backupDesc}
            </p>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.1] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/55 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
                <span>{t.settings.exportBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.1] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/55 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
                <span>{t.settings.importBtn}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          </section>

          {!pwa.isInstalled && (pwa.isInstallable || pwa.isIOS) && (
            <>
              <hr className="border-white/[0.07]" />
              <section className="space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                  <Smartphone className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
                  <span>{t.settings.pwaTitle}</span>
                </div>
                {pwa.isInstallable ? (
                  <>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      {t.settings.pwaDesc}
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        const accepted = await pwa.install();
                        if (accepted) {
                          setStatusMessage({ type: 'ok', text: t.settings.pwaInstalled });
                        }
                      }}
                      className="btn-primary-tech w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>{t.settings.pwaInstallBtn}</span>
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-[#94A3B8] leading-relaxed rounded-xl border border-white/[0.08] bg-[#070B14] p-3">
                    {t.settings.pwaHint}
                  </p>
                )}
              </section>
            </>
          )}

          <hr className="border-white/[0.07]" />

          {/* Safe Reset Progress */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">{t.settings.resetTitle}</h3>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {t.settings.resetDesc}
            </p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#EF4444]/40 bg-[#EF4444]/10 text-[#F87171] hover:border-[#EF4444] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{t.settings.resetBtn}</span>
              </button>
            ) : (
              <div className="rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/10 p-3.5 space-y-3">
                <p className="text-xs font-medium text-[#F8FAFC] leading-relaxed">
                  {t.settings.resetConfirmDesc}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 rounded-lg text-xs font-semibold border border-white/[0.1] bg-[#070B14] text-[#F8FAFC] cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                      setStatusMessage({ type: 'ok', text: t.settings.resetDoneToast });
                    }}
                    className="px-3 py-2 rounded-lg text-xs font-bold bg-[#EF4444] text-[#F8FAFC] hover:bg-[#DC2626] cursor-pointer"
                  >
                    {t.settings.resetConfirmBtn}
                  </button>
                </div>
              </div>
            )}
          </section>

          {statusMessage && (
            <div
              role="status"
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                statusMessage.type === 'ok'
                  ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#34D399]'
                  : 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FCA5A5]'
              }`}
            >
              {statusMessage.text}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
