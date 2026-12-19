import { useRef, useState } from 'react';
import { Download, Languages, RotateCcw, Smartphone, Upload, X } from 'lucide-react';
import type { StudentProgress, UILanguage } from '../types/progress';
import { exportProgressJSON, parseImportedProgress } from '../engine/storage';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SettingsDrawerProps {
  open: boolean;
  progress: StudentProgress;
  onClose: () => void;
  onLanguageChange: (lang: UILanguage) => void;
  onImportProgress: (next: StudentProgress) => void;
  onResetProgress: () => void;
}

export function SettingsDrawer({
  open,
  progress,
  onClose,
  onLanguageChange,
  onImportProgress,
  onResetProgress,
}: SettingsDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const pwa = usePWAInstall();

  if (!open) return null;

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
    setStatusMessage({ type: 'ok', text: 'Backup file saved.' });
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
        setStatusMessage({ type: 'ok', text: 'Progress restored from backup file.' });
      } else {
        setStatusMessage({ type: 'error', text: result.error });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B0F19]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-drawer-title"
    >
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside className="w-full max-w-sm bg-[#131A29] border-l border-white/[0.08] h-full flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.07]">
          <h2 id="settings-drawer-title" className="text-base font-bold text-[#F8FAFC]">
            Study Settings &amp; Backup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#0B0F19] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Language / Direction toggle */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
              <Languages className="w-4 h-4 text-[#3B82F6]" aria-hidden="true" />
              <span>Explanation Language</span>
            </div>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Code blocks, formulas, and binary work always remain locked left-to-right.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onLanguageChange('bilingual')}
                className={`px-3 py-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  progress.preferences.language === 'bilingual'
                    ? 'border-[#3B82F6] bg-[#3B82F6] text-[#F8FAFC]'
                    : 'border-white/[0.08] bg-[#0B0F19] text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                AR + EN (Bilingual)
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange('en')}
                className={`px-3 py-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  progress.preferences.language === 'en'
                    ? 'border-[#3B82F6] bg-[#3B82F6] text-[#F8FAFC]'
                    : 'border-white/[0.08] bg-[#0B0F19] text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                English UI Focus
              </button>
            </div>
          </section>

          <hr className="border-white/[0.07]" />

          {/* Export / Import */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Progress Backup</h3>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Your progress is saved privately on this browser. Export a backup copy anytime to move across devices.
            </p>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border border-white/[0.08] bg-[#0B0F19] text-[#F8FAFC] hover:border-[#3B82F6]/60 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Export Backup</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border border-white/[0.08] bg-[#0B0F19] text-[#F8FAFC] hover:border-[#3B82F6]/60 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Import Backup</span>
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
                  <span>Install App</span>
                </div>
                {pwa.isInstallable ? (
                  <>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      Add FINALIDO to your home screen for instant offline access before exams.
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        const accepted = await pwa.install();
                        if (accepted) {
                          setStatusMessage({ type: 'ok', text: 'FINALIDO installed! Launch it from your home screen.' });
                        }
                      }}
                      className="btn-primary-tech w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Install App</span>
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-[#94A3B8] leading-relaxed rounded-lg border border-white/[0.08] bg-[#0B0F19] p-3">
                    On iPhone/iPad: tap <strong className="text-[#F8FAFC]">Share</strong> in Safari, then choose <strong className="text-[#F8FAFC]">Add to Home Screen</strong>.
                  </p>
                )}
              </section>
            </>
          )}

          <hr className="border-white/[0.07]" />

          {/* Safe Reset Progress */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Reset Progress</h3>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Clears completed lessons, bookmarks, quiz history, and skill mastery metrics from this browser.
            </p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border border-[#EF4444]/40 bg-[#EF4444]/10 text-[#EF4444] hover:border-[#EF4444] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset All Progress</span>
              </button>
            ) : (
              <div className="rounded-lg border border-[#EF4444]/50 bg-[#EF4444]/10 p-3.5 space-y-3">
                <p className="text-xs font-medium text-[#F8FAFC]">
                  Are you sure? This cannot be undone unless you exported a backup.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 rounded-md text-xs font-medium border border-white/[0.08] bg-[#0B0F19] text-[#F8FAFC] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                      setStatusMessage({ type: 'ok', text: 'All local progress has been reset.' });
                    }}
                    className="px-3 py-2 rounded-md text-xs font-semibold bg-[#EF4444] text-[#F8FAFC] hover:bg-[#DC2626] cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                </div>
              </div>
            )}
          </section>

          {statusMessage && (
            <div
              role="status"
              className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                statusMessage.type === 'ok'
                  ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#34D399]'
                  : 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#EF4444]'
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
