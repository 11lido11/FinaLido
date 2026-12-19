import { useEffect, useRef, useState } from 'react';

function easeOutQuintic(t: number): number {
  // Smooth fast-start, crisp settle matching cubic-bezier(0.22, 1, 0.36, 1) feel
  return 1 - Math.pow(1 - t, 3.2);
}

/**
 * Animates a numeric value smoothly using requestAnimationFrame.
 * Respects prefers-reduced-motion automatically.
 */
export function useCountUp(target: number, durationMs = 600): number {
  const [display, setDisplay] = useState<number>(() => target);
  const prevRef = useRef<number>(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || durationMs <= 0) {
      prevRef.current = target;
      setDisplay(target);
      return;
    }

    const from = prevRef.current;
    if (from === target) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = easeOutQuintic(progress);
      const value = from + (target - from) * eased;
      setDisplay(Math.round(value));

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}
