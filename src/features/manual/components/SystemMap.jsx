import { useId } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Building2, ClipboardList, GraduationCap, Library, Megaphone, Newspaper, ScrollText, Settings, ShieldCheck, UserCog, Users, Wallet } from 'lucide-react';

const ICONS = { settings: Settings, access: ShieldCheck, website: Newspaper, admissions: BadgeCheck, academics: GraduationCap, campus: Building2, students: Users, registration: ClipboardList, exams: ScrollText, finance: Wallet, hr: UserCog, services: Library, comms: Megaphone };
const W = 210;
const H = 96;

/** Path and label position between two boxes: sideways between columns, straight down within one, bowed when it must pass a box. */
function route(a, b, nodes) {
  if (a.x === b.x) {
    const down = b.y > a.y;
    if (nodes.some((node) => node.x === a.x && node.y > Math.min(a.y, b.y) && node.y < Math.max(a.y, b.y))) {
      const x = a.x + W; const y1 = a.y + H / 2; const y2 = b.y + H / 2;
      return { d: `M${x} ${y1} C${x + 70} ${y1} ${x + 70} ${y2} ${x + 4} ${y2}`, x: x + 46, y: (y1 + y2) / 2 };
    }
    const x = a.x + W / 2; const y1 = down ? a.y + H : a.y; const y2 = down ? b.y - 4 : b.y + H + 4;
    return { d: `M${x} ${y1} V${y2}`, x, y: (y1 + y2) / 2 + 4 };
  }
  const right = b.x > a.x;
  const x1 = right ? a.x + W : a.x; const x2 = right ? b.x - 4 : b.x + W + 4; const y1 = a.y + H / 2; const y2 = b.y + H / 2;
  const mid = (x1 + x2) / 2;
  return { d: `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`, x: mid, y: (y1 + y2) / 2 - 6 };
}

export function SystemMap({ map, canNavigate }) {
  const marker = useId().replace(/:/g, '');
  const at = Object.fromEntries(map.nodes.map((node) => [node.id, node]));
  return (
    <div className="manual-scroll">
      <svg viewBox={`0 0 ${map.width} ${map.height}`} className="system-map" role="img" aria-label="How the modules connect">
        <defs><marker id={marker} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" className="flow-arrowhead" /></marker></defs>
        {map.edges.map((edge) => {
          const line = route(at[edge.from], at[edge.to], map.nodes);
          return (
            <g key={`${edge.from}-${edge.to}`}>
              <path d={line.d} className={edge.dashed ? 'map-edge map-edge-dashed' : 'map-edge'} markerEnd={`url(#${marker})`} />
              <text x={line.x} y={line.y} textAnchor="middle" className="map-edge-label">{edge.label}</text>
            </g>
          );
        })}
        {map.nodes.map((node) => {
          const Icon = ICONS[node.id] ?? Settings;
          const body = (
            <g className={node.id === 'students' || node.id === 'academics' ? 'map-node map-node-main' : 'map-node'}>
              <rect x={node.x} y={node.y} width={W} height={H} rx={16} />
              <rect x={node.x + 14} y={node.y + 14} width={36} height={36} rx={10} className="map-icon" />
              <Icon x={node.x + 22} y={node.y + 22} width={20} height={20} className="map-glyph" aria-hidden="true" />
              <text x={node.x + 60} y={node.y + 37} className="map-title">{node.title}</text>
              <text x={node.x + 14} y={node.y + 74} className="map-note">{node.note}</text>
            </g>
          );
          return canNavigate
            ? <Link key={node.id} to={`/admin/manual/modules-flows?module=${encodeURIComponent(node.group)}`} aria-label={`${node.title}: open its flows`}>{body}</Link>
            : <g key={node.id}>{body}</g>;
        })}
      </svg>
    </div>
  );
}
