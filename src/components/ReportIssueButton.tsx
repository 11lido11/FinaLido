import { useState } from 'react';
import { Check, Copy, MessageCircleWarning } from 'lucide-react';
import {
  buildReportMessage,
  buildWhatsAppUrl,
  type IssueReportContext,
} from '../utils/reportIssue';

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
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = buildReportMessage(context);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onToast?.('تم نسخ نص البلاغ', 'info');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast?.('النسخ التلقائي مش متاح في المتصفح ده', 'warning');
    }
  };

  const href = buildWhatsAppUrl(buildReportMessage(context));

  return (
    <div dir="rtl" className="print-hide inline-flex items-center gap-1.5 flex-wrap">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          onToast?.('بنفتح واتساب ومعاه تفاصيل البلاغ', 'info');
        }}
        className={`active:scale-[0.97] inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#10B981]/50 hover:bg-[#10B981]/12 transition-all whitespace-nowrap ${
          compact ? 'px-2.5 py-1 text-[11px] font-medium' : 'px-3 py-1.5 text-xs font-medium'
        }`}
      >
        <MessageCircleWarning className={compact ? 'w-3.5 h-3.5 shrink-0 text-[#34D399]' : 'w-3.5 h-3.5 shrink-0 text-[#34D399]'} aria-hidden="true" />
        <span>بلّغ عن مشكلة</span>
      </a>

      <button
        type="button"
        onClick={handleCopy}
        title="نسخ نص البلاغ"
        aria-label="نسخ نص البلاغ"
        className={`active:scale-[0.97] inline-flex items-center gap-1 rounded-lg border border-white/[0.07] bg-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.16] transition-all cursor-pointer ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        }`}
      >
        {copied ? (
          <>
            <Check className="w-3 h-3 text-[#10B981]" aria-hidden="true" />
            <span className="text-[#34D399]">اتنسخ</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">نسخ</span>
          </>
        )}
      </button>
    </div>
  );
}
