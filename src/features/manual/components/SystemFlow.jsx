import { Link } from 'react-router-dom';
import { ArrowRight, Boxes, CircleUserRound, CreditCard, GraduationCap, Megaphone, ShieldCheck } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

const BOARD = { left: 84, top: 28, column: 220, row: 116, width: 172, height: 78 };

const iconOf = (id) => ({
  access: ShieldCheck,
  academics: GraduationCap,
  students: CircleUserRound,
  finance: CreditCard,
  comms: Megaphone,
  campus: Boxes,
}[id] ?? Boxes);

function point(node, side = 'right') {
  const x = BOARD.left + node.column * BOARD.column;
  const y = BOARD.top + node.row * BOARD.row;
  return side === 'left' ? [x, y + BOARD.height / 2] : [x + BOARD.width, y + BOARD.height / 2];
}

function FlowNode({ node, canNavigate }) {
  const Icon = iconOf(node.id);
  const body = (
    <article className="manual-system-node">
      <span className="manual-system-node-icon"><Icon className="size-5" aria-hidden="true" /></span>
      <div><h3>{node.title}</h3><p>{node.note}</p></div>
    </article>
  );
  return canNavigate ? <Link to={`/admin/manual/modules-flows?module=${encodeURIComponent(node.group)}`} aria-label={`Open ${node.title} module`}>{body}</Link> : body;
}

export function SystemFlow({ map, story, onStory, canNavigate }) {
  const byId = Object.fromEntries(map.nodes.map((node) => [node.id, node]));
  return (
    <div className="manual-system-flow">
      <section className="manual-reference-card manual-system-flow-card" aria-label="How the campus modules connect">
        <p className="manual-system-intro">The campus modules share the same records. Select a module to open its detailed flow and see how information moves through the system.</p>
        <div className="manual-system-board-wrap">
          <div className="manual-system-board">
            <svg className="manual-system-links" viewBox="0 0 1220 520" aria-hidden="true">
              <defs><marker id="manual-system-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" /></marker></defs>
              {map.edges.map((edge) => {
                const [x1, y1] = point(byId[edge.from]); const [x2, y2] = point(byId[edge.to], 'left');
                const mx = (x1 + x2) / 2;
                return <g key={`${edge.from}-${edge.to}`} className={cn('manual-system-edge', edge.dashed && 'is-dashed')}><path d={`M${x1} ${y1} C${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`} markerEnd="url(#manual-system-arrow)" /><text x={mx} y={(y1 + y2) / 2 - 7} textAnchor="middle">{edge.label}</text></g>;
              })}
            </svg>
            {map.nodes.map((node) => <div key={node.id} className="manual-system-node-position" style={{ left: BOARD.left + node.column * BOARD.column, top: BOARD.top + node.row * BOARD.row }}><FlowNode node={node} canNavigate={canNavigate} /></div>)}
          </div>
        </div>
        <div className="manual-system-legend"><span><i className="manual-system-legend-dot" />Module records</span><span><ArrowRight className="size-4" />Inputs and outputs move along each connection</span></div>
      </section>

      <section className="manual-system-support" aria-labelledby="manual-system-support-title">
        <div><h2 id="manual-system-support-title">Supporting workspaces</h2><p>Related modules with their own records and controls.</p></div>
        <div className="manual-system-support-grid">
          {['access', 'services', 'reports'].map((id) => { const node = byId[id]; const Icon = iconOf(id); return <Link key={id} to={canNavigate ? `/admin/manual/modules-flows?module=${encodeURIComponent(node.group)}` : '#'} className="manual-system-support-card"><Icon className="size-8 text-brand-600" aria-hidden="true" /><div><h3>{node.title}</h3><p>{node.note}. This workspace supports the connected campus workflow.</p></div><ArrowRight className="ml-auto size-4 text-ink-400" aria-hidden="true" /></Link>; })}
        </div>
      </section>

      <section className="manual-system-tours" aria-label="System flow stories">
        <span className="font-medium text-ink-700">Walk through:</span>
        {map.stories.map((item) => <button key={item.id} type="button" aria-pressed={item.id === story?.id} onClick={() => onStory(item.id === story?.id ? null : item.id)}>{item.title}</button>)}
      </section>
      {story && <p className="manual-system-story"><strong>{story.title}:</strong> {story.steps.map((step) => byId[step.node]?.title).join(' → ')}</p>}
    </div>
  );
}
