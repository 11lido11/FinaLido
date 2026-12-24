import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MessageCircle, X } from 'lucide-react';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import { useLanguage } from '../i18n/LanguageContext';

export const LIDO_WHATSAPP_DIGITS = '201552376153';
export const LIDO_WHATSAPP_DISPLAY = '+20 155 237 6153';

export function buildLidoWhatsAppUrl(message: string): string {
  return `https://wa.me/${LIDO_WHATSAPP_DIGITS}?text=${encodeURIComponent(message)}`;
}

interface ContactLidoModalProps {
  open: boolean;
  onClose: () => void;
}

export function ContactLidoModal({ open, onClose }: ContactLidoModalProps) {
  const { lang, isRTL, t } = useLanguage();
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

  const whatsappUrl = buildLidoWhatsAppUrl(t.contact.prefillMessage);

  return createPortal(
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className={`modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-[#070B14]/92 ${
        closing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-lido-title"
      aria-label={t.contact.modalAria}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`modal-surface relative z-10 my-auto w-full max-w-[380px] sm:max-w-[420px] rounded-2xl border border-white/[0.12] bg-[#0F1624] shadow-2xl shadow-black/70 overflow-hidden ${
          closing ? 'animate-modal-spring-out' : 'animate-modal-spring-in'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-48 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.18)_0%,transparent_70%)]" />
        </div>

        <div className="relative p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="contact-lido-icon w-10 h-10 rounded-xl bg-[#10B981]/15 border border-[#10B981]/35 flex items-center justify-center shrink-0 text-[#34D399]">
                <MessageCircle className="w-5 h-5" aria-hidden="true" />
              </span>
              <h2
                id="contact-lido-title"
                className="font-display text-lg sm:text-xl font-extrabold text-[#F8FAFC] tracking-tight"
              >
                {lang === 'ar' ? (
                  t.contact.title
                ) : (
                  <>
                    Text <span dir="ltr" className="ltr-isolate">LIDO</span>
                  </>
                )}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.1] bg-[#070B14]/80 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.2] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <p className="modal-body-ink text-sm text-[#CBD5E1] leading-relaxed">
            {t.contact.message}
          </p>

          <div className="modal-inset rounded-xl border border-white/[0.08] bg-[#070B14]/75 px-4 py-3 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#94A3B8]">
              {t.contact.phoneLabel}
            </span>
            <span
              dir="ltr"
              className="ltr-isolate font-mono text-sm font-semibold text-[#F8FAFC] tabular-nums select-all"
            >
              {LIDO_WHATSAPP_DISPLAY}
            </span>
          </div>

          <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="active:scale-[0.98] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#10B981] text-[#070B14] hover:bg-[#059669] transition-colors shadow-[0_4px_14px_-4px_rgba(16,185,129,0.55)]"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.contact.ctaLabel}</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="active:scale-[0.98] px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.12] bg-[#070B14] text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-white/[0.22] transition-colors cursor-pointer"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
