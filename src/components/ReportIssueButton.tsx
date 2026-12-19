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
      onToast?.('Copied report text to clipboard', 'info');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast?.('Unable to copy automatically', 'warning');
    }
  };

  const href = buildWhatsAppUrl(buildReportMessage(context));

  return (
    <div className="print-hide inline-flex items-center gap-1.5 flex-wrap">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          onToast?.('Opening WhatsApp with pre-filled report details', 'info');
        }}
        className={`active:scale-[0.97] inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.025] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#10B981]/45 hover:bg-[#10B981]/10 transition-all whitespace-nowrap ${
          compact ? 'px-2.5 py-1 text-[11px] font-medium' : 'px-3 py-1.5 text-xs font-medium'
        }`}
      >
        <MessageCircleWarning className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} aria-hidden="true" />
        <span>Report Issue</span>
      </a>

      <button
        type="button"
        onClick={handleCopy}
        title="Copy report text"
        aria-label="Copy issue report text"
        className={`active:scale-[0.97] inline-flex items-center gap-1 rounded-lg border border-white/[0.07] bg-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.16] transition-all cursor-pointer ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        }`}
      >
        {copied ? (
          <>
            <Check className="w-3 h-3 text-[#10B981]" aria-hidden="true" />
            <span className="text-[#34D399]">Copied</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">Copy report</span>
          </>
        )}
      </button>
    </div>
  );
}
