import { useMemo, useRef, useState } from 'react';
import { useInView } from 'motion/react';
import { RotateCcw, RotateCw } from 'lucide-react';
import { campusPlan } from '@/features/campus/campusPlan';
import { CoverArt } from '@/shared/ui/public';
import { formatNumber, plural } from '@/shared/lib/format';
import './CampusModel.css';

/**
 * The campus as an architect's white model — docs/10 §13. Positions, sizes and floors are the real ones from the API.
 * Drag to walk around it; the building under the pointer (or the keyboard) turns crimson and tells about itself.
 */
export default function CampusModel({ buildings, heading, action }) {
  const plan = useMemo(() => campusPlan(buildings), [buildings]);
  const [code, setCode] = useState(null);
  const [turn, setTurn] = useState(-32);
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);
  const stage = useRef(null);
  const seen = useInView(stage, { once: true, amount: 0.3 });
  if (!plan) return null;
  const active = plan.blocks.find((block) => block.building.code === code) ?? plan.blocks.reduce((best, block) => (block.width * block.depth > best.width * best.depth ? block : best));
  const shown = active.building;

  const down = (event) => { drag.current = { x: event.clientX, turn, moved: false }; };
  const move = (event) => {
    if (!drag.current) return;
    const distance = event.clientX - drag.current.x;
    if (!drag.current.moved && Math.abs(distance) < 6) return;
    if (!drag.current.moved) { drag.current.moved = true; setDragging(true); event.currentTarget.setPointerCapture?.(event.pointerId); }
    setTurn(drag.current.turn - distance * 0.35);
  };
  const up = () => { drag.current = null; setDragging(false); };
  const pick = (next) => { if (!drag.current?.moved) setCode(next); };

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-10">
      <div>
        {heading}
        <div className="mt-6" aria-live="polite">
          <div className="hidden h-36 overflow-hidden rounded-md lg:block"><CoverArt src={shown.photoUrl} seed={shown.code} /></div>
          <h3 className="mt-4 text-[22px] font-medium leading-tight text-white">{shown.name}</h3>
          <p className="mt-1.5 text-[14.5px] text-side-text">
            {[shown.status === 'planned' ? 'Planned' : null, plural(shown.totalFloors, 'floor'), shown.roomCount > 0 ? plural(shown.roomCount, 'room') : null, shown.teachingSeats > 0 ? `${formatNumber(shown.teachingSeats)} seats` : null].filter(Boolean).join(', ')}
          </p>
        </div>
        {action && <div className="mt-6">{action}</div>}
      </div>

      <div className="relative">
        <div ref={stage} className="campus-stage" data-dragging={dragging || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <div className="campus-ground" data-up={seen || undefined} style={{ '--turn': `${turn}deg`, '--w': plan.width, '--d': plan.depth }}>
            {plan.blocks.map((block, index) => (
              <button key={block.building.code} type="button" className="campus-block" data-active={block === active || undefined} data-planned={block.building.status === 'planned' || undefined}
                aria-label={block.building.name} aria-pressed={block === active} onPointerEnter={() => pick(block.building.code)} onFocus={() => setCode(block.building.code)} onClick={() => setCode(block.building.code)}
                style={{ '--x': block.x, '--y': block.y, '--bw': block.width, '--bd': block.depth, '--floors': block.floors, '--delay': `${index * 45}ms` }}>
                <i className="roof" /><i className="wall south" /><i className="wall north" /><i className="wall east" /><i className="wall west" />
                {block === active && <span className="campus-flag">{block.building.name}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="absolute bottom-0 right-0 flex">
          {[['Turn left', RotateCw, 45], ['Turn right', RotateCcw, -45]].map(([label, Icon, step]) => <button key={label} type="button" aria-label={label} onClick={() => setTurn(turn + step)} className="flex size-11 items-center justify-center bg-side-800 text-night-0 transition-colors hover:bg-brand-600"><Icon className="size-5" /></button>)}
        </div>
      </div>
    </div>
  );
}
