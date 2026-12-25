import { useLayoutEffect, useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';

interface LanguageSwitchProps {
  compact?: boolean;
  className?: string;
}

/**
 * Compact sliding-pill AR | EN interface language switcher.
 * Always keeps its internal track dir="ltr" so offsetLeft measurements are exact across RTL/LTR toggles.
 */
export function LanguageSwitch({ compact = false, className = '' }: LanguageSwitchProps) {
  const { lang, setLang, t } = useLanguage();
  const wrapRef = useRef<HTMLDivElement>(null);
  const arRef = useRef<HTMLButtonElement>(null);
  const enRef = useRef<HTMLButtonElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const update = () => {
      const btn = lang === 'ar' ? arRef.current : enRef.current;
      if (!btn || !wrapRef.current) return;
      setPill({ left: btn.offsetLeft, width: btn.offsetWidth, ready: true });
    };
    update();
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
    };
  }, [lang, compact]);

  return (
    <div
      ref={wrapRef}
      dir="ltr"
      role="group"
      aria-label={t.nav.languageToggleAria}
      className={`ltr-isolate relative inline-flex items-center p-0.5 rounded-full bg-[#0B1120]/90 border border-white/[0.1] shrink-0 select-none ${className}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0 rounded-full bg-gradient-to-r from-[#2563EB] via-[#06B6D4] to-[#10B981] shadow-[0_0_12px_-2px_rgba(6,182,212,0.55)] ${
          pill.ready
            ? 'opacity-100 transition-[transform,width] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]'
            : 'opacity-0'
        }`}
        style={{
          width: pill.width,
          transform: `translate3d(${pill.left}px, 0, 0)`,
        }}
      />
      <button
        ref={arRef}
        type="button"
        aria-pressed={lang === 'ar'}
        onClick={() => setLang('ar')}
        className={`relative z-10 rounded-full font-mono font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px]'
        } ${lang === 'ar' ? 'pill-active-label text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'}`}
      >
        AR
      </button>
      <button
        ref={enRef}
        type="button"
        aria-pressed={lang === 'en'}
        onClick={() => setLang('en')}
        className={`relative z-10 rounded-full font-mono font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px]'
        } ${lang === 'en' ? 'pill-active-label text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'}`}
      >
        EN
      </button>
    </div>
  );
}
