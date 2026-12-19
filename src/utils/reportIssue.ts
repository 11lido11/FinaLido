import { SITE_CONFIG } from '../config/site';

export interface IssueReportContext {
  subject?: string;
  itemType: 'Lecture' | 'Quiz Question' | 'Exam Question';
  itemId: string;
  title?: string;
  url?: string;
}

export function buildReportMessage(ctx: IssueReportContext): string {
  const currentUrl =
    ctx.url ?? (typeof window !== 'undefined' ? window.location.href : '');
  const lines = [
    `[${SITE_CONFIG.name} Issue Report]`,
    `Type: ${ctx.itemType}`,
    ctx.subject ? `Subject: ${ctx.subject}` : null,
    `ID: ${ctx.itemId}`,
    ctx.title ? `Title: ${ctx.title}` : null,
    currentUrl ? `Link: ${currentUrl}` : null,
    'Issue details: ',
  ].filter(Boolean);
  return lines.join('\n');
}

export function buildWhatsAppUrl(message: string): string {
  const cleanNum = SITE_CONFIG.whatsappNumber.replace(/\D/g, '');
  const encoded = encodeURIComponent(message);
  return cleanNum
    ? `https://wa.me/${cleanNum}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
