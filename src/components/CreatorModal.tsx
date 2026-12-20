import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, FileCheck2, Sparkles, X, Zap } from 'lucide-react';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import { useLanguage } from '../i18n/LanguageContext';

interface CreatorModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreatorModal({ open, onClose }: CreatorModalProps) {
  const { isRTL, t } = useLanguage();
  const { rendered, closing } = useAnimatedMount(open, 180);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!rendered) return null;

  const highlights = [
    { label: t.creator.highlight1, icon: BookOpen },
    { label: t.creator.highlight2, icon: FileCheck2 },
    { label: t.creator.highlight3, icon: Zap },
  ];

  return createPortal(
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-[#070B14]/92 md:bg-[#070B14]/84 md:backdrop-blur-sm ${
        closing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="creator-modal-title"
      aria-label={t.creator.modalAria}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`relative z-10 my-auto w-full max-w-[420px] sm:max-w-[460px] max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#0F1624]/98 md:bg-[#0F1624]/95 md:backdrop-blur-sm shadow-2xl shadow-black/70 ${
          closing ? 'animate-modal-spring-out' : 'animate-modal-spring-in'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-56 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.18)_0%,transparent_70%)]" />
        </div>

        <div className="relative p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.creator.madeBy}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.1] bg-[#070B14]/80 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.2] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex justify-center">
            <img
              src={`${import.meta.env.BASE_URL}mascot/lido-peak.png`}
              alt="Lido mascot"
              draggable={false}
              decoding="async"
              className="w-32 h-32 sm:w-36 sm:h-36 mx-auto object-contain select-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <h2
              id="creator-modal-title"
              dir="ltr"
              className="ltr-isolate font-display text-lg sm:text-xl font-extrabold text-[#F8FAFC] tracking-tight text-left"
            >
              Youssef Walid <span className="text-[#94A3B8] font-semibold">(LIDO)</span>
            </h2>

            <span
              dir="ltr"
              className="ltr-isolate shrink-0 inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold bg-[#06B6D4]/12 border border-[#06B6D4]/28 text-[#67E8F9]"
            >
              SIM · G12
            </span>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#070B14]/75 p-3 sm:p-3.5">
            <p className="text-[13px] sm:text-sm text-[#E2E8F0] leading-relaxed">
              {t.creator.tagline}
            </p>
            <div className="h-px bg-white/[0.06] my-2.5" />
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {isRTL
                ? 'لو لقيت أي غلطة أو معاك ملخصات زيادة، بلّغنا من داخل أي درس — وبالتوفيق لينا كلنا في الفاينل!'
                : 'Spotted a typo or have extra notes? Reach out from any lecture — good luck to everyone in finals!'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {highlights.map(({ label, icon: Icon }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-white/[0.04] border border-white/[0.08] text-[#CBD5E1]"
              >
                <Icon className="w-3 h-3 text-[#22D3EE] shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </span>
            ))}
          </div>

          <div className="pt-0.5 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="active:scale-[0.97] px-5 py-1.5 rounded-xl text-xs font-bold border border-white/[0.12] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/55 hover:bg-[#141D2F] transition-colors cursor-pointer"
            >
              {t.creator.closeBtn}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
