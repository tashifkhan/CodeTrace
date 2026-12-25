import { useState, useEffect } from 'react';

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useCountUp(target: number, duration = 1200, enabled = true, decimals = 0): number {
  const [reduced] = useState(prefersReducedMotion);
  const [value, setValue] = useState(0);
  const animate = enabled && target !== 0 && !reduced;

  useEffect(() => {
    if (!animate) return;

    const scale = 10 ** decimals;
    let start: number | null = null;
    let frame = requestAnimationFrame(function tick(timestamp) {
      start ??= timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      // easeOutQuart
      const eased = 1 - Math.pow(1 - progress, 4);
      setValue(progress < 1 ? Math.round(target * eased * scale) / scale : target);
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration, decimals, animate]);

  if (!enabled) return 0;
  return animate ? value : target;
}
