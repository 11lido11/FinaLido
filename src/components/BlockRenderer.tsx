import { memo, useState } from 'react';
import { Check, Copy, Info, Lightbulb, AlertTriangle, AlertCircle } from 'lucide-react';
import type { ContentBlock } from '../types/curriculum';
import { useLanguage } from '../i18n/LanguageContext';
import { MathFormula, MathText } from './MathText';

interface BlockRendererProps {
  blocks: readonly ContentBlock[];
  language?: 'bilingual' | 'en';
  onCopied?: (label: string) => void;
}

const CodeBlockView = memo(function CodeBlockView({
  code,
  language,
  title,
  onCopied,
}: {
  code: string;
  language?: string;
  title?: string;
  onCopied?: (label: string) => void;
}) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      onCopied?.(t.lecture.copiedCode(title ?? (language ?? 'code')));
      setTimeout(() => setCopied(false), 1600);
    } catch {
      onCopied?.(t.lecture.copyFailed);
    }
  };

  return (
    <div
      dir="ltr"
      className="code-surface ltr-isolate rounded-xl border border-slate-400/15 bg-[#0B1120] overflow-hidden my-5 shadow-lg shadow-black/30"
    >
      <div className="code-surface-bar flex items-center justify-between gap-4 px-4 py-2.5 border-b border-slate-400/12 bg-[#162032]/85">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600/70" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600/50" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600/40" />
          </span>
          <span className="text-xs font-mono text-[#94A3B8] truncate">
            {title ?? language ?? 'code'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-slate-800/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          aria-label={t.lecture.copyCodeAria(title ?? 'code')}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
              <span className="text-[#22C55E]">{t.common.copied}</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.common.copy}</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 sm:p-5 overflow-x-auto text-[13px] leading-[1.7] font-mono text-[#E2E8F0]">
        <code>{code}</code>
      </pre>
    </div>
  );
});

/**
 * Safe declarative content block renderer with fail-safe KaTeX math support
 * (`$...$`, `$$...$$`, and auto-detected LaTeX in `formula` blocks).
 * Educational content stays bilingual (EN + AR) regardless of UI language toggle.
 */
