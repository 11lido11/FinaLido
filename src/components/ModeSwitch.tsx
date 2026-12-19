import { useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, Compass } from 'lucide-react';
import type { StudyMode } from '../types/progress';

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
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [mode, compact]);

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label="Study mode selector"
      className="relative inline-flex items-center p-1 rounded-full bg-[#131A29] border border-white/[0.08] shadow-inner"
    >
      {/* Smooth sliding highlight pill */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-[#3B82F6] shadow-[0_2px_12px_-2px_rgba(59,130,246,0.62)] ${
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
        onClick={() => onChange('course')}
        aria-pressed={mode === 'course'}
        className={`relative z-10 active:scale-[0.97] inline-flex items-center gap-1.5 ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-1.5 text-xs sm:text-sm'
        } font-medium rounded-full transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
          mode === 'course'
            ? 'text-[#F8FAFC]'
            : 'text-[#94A3B8] hover:text-[#F8FAFC]'
        }`}
      >
        <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Course</span>
      </button>
      <button
        ref={exploreRef}
        type="button"
        onClick={() => onChange('explore')}
        aria-pressed={mode === 'explore'}
        className={`relative z-10 active:scale-[0.97] inline-flex items-center gap-1.5 ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-1.5 text-xs sm:text-sm'
        } font-medium rounded-full transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
          mode === 'explore'
            ? 'text-[#F8FAFC]'
            : 'text-[#94A3B8] hover:text-[#F8FAFC]'
        }`}
      >
        <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Explore</span>
      </button>
    </div>
  );
}
