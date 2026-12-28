import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '@/shared/lib/media';

const STEP = 15; // degrees between two modules on the rim
const REACH = 4; // modules visible above and below the chosen one
const DRAG = 52; // pixels of dragging for one module
const mod = (value, n) => ((value % n) + n) % n;
const nearest = (value, n) => { const d = mod(value, n); return d > n / 2 ? d - n : d; };

/** A-983: the turntable. Drag, scroll, arrow keys or a click bring a module to the pointer at the right. */
export function ModuleWheel({ modules, covers, value, href, onChange }) {
  const n = modules.length;
  const index = modules.indexOf(value);
  const [turn, setTurn] = useState(index); // counts on past the end, so the wheel always takes the short way
  const box = useRef(null);
  const drag = useRef(null);
  if (mod(turn, n) !== index) setTurn(turn + nearest(index - turn, n));

  const move = useRef(null);
  move.current = (by) => onChange(modules[mod(index + by, n)]);

  useEffect(() => {
    const node = box.current;
    let travelled = 0; let rested = 0;
    const onWheel = (event) => {
      event.preventDefault();
      travelled += event.deltaY;
      if (Math.abs(travelled) < 30 || event.timeStamp - rested < 140) return;
      move.current(Math.sign(travelled));
      travelled = 0; rested = event.timeStamp;
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, []);

  // The keyboard focus travels with the wheel.
  useEffect(() => {
    if (box.current.contains(document.activeElement)) box.current.querySelector('[aria-current]')?.focus({ preventScroll: true });
  }, [index]);

  const onKeyDown = (event) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    move.current(by);
  };
  const onPointerMove = (event) => {
    const held = drag.current;
    if (!held) return;
    const steps = Math.round((held.y - event.clientY) / DRAG);
    if (!held.moved && Math.abs(held.y - event.clientY) > 8) { held.moved = true; box.current.setPointerCapture(event.pointerId); }
    if (steps !== held.steps) { held.steps = steps; onChange(modules[mod(held.index + steps, n)]); }
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <nav ref={box} aria-label="Modules" className="manual-wheel" onKeyDown={onKeyDown}
      onPointerDown={(event) => { drag.current = { y: event.clientY, index, steps: 0, moved: false }; }} onPointerMove={onPointerMove}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <div className="manual-disc" aria-hidden="true">
        <svg viewBox="-100 -100 200 200" style={{ transform: `rotate(${-turn * STEP}deg)` }}>
          <circle r="99" />
          {Array.from({ length: 72 }, (_, t) => <line key={t} x1={t % 3 ? 95.5 : 93} x2="98" transform={`rotate(${t * 5})`} />)}
        </svg>
        <img key={value} src={resolveMediaUrl(covers[value])} alt="" draggable={false} />
      </div>
      <span className="manual-needle" aria-hidden="true" />
      <ul>
        {modules.map((module, i) => {
          const away = nearest(i - turn, n);
          const angle = away * STEP;
          return (
            <li key={module} data-away={Math.min(Math.abs(away), REACH + 1)} style={{ transform: `rotate(${angle}deg) translateX(var(--reach)) rotate(${-angle}deg)` }}>
              <Link to={href(module)} draggable={false} tabIndex={away === 0 ? 0 : -1} aria-current={away === 0 ? 'true' : undefined}>{module}</Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
