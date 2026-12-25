import { Fragment, memo, useMemo } from 'react';
import katex from 'katex';

export type MathSegment =
  | { kind: 'text'; value: string }
  | { kind: 'inline'; value: string }
  | { kind: 'display'; value: string };

const LATEX_COMMAND_REGEX =
  /\\(?:frac|dfrac|tfrac|cfrac|lim|limsup|liminf|int|iint|iiint|oint|sum|prod|sqrt|cdot|times|div|pm|mp|leq|le|geq|ge|neq|ne|approx|equiv|sim|propto|infty|partial|nabla|to|rightarrow|leftarrow|leftrightarrow|Rightarrow|Leftarrow|Leftrightarrow|implies|iff|left|right|big|Big|bigg|Bigg|sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|ln|log|exp|max|min|sup|inf|det|vec|hat|bar|tilde|dot|ddot|overline|underline|mathbf|mathrm|mathit|mathbb|mathcal|text|textrm|textbf|begin|end|alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|vartheta|iota|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|upsilon|phi|varphi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega|degree|circ|angle|perp|parallel|in|notin|subset|subseteq|cup|cap|forall|exists|quad|qquad|,|;)\b|\\[{}()[\]]|[_^]\{/;

/**
 * Conservatively detects whether a formula string uses LaTeX syntax.
 * Plain ASCII/Unicode formulas (e.g. "2^n - 1", "H = -Σ P(s_i) · log2 P(s_i)")
 * stay plain monospace so existing Computing/Java lessons are never altered.
 */
export function isLikelyLatex(expression: string): boolean {
  const trimmed = expression.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) return true;
  if (trimmed.startsWith('$') && trimmed.endsWith('$') && trimmed.length > 2) return true;
  return LATEX_COMMAND_REGEX.test(trimmed);
}

/**
 * Returns true only when text contains at least one parsed `$...$` or `$$...$$` math segment.
 * Escaped literal currency like `\$0.02 and \$0.01` returns false.
 */
export function hasMathDelimiters(text: string): boolean {
  if (!text || !text.includes('$')) return false;
  return splitMathSegments(text).some((seg) => seg.kind !== 'text');
}

/**
 * Splits text into plain text, inline math ($...$), and display math ($$...$$) segments.
 * Supports escaped \$ literals and gracefully leaves unclosed delimiters as plain text.
 */
export function splitMathSegments(input: string): MathSegment[] {
  if (!input || !input.includes('$')) {
    return input ? [{ kind: 'text', value: input }] : [];
  }

  const segments: MathSegment[] = [];
  let i = 0;
  let buffer = '';

  const flushText = () => {
    if (buffer) {
      segments.push({ kind: 'text', value: buffer });
      buffer = '';
    }
  };

  while (i < input.length) {
    // Escaped dollar sign \$ -> literal $
    if (input[i] === '\\' && input[i + 1] === '$') {
      buffer += '$';
      i += 2;
      continue;
    }

    // Display math $$...$$
    if (input[i] === '$' && input[i + 1] === '$') {
      const end = findClosingDelimiter(input, i + 2, '$$');
      if (end !== -1) {
        const inner = input.slice(i + 2, end).trim();
        if (inner.length > 0) {
          flushText();
          segments.push({ kind: 'display', value: inner });
          i = end + 2;
          continue;
        }
      }
      buffer += '$$';
      i += 2;
      continue;
    }

    // Inline math $...$ (ignore leading whitespace right after opening $ or currency like "$5 and $10")
    if (input[i] === '$') {
      const nextChar = input[i + 1];
      if (nextChar && nextChar !== ' ' && nextChar !== '\n') {
        const end = findClosingDelimiter(input, i + 1, '$');
        if (end !== -1) {
          const inner = input.slice(i + 1, end);
          // Require non-empty and not ending with unescaped space to avoid matching currency prose
          if (inner.trim().length > 0 && inner[inner.length - 1] !== ' ' && !inner.includes('\n')) {
            flushText();
            segments.push({ kind: 'inline', value: inner });
            i = end + 1;
            continue;
          }
        }
      }
      buffer += '$';
      i += 1;
      continue;
    }

    buffer += input[i];
    i += 1;
  }

  flushText();
  return segments;
}

