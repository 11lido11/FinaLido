export const LIDO_WHATSAPP_DIGITS = '201552376153';
export const LIDO_WHATSAPP_DISPLAY = '+20 155 237 6153';

export type QuestionIssueType = 'wrong_answer' | 'text_rtl' | 'explanation' | 'other';

export interface QuestionIssueReportContext {
  subjectTitle: string;
  subjectId: string;
  questionId: string;
  /** Optional lesson/module ID or view mode (e.g., "Quiz", "Exam", "Mistake Vault", or lesson ID). */
  location?: string;
  stem: string;
}

export function buildLidoWhatsAppUrl(message: string): string {
  return `https://wa.me/${LIDO_WHATSAPP_DIGITS}?text=${encodeURIComponent(message)}`;
}

/**
 * Strip HTML tags, math delimiters, and extra whitespace from a question stem
 * so WhatsApp pre-filled links remain short and readable.
 */
export function stripStemPreview(raw: string, maxLen = 80): string {
  const cleaned = raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/\\(?:text|mathrm|mathbf|textit)\{([^}]*)\}/g, '$1')
    .replace(/\$\$|\\\[|\\\]|\\\(|\\\)|\$/g, '')
    .replace(/\\([a-zA-Z]+)/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLen - 1)).trimEnd()}…`;
}

export function buildQuestionIssueMessage(params: {
  context: QuestionIssueReportContext;
  issueTypeLabel: string;
  note?: string;
}): string {
  const { context, issueTypeLabel, note } = params;
  const preview = stripStemPreview(context.stem, 80);
  const trimmedNote = (note ?? '').trim().slice(0, 200);

  const lines = [
    'FINALIDO — Question Issue Report',
    `Subject: ${context.subjectTitle} (${context.subjectId})`,
    `Question ID: ${context.questionId}`,
    context.location ? `Context: ${context.location}` : null,
    `Issue: ${issueTypeLabel}`,
    preview ? `Preview: ${preview}` : null,
    trimmedNote ? `Note: ${trimmedNote}` : null,
  ].filter((line): line is string => Boolean(line));

  return lines.join('\n');
}
