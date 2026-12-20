import { useState } from 'react';
import { Check, Copy, MessageCircleWarning } from 'lucide-react';
import {
  buildReportMessage,
  buildWhatsAppUrl,
  type IssueReportContext,
} from '../utils/reportIssue';
import { useLanguage } from '../i18n/LanguageContext';

interface ReportIssueButtonProps {
  context: IssueReportContext;
  onToast?: (message: string, variant?: 'success' | 'info' | 'warning') => void;
  compact?: boolean;
}

export function ReportIssueButton({
  context,
  onToast,
  compact = false,
}: ReportIssueButtonProps) {
  const { isRTL, t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = buildReportMessage(context);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onToast?.(isRTL ? 'تم نسخ نص البلاغ' : 'Report message copied', 'info');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast?.(t.common.copyUnavailable, 'warning');
    }
  };

  const href = buildWhatsAppUrl(buildReportMessage(context));

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="print-hide inline-flex items-center gap-1.5 flex-wrap">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        title={t.reportIssue.tooltip}
        aria-label={t.reportIssue.ariaLabel}
        onClick={() => {
          onToast?.(
            isRTL ? 'بنفتح واتساب ومعاه تفاصيل البلاغ' : 'Opening WhatsApp with issue details',
            'info'
          );
        }}
        className={`active:scale-[0.97] inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#10B981]/50 hover:bg-[#10B981]/12 transition-colors whitespace-nowrap ${
          compact ? 'px-2.5 py-1 text-[11px] font-medium' : 'px-3 py-1.5 text-xs font-medium'
        }`}
      >
        <MessageCircleWarning className="w-3.5 h-3.5 shrink-0 text-[#34D399]" aria-hidden="true" />
        <span>{t.reportIssue.label}</span>
      </a>

      <button
        type="button"
        onClick={handleCopy}
        title={t.common.copy}
        aria-label={t.common.copy}
        className={`active:scale-[0.97] inline-flex items-center gap-1 rounded-lg border border-white/[0.07] bg-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.16] transition-colors cursor-pointer ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        }`}
      >
        {copied ? (
          <>
            <Check className="w-3 h-3 text-[#10B981]" aria-hidden="true" />
            <span className="text-[#34D399]">{t.common.copied}</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">{t.common.copy}</span>
          </>
        )}
      </button>
    </div>
  );
}