export const BlockRenderer = memo(function BlockRenderer({
  blocks,
  language = 'bilingual',
  onCopied,
}: BlockRendererProps) {
  if (!blocks || blocks.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        const key = block.id ?? `${block.type}-${index}`;
        const effectiveDir =
          block.dir === 'rtl' && language === 'en' ? 'ltr' : block.dir ?? 'auto';

        switch (block.type) {
          case 'heading': {
            const cls =
              block.level === 2
                ? 'text-xl font-bold text-[#F8FAFC] pt-4 pb-1 tracking-tight border-b border-slate-400/12'
                : block.level === 3
                ? 'text-lg font-semibold text-[#F8FAFC] pt-2'
                : 'text-base font-semibold text-[#F8FAFC] pt-1';
            const Tag = block.level === 2 ? 'h2' : block.level === 3 ? 'h3' : 'h4';
            return (
              <Tag key={key} dir={effectiveDir} id={block.id} className={cls}>
                <MathText text={block.text} />
              </Tag>
            );
          }

          case 'paragraph':
            return (
              <p
                key={key}
                dir={effectiveDir}
                className={`text-[15px] leading-[1.85] text-[#E2E8F0] ${
                  effectiveDir === 'rtl'
                    ? 'text-right font-arabic'
                    : effectiveDir === 'ltr'
                    ? 'text-left'
                    : 'text-start'
                }`}
              >
                {block.text ? <MathText text={block.text} /> : null}
              </p>
            );

          case 'bullets': {
            const ListTag = block.ordered ? 'ol' : 'ul';
            return (
              <ListTag
                key={key}
                dir={effectiveDir}
                className={`space-y-2 text-[15px] leading-relaxed text-[#E2E8F0] ${
                  block.ordered ? 'list-decimal' : 'list-disc'
                } ${effectiveDir === 'rtl' ? 'pr-5 text-right font-arabic' : 'pl-5 text-left'}`}
              >
                {block.items.map((item, i) => (
                  <li key={i} className="ps-1">
                    <MathText text={item} />
                  </li>
                ))}
              </ListTag>
            );
          }

          case 'code':
            return (
              <CodeBlockView
                key={key}
                code={block.code}
                language={block.language}
                title={block.title}
                onCopied={onCopied}
              />
            );

          case 'formula':
            return (
              <div
                key={key}
                dir="ltr"
                className="ltr-isolate rounded-xl border border-[#3B82F6]/25 bg-gradient-to-br from-[#0B1120] to-[#162032] px-5 py-4 space-y-1.5 shadow-inner"
              >
                {block.label && (
                  <p
                    dir="auto"
                    className="text-[11px] font-medium uppercase tracking-wider text-[#60A5FA]"
                  >
                    <MathText text={block.label} />
                  </p>
                )}
                <div className="font-mono text-sm sm:text-base font-medium text-[#F8FAFC] overflow-x-auto py-1">
                  <MathFormula expression={block.expression} />
                </div>
                {block.explanation && (
                  <p dir="auto" className="text-xs text-[#94A3B8] leading-relaxed text-start">
                    <MathText text={block.explanation} />
                  </p>
                )}
              </div>
            );

          case 'table': {
            const tableDir = effectiveDir === 'rtl' ? 'rtl' : 'ltr';
            return (
              <div key={key} dir={tableDir} className="my-5 space-y-2">
                {block.caption && (
                  <p className="text-xs font-medium text-[#94A3B8] text-start">
                    <MathText text={block.caption} />
                  </p>
                )}
                <div className="overflow-x-auto rounded-xl border border-slate-400/15 bg-[#0B1120]/70">
                  <table
                    className={`w-full border-collapse text-sm ${
                      tableDir === 'rtl' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <thead className="bg-[#162032]/90 border-b border-slate-400/15">
                      <tr>
                        {block.headers.map((h, i) => (
                          <th
                            key={i}
                            dir="auto"
                            className="px-4 py-3 text-xs font-semibold text-[#F8FAFC] whitespace-nowrap text-start"
                          >
                            <MathText text={h} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-400/10">
                      {block.rows.map((row, ri) => (
                        <tr key={ri} className="hover:bg-[#1E293B]/60 transition-colors">
                          {row.map((cell, ci) => (
                            <td
                              key={ci}
                              dir="auto"
                              className={`px-4 py-3 text-start tabular-nums ${
                                ci === 0
                                  ? 'text-xs font-medium text-[#60A5FA] whitespace-nowrap'
                                  : 'text-sm text-[#E2E8F0]'
                              }`}
                            >
                              {cell ? <MathText text={cell} /> : cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          }

          case 'callout': {
            const styles = {
              info: {
                box: 'border border-[#3B82F6]/30 border-l-4 border-l-[#3B82F6] bg-[#2563EB]/10',
                icon: <Info className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" aria-hidden="true" />,
                titleColor: 'text-[#60A5FA]',
              },
              tip: {
                box: 'border border-[#22C55E]/30 border-l-4 border-l-[#22C55E] bg-[#22C55E]/10',
                icon: <Lightbulb className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" aria-hidden="true" />,
                titleColor: 'text-[#22C55E]',
              },
              warning: {
                box: 'border border-[#F59E0B]/35 border-l-4 border-l-[#F59E0B] bg-[#F59E0B]/10',
                icon: <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />,
                titleColor: 'text-[#F59E0B]',
              },
              danger: {
                box: 'border border-[#EF4444]/35 border-l-4 border-l-[#EF4444] bg-[#EF4444]/10',
                icon: <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" aria-hidden="true" />,
                titleColor: 'text-[#EF4444]',
              },
            }[block.variant];

            return (
              <div
                key={key}
                dir={effectiveDir}
                className={`rounded-xl ${styles.box} p-4 flex items-start gap-3`}
              >
                {styles.icon}
                <div className="space-y-1 min-w-0">
                  {block.title && (
                    <p className={`text-sm font-semibold ${styles.titleColor}`}>
                      <MathText text={block.title} />
                    </p>
                  )}
                  <p dir="auto" className="text-sm leading-relaxed text-[#E2E8F0] whitespace-pre-line">
                    <MathText text={block.text} />
                  </p>
                </div>
              </div>
            );
          }

          case 'comparison':
            return (
              <div key={key} dir={effectiveDir} className="space-y-2.5 my-5">
                {block.title && (
                  <p className="text-xs font-medium text-[#94A3B8] text-start">
                    <MathText text={block.title} />
                  </p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {block.columns.map((col, ci) => (
                    <div
                      key={ci}
                      className="rounded-xl border border-slate-400/15 bg-[#0B1120]/80 p-4 space-y-2.5 shadow-inner"
                    >
                      <h4
                        dir="auto"
                        className="text-sm font-semibold text-[#F8FAFC] pb-2 border-b border-slate-400/12 text-start"
                      >
                        <MathText text={col.title} />
                      </h4>
                      <ul className="space-y-1.5 text-sm text-[#94A3B8]">
                        {col.items.map((it, ii) => (
                          <li key={ii} dir="auto" className="leading-relaxed text-start">
                            <MathText text={it} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            );

          default:
            return null;
        }
      })}
    </div>
  );
});
