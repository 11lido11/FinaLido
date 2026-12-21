import { useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, Compass } from 'lucide-react';
import type { StudyMode } from '../types/progress';
import { useLanguage } from '../i18n/LanguageContext';

interface ModeSwitchProps {
  mode: StudyMode;
  onChange: (mode: StudyMode) => void;
  language?: 'bilingual' | 'en';
  compact?: boolean;
}

export function ModeSwitch({
  mode,
  onChange,
  compact = false,
}: ModeSwitchProps) {
  const { lang, isRTL, t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const courseRef = useRef<HTMLButtonElement>(null);
  const exploreRef = useRef<HTMLButtonElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 4,
    width: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const activeBtn = mode === 'course' ? courseRef.current : exploreRef.current;
    const container = containerRef.current;
    if (!activeBtn || !container) return;

    const update = () => {
      setPill({
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
        ready: true,
      });
    };

    update();
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
    };
  }, [mode, compact, lang]);

  return (
    <div
      ref={containerRef}
      role="group"
      dir="ltr"
      aria-label={t.nav.modeSwitchAria}
      className="ltr-isolate relative inline-flex items-center p-1 rounded-full bg-[#0F1624]/95 border border-white/[0.08] shadow-inner"
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4] shadow-[0_2px_14px_-2px_rgba(6,182,212,0.55)] ${
          pill.ready
            ? 'opacity-100 transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
            : 'opacity-0'
        }`}
        style={{
          width: pill.width,
          transform: `translate3d(${pill.left}px, 0, 0)`,
        }}
      />

      <button
        ref={courseRef}
        type="button"
        dir={isRTL ? 'rtl' : 'ltr'}
        onClick={() => onChange('course')}
        aria-pressed={mode === 'course'}
        className={`relative z-10 active:scale-[0.97] inline-flex items-center gap-1.5 ${
          compact ? 'px-3.5 py-1.5 text-xs' : 'px-4 py-1.5 text-xs sm:text-sm'
        } font-semibold rounded-full transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
          mode === 'course'
            ? 'pill-active-label text-[#F8FAFC]'
            : 'text-[#94A3B8] hover:text-[#F8FAFC]'
        }`}
      >
        <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{lang === 'ar' ? 'المسار' : 'Course'}</span>
      </button>
      <button
        ref={exploreRef}
        type="button"
        dir={isRTL ? 'rtl' : 'ltr'}
        onClick={() => onChange('explore')}
        aria-pressed={mode === 'explore'}
        className={`relative z-10 active:scale-[0.97] inline-flex items-center gap-1.5 ${
          compact ? 'px-3.5 py-1.5 text-xs' : 'px-4 py-1.5 text-xs sm:text-sm'
        } font-semibold rounded-full transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
          mode === 'explore'
            ? 'pill-active-label text-[#F8FAFC]'
            : 'text-[#94A3B8] hover:text-[#F8FAFC]'
        }`}
      >
        <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{lang === 'ar' ? 'استكشاف' : 'Explore'}</span>
      </button>
    </div>
  );
}
