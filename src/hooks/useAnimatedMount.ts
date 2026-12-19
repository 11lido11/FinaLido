import { useEffect, useState } from 'react';

/**
 * Keeps a modal mounted briefly during its closing animation so backdrop
 * fade-out and spring-scale exit finish smoothly before unmount.
 */
export function useAnimatedMount(open: boolean, exitMs = 180) {
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      return;
    }
    if (!rendered) return;
    setClosing(true);
    const timer = window.setTimeout(() => {
      setRendered(false);
      setClosing(false);
    }, exitMs);
    return () => window.clearTimeout(timer);
  }, [open, rendered, exitMs]);

  return { rendered, closing };
}
