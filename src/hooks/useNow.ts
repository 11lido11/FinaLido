import { useEffect, useState } from 'react';

/**
 * Returns the current epoch timestamp in milliseconds, ticking on `intervalMs`.
 * Automatically cleans up the interval on unmount.
 */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}
