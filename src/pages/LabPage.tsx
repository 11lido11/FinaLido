import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Binary,
  Check,
  Copy,
  Cpu,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  analyzeHuffman,
  BIT_WIDTH_OPTIONS,
  calculateBinaryOp,
  convertBaseValue,
  countSymbolsFromString,
  getBaseLabel,
  type EncodingScheme,
  type NumberBase,
  type SymbolInputRow,
} from '../engine/computingLab';
import type { LabTabId, RouteView } from '../engine/router';
import { handleCardSpotlight } from '../utils/spotlight';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../context/ThemeContext';

interface LabPageProps {
  initialTab?: LabTabId;
  onNavigate: (route: RouteView) => void;
  onToast: (message: string, variant?: 'success' | 'info' | 'warning') => void;
}

export function LabPage({ initialTab = 'converter', onNavigate, onToast }: LabPageProps) {
  const { lang, isRTL, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<LabTabId>(initialTab);
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabBtnRefs = useRef<Partial<Record<LabTabId, HTMLButtonElement | null>>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const labTabs: Array<{
    id: LabTabId;
    label: ReactNode;
    shortLabel: ReactNode;
  }> = [
    { id: 'converter', label: t.lab.tabConverter, shortLabel: t.lab.tabConverterShort },
    {
      id: 'binary',
      label: (
        <span className="inline-flex items-center gap-1.5">
          <span>{t.lab.tabBinaryPrefix}</span>
          <span dir="ltr" className="ltr-isolate font-mono text-[0.95em]">
            2&apos;s Complement
          </span>
        </span>
      ),
      shortLabel: (
        <span dir="ltr" className="ltr-isolate font-mono">
          2&apos;s Comp
        </span>
      ),
    },
    {
      id: 'huffman',
      label: (
        <span className="inline-flex items-center gap-1.5">
          <span dir="ltr" className="ltr-isolate">
            Entropy
          </span>
          <span>{t.lab.tabHuffmanAnd}</span>
          <span dir="ltr" className="ltr-isolate">
            Huffman
          </span>
        </span>
      ),
      shortLabel: (
        <span dir="ltr" className="ltr-isolate">
          Huffman
        </span>
      ),
    },
  ];

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Measure sliding underline inside dir="ltr" container so offsetLeft is exact in both AR & EN
  useLayoutEffect(() => {
    const update = () => {
      const btn = tabBtnRefs.current[activeTab];
      if (!btn || !tabListRef.current) return;
      setIndicator({ left: btn.offsetLeft, width: btn.offsetWidth, ready: true });
    };
    update();
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
    };
  }, [activeTab, lang]);

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      onToast(t.lab.copiedItem(label), 'success');
    } catch {
      onToast(t.lab.copyFailed, 'warning');
    }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 pb-20 pt-4 max-w-6xl mx-auto">
      {/* Header */}
      <header
        onMouseMove={handleCardSpotlight}
        className="surface-card spotlight-card rounded-2xl p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 print-hide">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="active:scale-[0.97] inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t.common.backToHome}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.1] bg-[#070B14] text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.common.printPdf}</span>
          </button>
        </div>

        <div className="flex items-start gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-[#10B981]/12 border border-[#10B981]/28 flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5 text-[#34D399]" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight inline-flex flex-wrap items-baseline gap-x-2">
              {isRTL ? (
                <>
                  <span>{t.lab.titlePrefix}</span>
                  <span dir="ltr" className="ltr-isolate font-display text-[#22D3EE]">
                    Computing Tech
                  </span>
                </>
              ) : (
                <>
                  <span dir="ltr" className="ltr-isolate font-display text-[#22D3EE]">
                    Computing Tech
                  </span>
                  <span>{t.lab.titlePrefix}</span>
                </>
              )}
            </h1>
            <p className="text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
              {t.lab.subtitleBeforeTech}{' '}
              <span dir="ltr" className="ltr-isolate font-medium text-[#CBD5E1]">
                Intro to Computing Tech
              </span>{' '}
              {t.lab.subtitleMiddle}{' '}
              <span dir="ltr" className="ltr-isolate">
                2&apos;s Complement
              </span>{' '}
              {t.lab.subtitleAfterCarry}{' '}
              <span dir="ltr" className="ltr-isolate">
                Huffman
              </span>{' '}
              {t.lab.subtitleBetween}{' '}
              <span dir="ltr" className="ltr-isolate">
                Entropy
              </span>
              {t.lab.subtitleEnd}
            </p>
          </div>
        </div>

        {/* Animated sliding tab bar — dir="ltr" keeps offsetLeft accurate in both AR & EN */}
        <div
          ref={tabListRef}
          dir="ltr"
          role="tablist"
          aria-label={t.lab.tabListAria}
          className={`print-hide relative flex ${
            isRTL ? 'flex-row-reverse' : 'flex-row'
          } items-center justify-start gap-1 border-b border-white/[0.08] -mx-2 px-2 overflow-x-auto pt-1`}
        >
          {labTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabBtnRefs.current[tab.id] = el;
                }}
                dir={isRTL ? 'rtl' : 'ltr'}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`active:scale-[0.97] px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                }`}
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-gradient-to-r from-[#3B82F6] via-[#06B6D4] to-[#10B981] shadow-[0_0_10px_rgba(6,182,212,0.85)] ${
              indicator.ready
                ? 'opacity-100 transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                : 'opacity-0'
            }`}
            style={{
              width: Math.max(0, indicator.width - 16),
              transform: `translate3d(${indicator.left + 8}px, 0, 0)`,
            }}
          />
        </div>
      </header>

      <div key={activeTab} className="animate-page-enter">
        {activeTab === 'converter' && <BaseConverterTab onCopy={copyText} />}
        {activeTab === 'binary' && <BinaryComplementTab onCopy={copyText} />}
        {activeTab === 'huffman' && <HuffmanLabTab onCopy={copyText} />}
      </div>
    </div>
  );
}

/* ==================== TAB 1: BASE CONVERTER ==================== */
function BaseConverterTab({ onCopy }: { onCopy: (v: string, label: string) => void }) {
  const { isRTL, t } = useLanguage();
  const [input, setInput] = useState('255.625');
  const [fromBase, setFromBase] = useState<NumberBase>(10);
  const [stepTarget, setStepTarget] = useState<Exclude<NumberBase, 10>>(2);
  const [copiedBase, setCopiedBase] = useState<NumberBase | null>(null);

  const result = useMemo(() => convertBaseValue(input, fromBase), [input, fromBase]);

  const handleCopy = (base: NumberBase, value: string) => {
    onCopy(value, getBaseLabel(base));
    setCopiedBase(base);
    window.setTimeout(() => setCopiedBase((c) => (c === base ? null : c)), 1400);
  };

  return (
    <div className="space-y-6">
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-7 space-y-1.5">
            <label htmlFor="lab-base-input" className="block text-xs font-medium text-[#94A3B8]">
              {t.lab.numberToConvert}
            </label>
            <input
              id="lab-base-input"
              type="text"
              dir="ltr"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. 255.625"
              className="ltr-isolate w-full px-4 py-3 rounded-xl border border-white/[0.1] bg-[#070B14] font-mono text-base text-[#F8FAFC] focus:border-[#06B6D4] focus:outline-none text-left"
            />
          </div>

          <div className="md:col-span-5 space-y-1.5">
            <span className="block text-xs font-medium text-[#94A3B8]">{t.lab.baseSystem}</span>
            <div dir="ltr" className="grid grid-cols-4 gap-1.5">
              {([10, 2, 8, 16] as NumberBase[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setFromBase(b)}
                  className={`active:scale-[0.97] py-2.5 rounded-xl border text-xs font-mono font-bold transition-colors cursor-pointer ${
                    fromBase === b
                      ? 'btn-primary-tech'
                      : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  Base {b}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Presets */}
        <div className="print-hide flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#94A3B8]">{t.lab.presetsLabel}</span>
          {[
            { label: '255.625 (Dec)', val: '255.625', base: 10 as NumberBase },
            { label: '101101.101 (Bin)', val: '101101.101', base: 2 as NumberBase },
            { label: 'CAFE (Hex)', val: 'CAFE', base: 16 as NumberBase },
            { label: '752 (Oct)', val: '752', base: 8 as NumberBase },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              dir="ltr"
              onClick={() => {
                setInput(preset.val);
                setFromBase(preset.base);
              }}
              className="ltr-isolate px-2.5 py-1 rounded-md border border-white/[0.08] bg-[#070B14]/80 font-mono text-[11px] text-[#CBD5E1] hover:border-[#06B6D4]/45 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {!result.valid && (
          <div
            role="alert"
            className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 px-4 py-3 text-xs sm:text-sm text-[#FCA5A5] flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span dir="ltr" className="ltr-isolate">{result.error}</span>
          </div>
        )}
      </section>

      {result.valid && (
        <>
          {/* 4 Output Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5" dir="ltr">
            {([10, 2, 8, 16] as NumberBase[]).map((b) => {
              const val = result.outputs[b];
              return (
                <div
                  key={b}
                  className={`surface-card rounded-2xl p-4 space-y-2 ${
                    b === fromBase ? 'border-[#06B6D4]/45' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#94A3B8]">
                      {getBaseLabel(b)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(b, val)}
                      title={t.common.copy}
                      aria-label={t.lab.copyAria(getBaseLabel(b))}
                      className="print-hide p-1 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] cursor-pointer"
                    >
                      {copiedBase === b ? (
                        <Check className="w-3.5 h-3.5 text-[#10B981]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <p className="ltr-isolate font-mono text-base sm:text-lg font-bold text-[#F8FAFC] break-all">
                    {val}
                  </p>
                </div>
              );
            })}
          </div>

          {/* 3-bit / 4-bit Grouping Visual Blocks */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" dir="ltr">
            <div className="surface-card rounded-2xl p-5 space-y-3 print-keep">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#22D3EE]">
                Binary → Octal (3-bit groups)
              </h3>
              <div className="flex flex-wrap gap-2">
                {result.binaryToOctalGroups.map((g, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-white/[0.1] bg-[#070B14] px-3 py-2 text-center font-mono"
                  >
                    <div className="text-xs text-[#94A3B8] tracking-widest">{g.bits}</div>
                    <div className="text-base font-bold text-[#34D399] mt-0.5">{g.digit}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="surface-card rounded-2xl p-5 space-y-3 print-keep">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#22D3EE]">
                Binary → Hex (4-bit groups)
              </h3>
              <div className="flex flex-wrap gap-2">
                {result.binaryToHexGroups.map((g, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-white/[0.1] bg-[#070B14] px-3 py-2 text-center font-mono"
                  >
                    <div className="text-xs text-[#94A3B8] tracking-widest">{g.bits}</div>
                    <div className="text-base font-bold text-[#60A5FA] mt-0.5">{g.digit}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Step-by-Step Division / Multiplication / Positional Expansion */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" dir="ltr">
            {/* Division steps */}
            <div className="surface-card rounded-2xl p-5 space-y-4 print-keep">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 dir={isRTL ? 'rtl' : 'ltr'} className="text-sm font-bold text-[#F8FAFC]">
                  {t.lab.divisionStepsTitle}
                </h3>
                <div className="print-hide inline-flex p-0.5 rounded-lg bg-[#070B14] border border-white/[0.08]">
                  {([2, 8, 16] as Array<Exclude<NumberBase, 10>>).map((tb) => (
                    <button
                      key={tb}
                      type="button"
                      onClick={() => setStepTarget(tb)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold cursor-pointer ${
                        stepTarget === tb
                          ? 'bg-[#06B6D4] text-[#070B14]'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      ÷{tb}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                      <th className="py-2 pr-3">{t.lab.divisionCol}</th>
                      <th className="py-2 pr-3">{t.lab.quotientCol}</th>
                      <th className="py-2 pr-3">{t.lab.remCol}</th>
                      <th className="py-2">{t.lab.digitCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {result.divisionSteps[stepTarget].slice(0, 24).map((st, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 pr-3 text-[#CBD5E1]">
                          {st.dividend} ÷ {stepTarget}
                        </td>
                        <td className="py-1.5 pr-3 text-[#94A3B8]">{st.quotient}</td>
                        <td className="py-1.5 pr-3 text-[#FBBF24]">{st.remainder}</td>
                        <td className="py-1.5 font-bold text-[#34D399]">{st.digit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p
                dir={isRTL ? 'rtl' : 'ltr'}
                className={`text-[11px] text-[#94A3B8] ${isRTL ? 'text-right' : 'text-left'}`}
              >
                {t.lab.readBottomUp} <strong className="text-[#F8FAFC]">{t.lab.readBottomUpBold}</strong>{' '}
                {t.lab.msbNotePrefix} <span dir="ltr" className="ltr-isolate font-mono">MSB</span>).
              </p>

              {result.hasFraction && result.multiplicationSteps[stepTarget].length > 0 && (
                <div className="pt-3 border-t border-white/[0.07] space-y-2">
                  <h4 className="text-xs font-bold text-[#22D3EE]">
                    Fraction Multiplication Steps (× {stepTarget})
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-mono text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                          <th className="py-1.5 pr-3">Fraction × {stepTarget}</th>
                          <th className="py-1.5 pr-3">Product</th>
                          <th className="py-1.5">Digit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {result.multiplicationSteps[stepTarget].map((st, idx) => (
                          <tr key={idx}>
                            <td className="py-1.5 pr-3 text-[#CBD5E1]">
                              {st.fraction} × {stepTarget}
                            </td>
                            <td className="py-1.5 pr-3 text-[#94A3B8]">{st.product}</td>
                            <td className="py-1.5 font-bold text-[#34D399]">{st.digit}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Positional Expansion */}
            <div className="surface-card rounded-2xl p-5 space-y-3 print-keep">
              <h3 className="text-sm font-bold text-[#F8FAFC]">
                Positional Expansion (Base {fromBase} → Decimal)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                      <th className="py-2 pr-3">Digit</th>
                      <th className="py-2 pr-3">Weight Term</th>
                      <th className="py-2">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {result.expansionTerms.slice(0, 28).map((term, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 pr-3 font-bold text-[#F8FAFC]">{term.digit}</td>
                        <td className="py-1.5 pr-3 text-[#CBD5E1]">{term.termText}</td>
                        <td className="py-1.5 text-[#34D399]">{term.contribution}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="pt-2 border-t border-white/[0.07] flex items-center justify-between text-xs font-mono">
                <span className="text-[#94A3B8]">Sum (Decimal):</span>
                <span className="font-bold text-[#34D399] break-all">
                  {result.exactDecimalString}
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ==================== TAB 2: BINARY ADDITION & 2'S COMPLEMENT ==================== */
function BinaryComplementTab({ onCopy }: { onCopy: (v: string, label: string) => void }) {
  const { isRTL, t } = useLanguage();
  const [opA, setOpA] = useState('1011');
  const [opB, setOpB] = useState('0110');
  const [op, setOp] = useState<'add' | 'sub'>('sub');
  const [width, setWidth] = useState<number>(4);

  const calc = useMemo(() => calculateBinaryOp(opA, opB, op, width), [opA, opB, op, width]);

  return (
    <div className="space-y-6">
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          <div className="sm:col-span-4 space-y-1.5">
            <label htmlFor="bin-a" className="block text-xs font-medium text-[#94A3B8]">
              {t.lab.firstNumber} <span dir="ltr" className="ltr-isolate font-mono">(A - Binary)</span>
            </label>
            <input
              id="bin-a"
              type="text"
              dir="ltr"
              value={opA}
              onChange={(e) => setOpA(e.target.value)}
              placeholder="1011"
              className="ltr-isolate w-full px-4 py-2.5 rounded-xl border border-white/[0.1] bg-[#070B14] font-mono text-base text-[#F8FAFC] focus:border-[#06B6D4] focus:outline-none text-left"
            />
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <span className="block text-xs font-medium text-[#94A3B8]">{t.lab.operation}</span>
            <div dir="ltr" className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setOp('add')}
                className={`py-2.5 rounded-xl border text-sm font-mono font-bold cursor-pointer ${
                  op === 'add'
                    ? 'btn-primary-tech'
                    : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8]'
                }`}
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setOp('sub')}
                className={`py-2.5 rounded-xl border text-sm font-mono font-bold cursor-pointer ${
                  op === 'sub'
                    ? 'btn-primary-tech'
                    : 'border-white/[0.08] bg-[#070B14] text-[#94A3B8]'
                }`}
              >
                −
              </button>
            </div>
          </div>

          <div className="sm:col-span-4 space-y-1.5">
            <label htmlFor="bin-b" className="block text-xs font-medium text-[#94A3B8]">
              {t.lab.secondNumber} <span dir="ltr" className="ltr-isolate font-mono">(B - Binary)</span>
            </label>
            <input
              id="bin-b"
              type="text"
              dir="ltr"
              value={opB}
              onChange={(e) => setOpB(e.target.value)}
              placeholder="0110"
              className="ltr-isolate w-full px-4 py-2.5 rounded-xl border border-white/[0.1] bg-[#070B14] font-mono text-base text-[#F8FAFC] focus:border-[#06B6D4] focus:outline-none text-left"
            />
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="bin-width" className="block text-xs font-medium text-[#94A3B8]">
              {t.lab.bitWidth}
            </label>
            <select
              id="bin-width"
              dir="ltr"
              value={width}
              onChange={(e) => setWidth(Number(e.target.value))}
              className="ltr-isolate w-full px-3 py-2.5 rounded-xl border border-white/[0.1] bg-[#070B14] font-mono text-sm text-[#F8FAFC] focus:border-[#06B6D4] focus:outline-none"
            >
              {BIT_WIDTH_OPTIONS.map((w) => (
                <option key={w} value={w}>
                  {w} bits
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Presets */}
        <div className="print-hide flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#94A3B8]">{t.lab.presetsLabel}</span>
          {[
            { label: '1011 − 0110 (4b +)', a: '1011', b: '0110', o: 'sub' as const, w: 4 },
            { label: '0101 − 1010 (4b −)', a: '0101', b: '1010', o: 'sub' as const, w: 4 },
            { label: '0111 + 0101 (4b OVF)', a: '0111', b: '0101', o: 'add' as const, w: 4 },
            { label: '11001 + 1011 (8b)', a: '11001', b: '1011', o: 'add' as const, w: 8 },
          ].map((p) => (
            <button
              key={p.label}
              type="button"
              dir="ltr"
              onClick={() => {
                setOpA(p.a);
                setOpB(p.b);
                setOp(p.o);
                setWidth(p.w);
              }}
              className="ltr-isolate px-2.5 py-1 rounded-md border border-white/[0.08] bg-[#070B14]/80 font-mono text-[11px] text-[#CBD5E1] hover:border-[#06B6D4]/45 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        {!calc.valid && (
          <div
            role="alert"
            className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 px-4 py-3 text-sm font-mono font-semibold text-[#FCA5A5] flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span dir="ltr" className="ltr-isolate">{calc.error}</span>
          </div>
        )}
      </section>

      {calc.valid && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5" dir="ltr">
          {/* Left: Step-by-step alignment & 2's complement conversion */}
          <div className="lg:col-span-7 space-y-4">
            {calc.op === 'sub' && calc.onesComplementB && calc.twosComplementB && (
              <div className="surface-card rounded-2xl p-5 space-y-3 print-keep">
                <h3 className="text-sm font-bold text-[#F8FAFC]">
                  Step 1 — Find 2&apos;s Complement of B ({calc.paddedB})
                </h3>
                <div className="space-y-2 font-mono text-xs sm:text-sm">
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-[#070B14] px-3.5 py-2 border border-white/[0.06]">
                    <span className="text-[#94A3B8]">Zero-padded B:</span>
                    <span className="tracking-widest text-[#F8FAFC]">{calc.paddedB}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-[#070B14] px-3.5 py-2 border border-[#F59E0B]/30">
                    <span className="text-[#FBBF24]">1&apos;s complement (flip):</span>
                    <span className="tracking-widest">
                      {calc.onesComplementB.split('').map((bit, i) => (
                        <span
                          key={i}
                          className="inline-block px-0.5 text-[#FBBF24] bg-[#F59E0B]/10 rounded mx-[1px]"
                        >
                          {bit}
                        </span>
                      ))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-[#070B14] px-3.5 py-2 border border-[#06B6D4]/35">
                    <span className="text-[#22D3EE]">2&apos;s complement (+1):</span>
                    <span className="tracking-widest font-bold text-[#67E8F9]">
                      {calc.twosComplementB}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Aligned Column Addition Table */}
            <div className="surface-card rounded-2xl p-5 space-y-4 print-keep overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#F8FAFC]">
                  {calc.op === 'sub' ? "Step 2 — Add A + (2's comp of B)" : 'Aligned Column Addition'}
                </h3>
                {calc.op === 'add' && (
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        calc.unsignedOverflow
                          ? 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#FCA5A5]'
                          : 'bg-[#10B981]/15 border-[#10B981]/35 text-[#34D399]'
                      }`}
                    >
                      Unsigned: {calc.unsignedOverflow ? t.lab.overflowLabel : t.lab.okLabel}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        calc.signedOverflow
                          ? 'bg-[#F59E0B]/15 border-[#F59E0B]/40 text-[#FBBF24]'
                          : 'bg-[#10B981]/15 border-[#10B981]/35 text-[#34D399]'
                      }`}
                    >
                      Signed: {calc.signedOverflow ? t.lab.overflowLabel : t.lab.okLabel}
                    </span>
                  </div>
                )}
              </div>

              <table className="font-mono text-sm sm:text-base mx-auto border-collapse">
                <tbody>
                  <tr className="text-[#FBBF24] text-xs">
                    <td className="pr-4 py-1 text-right text-[#64748B]">carry</td>
                    <td className="px-1.5 py-1 text-center font-bold">{calc.carryOut}</td>
                    {calc.carryRow.split('').map((c, i) => (
                      <td key={i} className="px-2 py-1 text-center">
                        {c === '1' ? '1' : '·'}
                      </td>
                    ))}
                  </tr>
                  <tr className="text-[#F8FAFC]">
                    <td className="pr-4 py-1 text-right text-xs text-[#94A3B8]">A</td>
                    <td className="px-1.5 py-1" />
                    {calc.paddedA.split('').map((b, i) => (
                      <td key={i} className="px-2 py-1 text-center font-semibold">
                        {b}
                      </td>
                    ))}
                  </tr>
                  <tr className="text-[#67E8F9] border-b border-white/[0.2]">
                    <td className="pr-4 py-1 text-right text-xs text-[#94A3B8]">
                      {calc.op === 'sub' ? '+ 2s(B)' : '+ B'}
                    </td>
                    <td className="px-1.5 py-1" />
                    {calc.effectiveB.split('').map((b, i) => (
                      <td key={i} className="px-2 py-1 text-center font-semibold">
                        {b}
                      </td>
                    ))}
                  </tr>
                  <tr className="text-[#34D399] font-bold">
                    <td className="pr-4 py-2 text-right text-xs text-[#94A3B8]">sum</td>
                    <td
                      className={`px-1.5 py-2 text-center rounded ${
                        calc.carryOut === '1'
                          ? 'text-[#FBBF24] bg-[#F59E0B]/12'
                          : 'text-[#64748B]'
                      }`}
                    >
                      {calc.carryOut}
                    </td>
                    {calc.rawResult.split('').map((b, i) => (
                      <td key={i} className="px-2 py-2 text-center">
                        {b}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Interpretation & Equivalents */}
          <div className="lg:col-span-5 space-y-4">
            <div className="surface-card rounded-2xl p-5 space-y-3 print-keep">
              <div className="flex items-center justify-between gap-2">
                <h3 dir={isRTL ? 'rtl' : 'ltr'} className="text-sm font-bold text-[#F8FAFC]">
                  {t.lab.resultInterpretation}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onCopy(
                      calc.op === 'sub' && calc.isNegativeResult
                        ? `-${calc.magnitudeBits}`
                        : calc.rawResult,
                      t.lab.binaryResultName
                    )
                  }
                  className="print-hide inline-flex items-center gap-1 text-[11px] text-[#22D3EE] hover:underline cursor-pointer"
                >
                  <Copy className="w-3 h-3" aria-hidden="true" />
                  <span>{t.common.copy}</span>
                </button>
              </div>

              {calc.op === 'sub' ? (
                calc.carryOut === '1' ? (
                  <div className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 p-3.5 space-y-1.5 text-xs">
                    <p className="font-semibold text-[#34D399]">
                      Carry-out = 1 → Discard carry (POSITIVE result)
                    </p>
                    <p className="text-[#CBD5E1] font-mono">
                      Final bits: <strong className="text-[#F8FAFC]">{calc.rawResult}</strong>
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3.5 space-y-2 text-xs">
                    <p className="font-semibold text-[#FBBF24]">
                      Carry-out = 0 → NEGATIVE result (verify magnitude)
                    </p>
                    <div className="font-mono space-y-1 text-[#CBD5E1]">
                      <div>1&apos;s comp of sum: {calc.twosVerificationOnes}</div>
                      <div>
                        2&apos;s comp (+1):{' '}
                        <strong className="text-[#F8FAFC]">{calc.twosVerificationTwos}</strong>
                      </div>
                      <div className="text-[#FBBF24]">
                        Result = −({calc.magnitudeBits})₂
                      </div>
                    </div>
                  </div>
                )
              ) : (
                <div className="rounded-xl border border-[#06B6D4]/30 bg-[#06B6D4]/10 p-3.5 font-mono text-xs space-y-1">
                  <div className="text-[#94A3B8]">
                    {calc.width}-bit result:{' '}
                    <strong className="text-[#F8FAFC]">{calc.rawResult}</strong>
                  </div>
                  <div className="text-[#94A3B8]">
                    With carry-out:{' '}
                    <strong className="text-[#34D399]">{calc.fullResultWithCarry}</strong>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5 pt-2 font-mono">
                <div className="rounded-xl border border-white/[0.08] bg-[#070B14] p-3">
                  <span className="block text-[10px] text-[#94A3B8]">DEC</span>
                  <span className="text-sm font-bold text-[#F8FAFC]">{calc.decimalResult}</span>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#070B14] p-3">
                  <span className="block text-[10px] text-[#94A3B8]">OCT</span>
                  <span className="text-sm font-bold text-[#F8FAFC]">{calc.octalResult}</span>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#070B14] p-3">
                  <span className="block text-[10px] text-[#94A3B8]">HEX</span>
                  <span className="text-sm font-bold text-[#22D3EE]">{calc.hexResult}</span>
                </div>
              </div>

              <p className="text-[11px] text-[#94A3B8] font-mono pt-1">
                Unsigned: A={calc.unsignedA}, B={calc.unsignedB} · Signed: A={calc.signedA}, B={calc.signedB}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== TAB 3: ENTROPY & HUFFMAN TREE VISUALIZER ==================== */
function HuffmanLabTab({ onCopy }: { onCopy: (v: string, label: string) => void }) {
  const { isRTL, t } = useLanguage();
  const { isDark } = useTheme();
  const [inputMode, setInputMode] = useState<'string' | 'table'>('string');
  const [rawString, setRawString] = useState('AABBCDDDCAD');
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [encoding, setEncoding] = useState<EncodingScheme>('fixed');
  const [fileSizeKB, setFileSizeKB] = useState<string>('');
  const [zoom, setZoom] = useState(1);

  const [tableRows, setTableRows] = useState<SymbolInputRow[]>([
    { symbol: 'A', count: 30 },
    { symbol: 'B', count: 25 },
    { symbol: 'C', count: 20 },
    { symbol: 'D', count: 15 },
    { symbol: 'E', count: 10 },
  ]);

  const activeRows = useMemo(
    () => (inputMode === 'string' ? countSymbolsFromString(rawString, caseSensitive) : tableRows),
    [inputMode, rawString, caseSensitive, tableRows]
  );

  const parsedKB = fileSizeKB.trim() ? Number(fileSizeKB) : null;
  const analysis = useMemo(
    () =>
      analyzeHuffman(activeRows, {
        encoding,
        fileSizeKB: parsedKB && Number.isFinite(parsedKB) && parsedKB > 0 ? parsedKB : null,
        rawString: inputMode === 'string' ? rawString : undefined,
        caseSensitive,
      }),
    [activeRows, encoding, parsedKB, inputMode, rawString, caseSensitive]
  );

  const hasOAndZero =
    inputMode === 'string' && /[Oo]/.test(rawString) && /0/.test(rawString);

  return (
    <div className="space-y-6">
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-full bg-[#070B14] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setInputMode('string')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                inputMode === 'string'
                  ? 'bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] text-[#F8FAFC]'
                  : 'text-[#94A3B8]'
              }`}
            >
              {t.lab.modeDirectText}
            </button>
            <button
              type="button"
              onClick={() => setInputMode('table')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                inputMode === 'table'
                  ? 'bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] text-[#F8FAFC]'
                  : 'text-[#94A3B8]'
              }`}
            >
              {t.lab.modeFreqTable}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label={t.lab.encodingAria}
              dir="ltr"
              value={encoding}
              onChange={(e) => setEncoding(e.target.value as EncodingScheme)}
              className="ltr-isolate px-3 py-1.5 rounded-lg border border-white/[0.1] bg-[#070B14] text-xs text-[#F8FAFC] focus:border-[#06B6D4] focus:outline-none"
            >
              <option value="fixed">Fixed-length (⌈log₂ N⌉)</option>
              <option value="ascii7">7-bit ASCII</option>
              <option value="ascii8">8-bit Extended ASCII</option>
              <option value="unicode32">32-bit Unicode</option>
            </select>
            <input
              type="number"
              min="0"
              step="any"
              dir="ltr"
              placeholder={t.lab.sizeKbPlaceholder}
              value={fileSizeKB}
              onChange={(e) => setFileSizeKB(e.target.value)}
              className="ltr-isolate w-36 px-3 py-1.5 rounded-lg border border-white/[0.1] bg-[#070B14] text-xs font-mono text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#06B6D4] focus:outline-none"
            />
          </div>
        </div>

        {inputMode === 'string' ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="huff-raw" className="text-xs font-medium text-[#94A3B8]">
                {t.lab.textToCompress}
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(e) => setCaseSensitive(e.target.checked)}
                  className="accent-[#06B6D4]"
                />
                {t.lab.caseSensitive}
              </label>
            </div>
            <input
              id="huff-raw"
              type="text"
              dir="ltr"
              value={rawString}
              onChange={(e) => setRawString(e.target.value)}
              placeholder="AABBCDDDCAD"
              className="ltr-isolate w-full px-4 py-3 rounded-xl border border-white/[0.1] bg-[#070B14] font-mono text-base text-[#F8FAFC] tracking-wider focus:border-[#06B6D4] focus:outline-none text-left"
            />

            <div className="print-hide flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#94A3B8]">{t.lab.presetsLabel}</span>
              {['AABBCDDDCAD', 'MISSISSIPPI', 'O0OO0O0'].map((s) => (
                <button
                  key={s}
                  type="button"
                  dir="ltr"
                  onClick={() => setRawString(s)}
                  className="ltr-isolate px-2.5 py-1 rounded-md border border-white/[0.08] bg-[#070B14]/80 font-mono text-[11px] text-[#CBD5E1] hover:border-[#06B6D4]/45 cursor-pointer"
                >
                  {s}
                </button>
              ))}
              {hasOAndZero && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/35 text-[#FBBF24] text-[11px] font-mono ltr-isolate">
                  <Binary className="w-3 h-3" aria-hidden="true" />
                  Note: &ldquo;O&rdquo; ≠ &ldquo;0&rdquo;
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3" dir="ltr">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {tableRows.map((row, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#070B14] p-2.5"
                >
                  <input
                    type="text"
                    value={row.symbol}
                    maxLength={4}
                    aria-label={`Symbol ${idx + 1}`}
                    onChange={(e) => {
                      const next = [...tableRows];
                      next[idx] = { ...row, symbol: e.target.value };
                      setTableRows(next);
                    }}
                    className="w-16 px-2 py-1 rounded-md border border-white/[0.1] bg-[#0F1624] font-mono text-xs text-[#F8FAFC] text-center"
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={row.count}
                    aria-label={`Count for ${row.symbol}`}
                    onChange={(e) => {
                      const next = [...tableRows];
                      next[idx] = { ...row, count: Number(e.target.value) };
                      setTableRows(next);
                    }}
                    className="flex-1 min-w-0 px-2 py-1 rounded-md border border-white/[0.1] bg-[#0F1624] font-mono text-xs text-[#F8FAFC]"
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${row.symbol}`}
                    onClick={() => setTableRows(tableRows.filter((_, i) => i !== idx))}
                    className="p-1 text-[#94A3B8] hover:text-[#EF4444] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setTableRows([
                  ...tableRows,
                  { symbol: String.fromCharCode(65 + (tableRows.length % 26)), count: 5 },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.1] bg-[#070B14] text-xs font-semibold text-[#CBD5E1] hover:border-[#06B6D4]/45 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              {t.lab.addSymbol}
            </button>
          </div>
        )}

        {!analysis.valid && (
          <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 px-4 py-3 text-xs text-[#FCA5A5]">
            <span dir="ltr" className="ltr-isolate">{analysis.error}</span>
          </div>
        )}
      </section>

      {analysis.valid && (
        <>
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" dir="ltr">
            <div className="surface-card rounded-2xl p-4 space-y-1">
              <p className="text-[11px] text-[#94A3B8]">Fixed-length (log₂ N)</p>
              <p className="font-mono text-lg font-bold text-[#F8FAFC] tabular-nums">
                {analysis.ceilFixedBits} bits{' '}
                <span className="text-xs font-normal text-[#94A3B8]">
                  ({analysis.rawFixedBits.toFixed(2)})
                </span>
              </p>
            </div>
            <div className="surface-card rounded-2xl p-4 space-y-1">
              <p className="text-[11px] text-[#94A3B8]">Entropy H / Redundancy</p>
              <p className="font-mono text-lg font-bold text-[#34D399] tabular-nums">
                {analysis.entropy.toFixed(3)}{' '}
                <span className="text-xs font-normal text-[#FBBF24]">
                  R={analysis.redundancy.toFixed(3)}
                </span>
              </p>
            </div>
            <div className="surface-card rounded-2xl p-4 space-y-1">
              <p className="text-[11px] text-[#94A3B8]">Avg Huffman Length</p>
              <p className="font-mono text-lg font-bold text-[#22D3EE] tabular-nums">
                {analysis.avgHuffmanLength.toFixed(3)} bits/sym
              </p>
            </div>
            <div className="surface-card rounded-2xl p-4 space-y-1">
              <p dir={isRTL ? 'rtl' : 'ltr'} className="text-[11px] text-[#94A3B8] text-left">
                {t.lab.compressionRatioLabel}
              </p>
              <p className="font-mono text-lg font-bold text-[#34D399] tabular-nums">
                {analysis.compressionRatioPct.toFixed(1)}%{' '}
                <span className="text-[11px] font-normal text-[#94A3B8]">
                  ({Math.round(analysis.originalTotalBits)} → {Math.round(analysis.compressedTotalBits)} b)
                </span>
              </p>
            </div>
          </div>

          {/* Code Table */}
          <div className="surface-card rounded-2xl p-5 space-y-3 print-keep overflow-x-auto" dir="ltr">
            <h3 className="text-sm font-bold text-[#F8FAFC]">{t.lab.symbolTableTitle}</h3>
            <table className="w-full text-xs font-mono text-left border-collapse min-w-[520px]">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                  <th className="py-2 pr-3">Symbol</th>
                  <th className="py-2 pr-3">Count</th>
                  <th className="py-2 pr-3">p(x)</th>
                  <th className="py-2 pr-3">I(x) = log₂(1/p)</th>
                  <th className="py-2 pr-3">Huffman Code</th>
                  <th className="py-2">Len</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {analysis.rows.map((r) => (
                  <tr key={r.symbol}>
                    <td className="py-2 pr-3 font-bold text-[#F8FAFC]">{r.displayLabel}</td>
                    <td className="py-2 pr-3 text-[#CBD5E1]">{Number(r.count.toFixed(3))}</td>
                    <td className="py-2 pr-3 text-[#94A3B8]">{r.probability.toFixed(4)}</td>
                    <td className="py-2 pr-3 text-[#FBBF24]">{r.selfInfo.toFixed(3)}</td>
                    <td className="py-2 pr-3 font-bold text-[#34D399] tracking-widest">{r.code}</td>
                    <td className="py-2 text-[#22D3EE]">{r.codeLength}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {analysis.encodedSample && (
              <div className="pt-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div className="min-w-0 flex-1 break-all text-[#94A3B8]">
                  {t.lab.encodedLabel} <span className="text-[#34D399]">{analysis.encodedSample}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onCopy(analysis.encodedSample!.replace(/\s+/g, ''), t.lab.bitsName)}
                  className="print-hide inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-white/[0.08] bg-[#070B14] text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <Copy className="w-3 h-3" aria-hidden="true" />
                  <span>{t.common.copy}</span>
                </button>
              </div>
            )}
          </div>

          {/* Interactive SVG Huffman Tree */}
          <div className="surface-card rounded-2xl p-5 space-y-3 print-keep" dir="ltr">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#F8FAFC]">{t.lab.treeTitle}</h3>
                <p className="text-[11px] text-[#94A3B8]">{t.lab.treeSubtitle}</p>
              </div>
              <div className="print-hide inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                  aria-label={t.lab.zoomOutAria}
                  className="p-1.5 rounded-lg border border-white/[0.08] bg-[#070B14] text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  aria-label={t.lab.zoomResetAria}
                  className="px-2 py-1 rounded-lg border border-white/[0.08] bg-[#070B14] font-mono text-[11px] text-[#CBD5E1] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 inline mr-1" aria-hidden="true" />
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
                  aria-label={t.lab.zoomInAria}
                  className="p-1.5 rounded-lg border border-white/[0.08] bg-[#070B14] text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/[0.07] bg-[#070B14] p-3 print-svg-wrap">
              <svg
                width={analysis.svgWidth * zoom}
                height={analysis.svgHeight * zoom}
                viewBox={`0 0 ${analysis.svgWidth} ${analysis.svgHeight}`}
                className="mx-auto block max-w-none print-huffman-svg"
                role="img"
                aria-label={t.lab.treeAria}
              >
                {/* Edges */}
                {analysis.layoutEdges.map((edge, idx) => {
                  const midX = (edge.fromX + edge.toX) / 2;
                  const midY = (edge.fromY + edge.toY) / 2;
                  return (
                    <g key={idx}>
                      <line
                        x1={edge.fromX}
                        y1={edge.fromY}
                        x2={edge.toX}
                        y2={edge.toY}
                        stroke={
                          edge.bit === '0'
                            ? isDark
                              ? '#06B6D4'
                              : '#0891B2'
                            : isDark
                            ? '#10B981'
                            : '#059669'
                        }
                        strokeOpacity={isDark ? 0.75 : 0.85}
                        strokeWidth={2}
                      />
                      <rect
                        x={midX - 9}
                        y={midY - 9}
                        width={18}
                        height={18}
                        rx={5}
                        fill={isDark ? '#070B14' : '#FFFFFF'}
                        stroke={
                          edge.bit === '0'
                            ? isDark
                              ? '#06B6D4'
                              : '#0891B2'
                            : isDark
                            ? '#10B981'
                            : '#059669'
                        }
                        strokeWidth={1}
                        className="print-edge-bg"
                      />
                      <text
                        x={midX}
                        y={midY + 4}
                        textAnchor="middle"
                        fontSize="11"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                        fill={
                          edge.bit === '0'
                            ? isDark
                              ? '#22D3EE'
                              : '#0891B2'
                            : isDark
                            ? '#34D399'
                            : '#047857'
                        }
                      >
                        {edge.bit}
                      </text>
                    </g>
                  );
                })}

                {/* Nodes */}
                {analysis.layoutNodes.map((node) => (
                  <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                    <rect
                      x={node.isLeaf ? -30 : -24}
                      y={-20}
                      width={node.isLeaf ? 60 : 48}
                      height={40}
                      rx={node.isLeaf ? 10 : 20}
                      fill={
                        isDark
                          ? node.isLeaf
                            ? '#0F1624'
                            : '#141D2F'
                          : node.isLeaf
                          ? '#FFFFFF'
                          : '#E5EDF5'
                      }
                      stroke={
                        node.isLeaf
                          ? isDark
                            ? '#10B981'
                            : '#059669'
                          : isDark
                          ? '#06B6D4'
                          : '#0891B2'
                      }
                      strokeWidth={node.isLeaf ? 2 : 1.5}
                      className={node.isLeaf ? 'print-leaf-node' : 'print-inner-node'}
                    />
                    <text
                      y={-2}
                      textAnchor="middle"
                      fontSize={node.isLeaf ? '12' : '11'}
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                      fill={isDark ? '#F8FAFC' : '#0F172A'}
                    >
                      {node.isLeaf ? node.label.slice(0, 6) : node.weight}
                    </text>
                    {node.isLeaf && (
                      <text
                        y={13}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        fill={isDark ? '#94A3B8' : '#475569'}
                      >
                        w={node.weight}
                      </text>
                    )}
                  </g>
                ))}
              </svg>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
