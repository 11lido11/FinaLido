import type { MouseEvent } from 'react';

/**
 * Lightweight mouse-move handler that updates --mx and --my CSS custom
 * properties on the card element with zero React re-renders.
 */
export function handleCardSpotlight(e: MouseEvent<HTMLElement>) {
  const target = e.currentTarget;
  const rect = target.getBoundingClientRect();
  target.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  target.style.setProperty('--my', `${e.clientY - rect.top}px`);
}
