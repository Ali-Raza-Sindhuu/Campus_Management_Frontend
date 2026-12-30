import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Maximize, Minus, Plus } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { calm } from '../useManualUrl';

const LIMITS = [0.05, 2.2];
const none = () => 0;
const NO_EDGE = { left: 0, right: 0, bottom: 0 };
const clamp = (value, [low, high]) => Math.min(high, Math.max(low, value));

/**
 * A large drawing behind a window: drag to move, wheel to zoom, and the camera flies to `focus` ({ x, y, w, h }, null = all).
 * `inset(width)` is the part at the right that a panel covers; `edge` keeps room for controls; `stand` puts the drawing on the bottom; `least` is the smallest zoom for a focus, `phone` for everything on a phone. `overlay(view, size, move)` draws on top in screen units; `move(x, y)` puts a point of the drawing in the middle. Below `far` the drawing gets `is-far`.
 */
export function Board({ width, height, focus = null, inset = none, edge = NO_EDGE, stand = false, far = 0.55, most = 1.15, least = 0, phone = 0, label, className, children, overlay }) {
  const box = useRef(null); const flight = useRef(0); const drag = useRef(null); const now = useRef({ x: 0, y: 0, k: 0.3 });
  const [view, setView] = useState(now.current);
  const [size, setSize] = useState({ w: 1000, h: 420 });
  const show = useCallback((next) => { now.current = next; setView(next); }, []);

  const target = useCallback((area) => {
    const room = { w: Math.max(200, size.w - inset(size.w) - edge.left - edge.right), h: size.h - edge.bottom }; const pad = area ? 24 : 14;
    const look = area ?? { x: 0, y: 0, w: width, h: height };
    const k = clamp(Math.min((room.w - pad * 2) / look.w, (room.h - pad * 2) / look.h), [area ? least : size.w < 700 ? phone : LIMITS[0], area ? most : 1]);
    const start = (free, from, length) => (length * k > free - pad ? pad - from * k : free / 2 - (from + length / 2) * k); // too large: begin at the beginning
    return { k, x: edge.left + start(room.w, look.x, look.w), y: stand ? room.h - (look.y + look.h) * k : start(room.h, look.y, look.h) };
  }, [size, inset, edge, stand, width, height, most, least, phone]);

  const fly = useCallback((next, ms = 700) => {
    cancelAnimationFrame(flight.current);
    if (calm() || !ms) { show(next); return; }
    const from = now.current; const start = performance.now();
    // The middle of the picture travels on a straight line while the zoom changes evenly.
    const centre = (at) => [(size.w / 2 - at.x) / at.k, (size.h / 2 - at.y) / at.k];
    const [ax, ay] = centre(from); const [bx, by] = centre(next);
    const tick = (time) => {
      const part = Math.min(1, (time - start) / ms); const eased = part < 0.5 ? 4 * part ** 3 : 1 - ((-2 * part + 2) ** 3) / 2;
      const k = from.k * (next.k / from.k) ** eased; const x = ax + (bx - ax) * eased; const y = ay + (by - ay) * eased;
      show(part < 1 ? { k, x: size.w / 2 - x * k, y: size.h / 2 - y * k } : next);
      if (part < 1) flight.current = requestAnimationFrame(tick);
    };
    flight.current = requestAnimationFrame(tick);
  }, [show, size]);

  useLayoutEffect(() => {
    const measure = () => { const { clientWidth, clientHeight } = box.current; if (clientWidth) setSize((old) => (old.w === clientWidth && old.h === clientHeight ? old : { w: clientWidth, h: clientHeight })); };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const eye = new ResizeObserver(measure); eye.observe(box.current);
    return () => eye.disconnect();
  }, []);

  const wanted = focus ? `${focus.x},${focus.y},${focus.w},${focus.h}` : 'all'; const first = useRef(true);
  useEffect(() => {
    const area = wanted === 'all' ? null : Object.fromEntries(wanted.split(',').map((value, n) => ['xywh'[n], Number(value)]));
    fly(target(area), first.current ? 0 : 700); first.current = false;
    return () => cancelAnimationFrame(flight.current);
  }, [wanted, target, fly]);

  const zoom = useCallback((by, at) => {
    cancelAnimationFrame(flight.current);
    const { x, y, k } = now.current; const next = clamp(k * by, LIMITS); const [px, py] = at ?? [size.w / 2, size.h / 2];
    show({ k: next, x: px - ((px - x) / k) * next, y: py - ((py - y) / k) * next });
  }, [show, size]);

  const move = useCallback((x, y) => { cancelAnimationFrame(flight.current); const { k } = now.current; show({ k, x: (size.w - inset(size.w)) / 2 - x * k, y: size.h / 2 - y * k }); }, [show, size, inset]);

  useEffect(() => {
    const node = box.current;
    const wheel = (event) => { event.preventDefault(); const at = node.getBoundingClientRect(); zoom(Math.exp(-event.deltaY * 0.0014), [event.clientX - at.left, event.clientY - at.top]); };
    node.addEventListener('wheel', wheel, { passive: false });
    return () => node.removeEventListener('wheel', wheel);
  }, [zoom]);

  const onPointerDown = (event) => { if (event.button === 0) { cancelAnimationFrame(flight.current); drag.current = { x: event.clientX, y: event.clientY, from: now.current, moved: false }; } };
  const onPointerMove = (event) => {
    const at = drag.current; if (!at) return;
    const dx = event.clientX - at.x; const dy = event.clientY - at.y;
    if (!at.moved && Math.hypot(dx, dy) < 5) return;
    if (!at.moved) { at.moved = true; event.currentTarget.setPointerCapture?.(event.pointerId); }
    show({ ...at.from, x: at.from.x + dx, y: at.from.y + dy });
  };
  const onPointerUp = () => { const moved = drag.current?.moved; drag.current = null; if (moved) { box.current.dataset.dragged = 'yes'; setTimeout(() => { if (box.current) delete box.current.dataset.dragged; }, 0); } };
  const onClickCapture = (event) => { if (box.current.dataset.dragged) { event.stopPropagation(); event.preventDefault(); } };

  return (
    <div className={cn('manual-board', className)}>
      {/* The buttons beside it do the same with a keyboard. */}
      <div ref={box} className="manual-board-window" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onClickCapture={onClickCapture}>
        <svg width="100%" height="100%" role="group" aria-label={label} className={cn(view.k < far && 'is-far')}>
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>{children}</g>
        </svg>
        </div>
      {overlay?.(view, size, move)}
      <div className="manual-zoom manual-screen-only">
        <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => zoom(1.3)}><Plus className="size-4" aria-hidden="true" /></button>
        <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => zoom(1 / 1.3)}><Minus className="size-4" aria-hidden="true" /></button>
        <output aria-label="Zoom">{Math.round(view.k * 100)} %</output>
        <button type="button" aria-label="Show all" title="Show all" onClick={() => fly(target(null))}><Maximize className="size-4" aria-hidden="true" /></button>
      </div>
    </div>
  );
}
