import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, MessageCircle, Share2, Swords, X } from 'lucide-react';
import type { QuizAnswerRecord } from '../types/progress';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import { useLanguage } from '../i18n/LanguageContext';
import {
  buildDuelShareUrl,
  DUEL_NAME_MAX_LEN,
  encodeDuelPayload,
  formatDuelClock,
  loadDuelPlayerName,
  prepareDuelPayloadFromAttempt,
  saveDuelPlayerName,
} from '../utils/duelCodec';

interface DuelShareModalProps {
  open: boolean;
  subjectId: string;
  answers: readonly QuizAnswerRecord[];
  elapsedSeconds: number;
  onClose: () => void;
  onToast?: (message: string, variant?: 'success' | 'info' | 'warning') => void;
}

export function DuelShareModal({
  open,
  subjectId,
  answers,
  elapsedSeconds,
  onClose,
  onToast,
}: DuelShareModalProps) {
  const { lang, isRTL, t } = useLanguage();
  const [name, setName] = useState(() => loadDuelPlayerName());
  const [copied, setCopied] = useState(false);
  const titleId = useId();
  const inputId = useId();
  const { rendered, closing } = useAnimatedMount(open, 150);

  useEffect(() => {
    if (open) {
      setName(loadDuelPlayerName());
      setCopied(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  const { payload, trimmedFrom } = useMemo(
    () =>
      prepareDuelPayloadFromAttempt({
        subjectId,
        name,
        answers,
        elapsedSeconds,
        fallbackName: t.duel.defaultPlayerName,
      }),
    [subjectId, name, answers, elapsedSeconds, t.duel.defaultPlayerName]
  );

  const shareUrl = useMemo(() => {
    if (payload.q.length === 0) return '';
    try {
      const encoded = encodeDuelPayload(payload);
      return buildDuelShareUrl(encoded);
    } catch {
      return '';
    }
  }, [payload]);

  const timeFormatted = formatDuelClock(payload.t);
  const whatsappText = useMemo(
    () =>
      t.duel.whatsappMessage(
        payload.n,
        payload.sc,
        payload.q.length,
        timeFormatted,
        shareUrl
      ),
    [t.duel, payload.n, payload.sc, payload.q.length, timeFormatted, shareUrl]
  );
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    if (!shareUrl) return;
    saveDuelPlayerName(name);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onToast?.(t.duel.copiedLink, 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast?.(t.duel.copyFailed, 'warning');
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || !canNativeShare) return;
    saveDuelPlayerName(name);
    try {
      await navigator.share({
        title: `FINALIDO — ${t.duel.introBadge}`,
        text: whatsappText,
        url: shareUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  if (!rendered) return null;

  return createPortal(
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      onClick={(e) => e.stopPropagation()}
      className={`modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-[#070B14]/92 ${
        closing ? 'animate-modal-backdrop-out pointer-events-none' : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-label={t.duel.modalAria}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`modal-surface relative z-10 my-auto w-full max-w-[460px] rounded-2xl border border-white/[0.12] bg-[#0F1624] shadow-2xl shadow-black/70 overflow-hidden ${
          closing ? 'animate-modal-spring-out pointer-events-none' : 'animate-modal-spring-in'
        }`}
      >
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#06B6D4]/14 border border-[#06B6D4]/35 flex items-center justify-center shrink-0 text-[#22D3EE]">
                <Swords className="w-4.5 h-4.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-display text-base sm:text-lg font-bold text-[#F8FAFC] leading-snug"
                >
                  {t.duel.modalTitle}
                </h2>
                <p className="text-[11.5px] text-[#94A3B8] tabular-nums">
                  <span dir="ltr" className="ltr-isolate font-mono font-semibold text-[#22D3EE]">
                    {payload.sc} / {payload.q.length}
                  </span>
                  <span className="mx-1.5 opacity-50">·</span>
                  <span dir="ltr" className="ltr-isolate font-mono">
                    {timeFormatted}
                  </span>
                </p>
              </div>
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

          {trimmedFrom !== null && (
            <div className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 text-xs text-[#FBBF24] leading-relaxed">
              {t.duel.trimmedNote(trimmedFrom, payload.q.length)}
            </div>
          )}

          {/* Player Name Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={inputId} className="text-xs font-semibold text-[#CBD5E1]">
                {t.duel.nameLabel}
              </label>
              <span dir="ltr" className="ltr-isolate font-mono text-[10px] text-[#94A3B8] tabular-nums">
                {name.length}/{DUEL_NAME_MAX_LEN}
              </span>
            </div>
            <input
              id={inputId}
              type="text"
              dir="auto"
              maxLength={DUEL_NAME_MAX_LEN}
              value={name}
              onChange={(e) => {
                const next = e.target.value.slice(0, DUEL_NAME_MAX_LEN);
                setName(next);
                saveDuelPlayerName(next);
              }}
              placeholder={t.duel.namePlaceholder}
              className="w-full rounded-xl border border-white/[0.12] bg-[#070B14] px-3 py-2 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#06B6D4] focus:outline-none"
            />
          </div>

          {/* Link Preview */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#CBD5E1]">
              {t.duel.linkLabel}
            </span>
            <input
              type="text"
              readOnly
              dir="ltr"
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="ltr-isolate w-full rounded-xl border border-white/[0.08] bg-[#070B14]/80 px-3 py-2 font-mono text-[11px] text-[#94A3B8] focus:outline-none focus:border-[#06B6D4]/50"
            />
          </div>

          {/* Share Actions */}
          <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="btn-primary-tech active:scale-[0.97] flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{copied ? t.duel.copiedLink : t.duel.copyLink}</span>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => saveDuelPlayerName(name)}
              className="active:scale-[0.97] flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#10B981] text-[#070B14] hover:bg-[#059669] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.duel.shareWhatsapp}</span>
            </a>

            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                aria-label={t.duel.shareNative}
                title={t.duel.shareNative}
                className="active:scale-[0.97] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.12] bg-[#070B14] text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">{t.duel.shareNative}</span>
              </button>
            )}
          </div>

          <p className="text-[11px] text-[#64748B] text-center">
            {lang === 'ar'
              ? 'الرابط بيشتغل بدون سيرفر — ابعته لأي صاحب على واتساب أو تيليجرام.'
              : t.duel.clientNote}
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
