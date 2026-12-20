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
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B14]/82 backdrop-blur-md ${
        closing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="creator-modal-title"
      aria-label={t.creator.modalAria}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`relative z-10 w-full max-w-md rounded-2xl border border-white/[0.12] bg-[#0F1624]/95 backdrop-blur-xl shadow-2xl shadow-black/70 overflow-hidden ${
          closing ? 'animate-modal-spring-out' : 'animate-modal-spring-in'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-40 rounded-full bg-[#06B6D4]/16 blur-3xl"
        />

        <div className="relative flex items-center justify-between px-6 pt-5 pb-2">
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

        <div className="relative px-6 pb-6 pt-1 space-y-5">
          <div className="flex justify-center">
            <img
              src="/logo-full.jpeg"
              alt="FINALIDO Study Platform"
              className="max-w-[220px] w-full rounded-2xl border border-white/10 mx-auto shadow-[0_12px_36px_-12px_rgba(34,211,238,0.3)]"
            />
          </div>

          <div className="flex items-start justify-between gap-3">
            <h2
              id="creator-modal-title"
              dir="ltr"
              className="ltr-isolate font-display text-xl font-extrabold text-[#F8FAFC] tracking-tight pt-0.5 text-left"
            >
              Youssef Walid <span className="text-[#94A3B8] font-semibold">(LIDO)</span>
            </h2>

            <span
              dir="ltr"
              className="ltr-isolate shrink-0 mt-1 inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold bg-[#06B6D4]/12 border border-[#06B6D4]/28 text-[#67E8F9]"
            >
              SIM · G12
            </span>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#070B14]/75 p-4 space-y-2.5">
            <p className="text-sm text-[#E2E8F0] leading-[1.75]">{t.creator.tagline}</p>
            <div className="h-px bg-white/[0.06]" />
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {isRTL
                ? 'لو لقيت أي غلطة أو معاك ملخصات زيادة، بلّغنا من داخل أي درس — وبالتوفيق لينا كلنا في الفاينل!'
                : 'Spotted a typo or have extra notes? Reach out from any lecture — good luck to everyone in finals!'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {highlights.map(({ label, icon: Icon }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/[0.04] border border-white/[0.08] text-[#CBD5E1]"
              >
                <Icon className="w-3 h-3 text-[#22D3EE] shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </span>
            ))}
          </div>

          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="active:scale-[0.97] px-5 py-2 rounded-xl text-xs font-bold border border-white/[0.12] bg-[#070B14] text-[#F8FAFC] hover:border-[#06B6D4]/55 hover:bg-[#141D2F] transition-all cursor-pointer"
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
