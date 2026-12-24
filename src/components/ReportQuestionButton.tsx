import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Flag, MessageCircle, X } from 'lucide-react';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import { useLanguage } from '../i18n/LanguageContext';
import {
  buildLidoWhatsAppUrl,
  buildQuestionIssueMessage,
  stripStemPreview,
  type QuestionIssueReportContext,
  type QuestionIssueType,
} from '../utils/whatsapp';

interface ReportQuestionButtonProps {
  context: QuestionIssueReportContext;
  compact?: boolean;
  onToast?: (message: string, variant?: 'success' | 'info' | 'warning') => void;
}

const NOTE_MAX_LENGTH = 200;

export function ReportQuestionButton({
  context,
  compact = false,
  onToast,
}: ReportQuestionButtonProps) {
  const { isRTL, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [issueType, setIssueType] = useState<QuestionIssueType>('wrong_answer');
  const [note, setNote] = useState('');
  const titleId = useId();
  const noteId = useId();
  const { rendered, closing } = useAnimatedMount(open, 180);

  // Reset form state whenever the dialog opens for a fresh question
  useEffect(() => {
    if (open) {
      setIssueType('wrong_answer');
      setNote('');
    }
  }, [open, context.questionId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open]);

  const issueOptions = useMemo<Array<{ id: QuestionIssueType; label: string }>>(
    () => [
      { id: 'wrong_answer', label: t.reportQuestion.typeWrongAnswer },
      { id: 'text_rtl', label: t.reportQuestion.typeTextRtl },
      { id: 'explanation', label: t.reportQuestion.typeExplanation },
      { id: 'other', label: t.reportQuestion.typeOther },
    ],
    [t.reportQuestion]
  );

  const selectedLabel =
    issueOptions.find((o) => o.id === issueType)?.label ?? t.reportQuestion.typeWrongAnswer;

  const whatsappUrl = useMemo(() => {
    const message = buildQuestionIssueMessage({
      context,
      issueTypeLabel: selectedLabel,
      note,
    });
    return buildLidoWhatsAppUrl(message);
  }, [context, selectedLabel, note]);

  const stemPreview = useMemo(() => stripStemPreview(context.stem, 80), [context.stem]);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        title={t.reportQuestion.triggerTooltip}
        aria-label={t.reportQuestion.triggerAria}
        className={`print-hide active:scale-[0.97] inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#F59E0B]/45 hover:bg-[#F59E0B]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-2 py-1 text-[11px] font-medium' : 'px-2.5 py-1.5 text-xs font-medium'
        }`}
      >
        <Flag className="w-3.5 h-3.5 shrink-0 text-[#F59E0B]/85" aria-hidden="true" />
        <span className={compact ? 'hidden sm:inline' : ''}>{t.reportQuestion.triggerLabel}</span>
      </button>

      {rendered &&
        createPortal(
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            onClick={(e) => e.stopPropagation()}
            className={`modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-[#070B14]/92 ${
              closing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-label={t.reportQuestion.modalAria}
          >
            <div
              className="fixed inset-0"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div
              className={`modal-surface relative z-10 my-auto w-full max-w-[420px] rounded-2xl border border-white/[0.12] bg-[#0F1624] shadow-2xl shadow-black/70 overflow-hidden ${
                closing ? 'animate-modal-spring-out' : 'animate-modal-spring-in'
              }`}
            >
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-[#F59E0B]/12 border border-[#F59E0B]/30 flex items-center justify-center shrink-0 text-[#FBBF24]">
                      <Flag className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <h2
                      id={titleId}
                      className="font-display text-base sm:text-lg font-bold text-[#F8FAFC] leading-snug"
                    >
                      {t.reportQuestion.modalTitle}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label={t.common.close}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.1] bg-[#070B14]/80 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.2] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Compact Question Context Preview */}
                <div className="modal-inset rounded-xl border border-white/[0.08] bg-[#070B14]/75 p-3 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      dir={isRTL ? 'rtl' : 'ltr'}
                      className={`${isRTL ? '' : 'ltr-isolate '}font-semibold text-[#CBD5E1] truncate max-w-[60%]`}
                    >
                      {context.subjectTitle}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                      <span>{t.reportQuestion.questionIdLabel}:</span>
                      <code
                        dir="ltr"
                        className="ltr-isolate font-mono font-semibold text-[#22D3EE] bg-[#0F1624] border border-white/[0.08] px-1.5 py-0.5 rounded"
                      >
                        {context.questionId}
                      </code>
                    </span>
                  </div>
                  {stemPreview && (
                    <p
                      dir="ltr"
                      className="ltr-isolate text-[11px] text-[#94A3B8] leading-relaxed text-left truncate"
                    >
                      {stemPreview}
                    </p>
                  )}
                </div>

                {/* Quick Issue Type Chips */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-[#CBD5E1]">
                    {t.reportQuestion.issueTypeLabel}
                  </span>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.reportQuestion.issueTypeLabel}>
                    {issueOptions.map((opt) => {
                      const active = issueType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setIssueType(opt.id)}
                          className={`active:scale-[0.97] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[#F59E0B]/55 bg-[#F59E0B]/16 text-[#FBBF24]'
                              : 'border-white/[0.1] bg-[#070B14]/70 text-[#CBD5E1] hover:border-white/[0.2] hover:text-[#F8FAFC]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Short Note */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={noteId} className="text-xs font-semibold text-[#CBD5E1]">
                      {t.reportQuestion.noteLabel}
                    </label>
                    <span
                      dir="ltr"
                      className="ltr-isolate font-mono text-[10px] text-[#94A3B8] tabular-nums"
                    >
                      {note.length}/{NOTE_MAX_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id={noteId}
                    rows={2}
                    maxLength={NOTE_MAX_LENGTH}
                    value={note}
                    onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX_LENGTH))}
                    placeholder={t.reportQuestion.notePlaceholder}
                    dir="auto"
                    className="w-full rounded-xl border border-white/[0.1] bg-[#070B14] px-3 py-2 text-xs sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#06B6D4] focus:outline-none resize-none"
                  />
                </div>

                {/* Actions */}
                <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onToast?.(t.reportQuestion.openingToast, 'info')}
                    className="active:scale-[0.98] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#10B981] text-[#070B14] hover:bg-[#059669] transition-colors shadow-[0_4px_14px_-4px_rgba(16,185,129,0.55)]"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.reportQuestion.sendCta}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="active:scale-[0.98] px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/[0.12] bg-[#070B14] text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-white/[0.22] transition-colors cursor-pointer"
                  >
                    {t.common.close}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