function findClosingDelimiter(str: string, start: number, delim: '$' | '$$'): number {
  let idx = start;
  while (idx < str.length) {
    if (str[idx] === '\\' && str[idx + 1] === '$') {
      idx += 2;
      continue;
    }
    if (delim === '$$') {
      if (str[idx] === '$' && str[idx + 1] === '$') return idx;
    } else if (str[idx] === '$' && str[idx + 1] !== '$') {
      return idx;
    }
    idx += 1;
  }
  return -1;
}

const MAX_KATEX_CACHE_SIZE = 500;
const katexHtmlCache = new Map<string, string | null>();

function renderKatexHtml(tex: string, displayMode: boolean): string | null {
  const key = `${displayMode ? 'D' : 'I'}:${tex}`;
  if (katexHtmlCache.has(key)) {
    const cached = katexHtmlCache.get(key) ?? null;
    // Refresh insertion order for simple LRU behavior
    katexHtmlCache.delete(key);
    katexHtmlCache.set(key, cached);
    return cached;
  }
  let result: string | null;
  try {
    result = katex.renderToString(tex, {
      displayMode,
      throwOnError: true,
      strict: 'ignore',
      trust: false,
      output: 'html',
    });
  } catch {
    result = null;
  }
  if (katexHtmlCache.size >= MAX_KATEX_CACHE_SIZE) {
    const oldestKey = katexHtmlCache.keys().next().value;
    if (oldestKey !== undefined) {
      katexHtmlCache.delete(oldestKey);
    }
  }
  katexHtmlCache.set(key, result);
  return result;
}

const KatexNode = memo(function KatexNode({ tex, displayMode }: { tex: string; displayMode: boolean }) {
  const html = useMemo(() => renderKatexHtml(tex, displayMode), [tex, displayMode]);

  if (html === null) {
    // Safe plain-text fallback when LaTeX syntax is invalid
    return displayMode ? (
      <span
        dir="ltr"
        className="ltr-isolate block my-1 font-mono text-sm text-[#F8FAFC] overflow-x-auto"
      >
        {tex}
      </span>
    ) : (
      <span dir="ltr" className="ltr-isolate font-mono text-[0.92em] text-[#E2E8F0]">
        {tex}
      </span>
    );
  }

  if (displayMode) {
    return (
      <span
        dir="ltr"
        className="ltr-isolate katex-display-wrap block overflow-x-auto py-1 text-center"
        // Output is generated locally by KaTeX with trust: false (no raw user HTML).
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      dir="ltr"
      className="ltr-isolate katex-inline-wrap"
      // Output is generated locally by KaTeX with trust: false (no raw user HTML).
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

interface MathTextProps {
  text: string;
}

/**
 * Renders mixed plain text with optional inline `$...$` and display `$$...$$` KaTeX equations.
 * Falls back safely to plain text if no delimiters exist or if KaTeX fails to parse an expression.
 */
export const MathText = memo(function MathText({ text }: MathTextProps) {
  const segments = useMemo(() => splitMathSegments(text), [text]);

  if (segments.length === 0) return null;
  if (segments.length === 1 && segments[0].kind === 'text') {
    return <>{segments[0].value}</>;
  }

  return (
    <>
      {segments.map((seg, i) => {
        if (seg.kind === 'text') {
          return <Fragment key={i}>{seg.value}</Fragment>;
        }
        return (
          <KatexNode
            key={i}
            tex={seg.value}
            displayMode={seg.kind === 'display'}
          />
        );
      })}
    </>
  );
});

interface MathFormulaProps {
  expression: string;
  displayMode?: boolean;
}

/**
 * Renders a standalone formula expression (from FormulaBlock or FormulaCard).
 * Uses KaTeX when wrapped in $...$ / $$...$$ or when LaTeX syntax is detected;
 * otherwise renders plain text untouched.
 */
export const MathFormula = memo(function MathFormula({ expression, displayMode = true }: MathFormulaProps) {
  const trimmed = expression.trim();

  if (trimmed.includes('$')) {
    return <MathText text={expression} />;
  }

  if (isLikelyLatex(trimmed)) {
    return <KatexNode tex={trimmed} displayMode={displayMode} />;
  }

  return <>{expression}</>;
});
