import { useCallback, useRef } from 'react';

/**
 * Turns an element gently in 3D towards the pointer (docs/10 §4.1). Writes --tilt-x / --tilt-y on the element;
 * does nothing for touch or when the person asked for reduced motion.
 */
export function useTilt(max = 7) {
  const ref = useRef(null);
  const set = useCallback((x, y) => {
    ref.current?.style.setProperty('--tilt-x', `${x}deg`);
    ref.current?.style.setProperty('--tilt-y', `${y}deg`);
  }, []);
  const onPointerMove = useCallback((event) => {
    if (event.pointerType !== 'mouse' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    set((0.5 - (event.clientY - box.top) / box.height) * max, ((event.clientX - box.left) / box.width - 0.5) * max);
  }, [max, set]);
  const onPointerLeave = useCallback(() => set(0, 0), [set]);
  return { ref, onPointerMove, onPointerLeave };
}

export const tiltStyle = { transform: 'perspective(1100px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))', transformStyle: 'preserve-3d', transition: 'transform 250ms var(--ease-out-soft)' };
