import { useRef, useState } from 'react';
import {
  Download,
  Languages,
  RotateCcw,
  Smartphone,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { StudentProgress, UILanguage } from '../types/progress';
import { exportProgressJSON, parseImportedProgress } from '../engine/storage';
import { usePWAInstall } from '../hooks/usePWAInstall';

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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const pwa = usePWAInstall();
  const soundEnabled = progress.preferences.soundEnabled !== false;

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
    setStatusMessage({ type: 'ok', text: 'تم حفظ نسخة احتياطية من تقدمك.' });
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
        setStatusMessage({ type: 'ok', text: 'تم استرجاع تقدمك بنجاح.' });
      } else {
        setStatusMessage({ type: 'error', text: result.error });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex justify-end bg-[#070B14]/82 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-drawer-title"
    >
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside className="w-full max-w-sm bg-[#0F1624] border-r border-white/[0.08] h-full flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.07]">
          <h2 id="settings-drawer-title" className="text-base font-bold text-[#F8FAFC]">
            الإعدادات
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#070B14] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto flex-1">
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
                    <span>المؤثرات الصوتية</span>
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
                      className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-[#F8FAFC] transition-transform ${
                        soundEnabled ? 'left-0.5' : 'right-0.5'
                      }`}
                    />
                  </button>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  تشغيل صوت خفيف عند الإجابة الصح أو الغلط في الكويزات.
                </p>
              </section>
              <hr className="border-white/[0.07]" />
            </>
          )}

          {/* Language / Direction toggle */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
              <Languages className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
              <span>لغة الشرح داخل الدروس</span>
            </div>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              الأكواد والمعادلات والأرقام الثنائية دايماً ثابتة من الشمال لليمين.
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
                عربي + إنجليزي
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
                إنجليزي بس
              </button>
            </div>
          </section>

          <hr className="border-white/[0.07]" />

          {/* Export / Import */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">نسخة احتياطية من تقدمك</h3>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              تقدمك محفوظ على جهازك بس. تقدر تصدّر نسخة وتسترجعها في أي وقت على جهاز تاني.
            </p>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.1] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/55 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
                <span>تصدير نسخة احتياطية</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.1] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/55 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
                <span>استرجاع نسخة</span>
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
                  <span>تثبيت التطبيق</span>
                </div>
                {pwa.isInstallable ? (
                  <>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      ثبّت <span dir="ltr" className="ltr-isolate font-display font-semibold text-[#E2E8F0]">FINALIDO</span> على جهازك عشان يفتح معاك بسرعة حتى من غير نت.
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        const accepted = await pwa.install();
                        if (accepted) {
                          setStatusMessage({ type: 'ok', text: 'تم تثبيت التطبيق بنجاح!' });
                        }
                      }}
                      className="btn-primary-tech w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>تثبيت التطبيق</span>
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-[#94A3B8] leading-relaxed rounded-xl border border-white/[0.08] bg-[#070B14] p-3">
                    على آيفون/آيباد: دوس على زر <strong className="text-[#F8FAFC]">Share</strong> في <span dir="ltr" className="ltr-isolate">Safari</span> وبعدين اختار <strong className="text-[#F8FAFC]">Add to Home Screen</strong>.
                  </p>
                )}
              </section>
            </>
          )}

          <hr className="border-white/[0.07]" />

          {/* Safe Reset Progress */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">تصفير التقدم</h3>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              بيمسح الدروس المكتملة والعلامات المرجعية ونتائج الكويزات من المتصفح ده.
            </p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#EF4444]/40 bg-[#EF4444]/10 text-[#F87171] hover:border-[#EF4444] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>تصفير التقدم</span>
              </button>
            ) : (
              <div className="rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/10 p-3.5 space-y-3">
                <p className="text-xs font-medium text-[#F8FAFC] leading-relaxed">
                  متأكد؟ مش هتقدر ترجّع التقدم إلا لو معاك نسخة احتياطية.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 rounded-lg text-xs font-semibold border border-white/[0.1] bg-[#070B14] text-[#F8FAFC] cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                      setStatusMessage({ type: 'ok', text: 'تم تصفير كل التقدم على جهازك.' });
                    }}
                    className="px-3 py-2 rounded-lg text-xs font-bold bg-[#EF4444] text-[#F8FAFC] hover:bg-[#DC2626] cursor-pointer"
                  >
                    أيوه، صفّر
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
