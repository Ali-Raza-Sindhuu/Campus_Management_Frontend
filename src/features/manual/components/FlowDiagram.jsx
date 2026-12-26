import { useId } from 'react';

/** Greedy word wrap for SVG text. */
export function wrap(text, max) {
  const lines = [];
  for (const word of String(text).split(' ')) {
    if (lines.length && `${lines[lines.length - 1]} ${word}`.length <= max) lines[lines.length - 1] += ` ${word}`;
    else lines.push(word);
  }
  return lines;
}

const Text = ({ lines, x, y, gap, className }) => (
  <text x={x} y={y} className={className}>{lines.map((line, i) => <tspan key={line + i} x={x} dy={i ? gap : 0}>{line}</tspan>)}</text>
);

/** Sizes of one box, so boxes and arrows agree. */
function measure(item, chars) {
  const title = wrap(item.title, chars.title);
  const note = wrap(item.note, chars.note);
  const links = item.links ?? [];
  const noteY = 27 + title.length * 18 + 8;
  const linkY = noteY + note.length * 15 + 12;
  return { title, note, links, noteY, linkY, height: Math.max(96, linkY + links.length * 22) };
}

/**
 * "Needed first" box, then three numbered stages joined by labelled arrows, with a dashed return arrow.
 * The wide drawing is for screens; the tall one is for A4 portrait print.
 */
export function FlowDiagram({ flow, onOpen, hrefFor }) {
  const id = useId().replace(/:/g, '');

  const Open = ({ form, label, children }) => (
    <a href={hrefFor(form)} className="flow-link" aria-label={`Example form: ${label}`}
      onClick={(event) => { if (event.ctrlKey || event.metaKey || event.shiftKey) return; event.preventDefault(); onOpen(form); }}>
      {children}
    </a>
  );

  const draw = (portrait) => {
    const marker = `${id}-${portrait ? 'p' : 's'}`;
    const width = portrait ? 680 : 1180;
    const chars = portrait ? { title: 40, note: 56 } : { title: 21, note: 29 };
    const stages = flow.stages.map((stage) => measure(stage, chars));
    const needHeight = 66;
    const setupHeight = 56 + flow.needs.length * (needHeight + 12);
    const boxWidth = portrait ? 440 : 210;
    const positions = [];
    if (portrait) {
      let y = setupHeight + 70;
      for (const stage of stages) { positions.push({ x: 120, y }); y += stage.height + 52; }
    } else {
      const middle = Math.max(setupHeight, ...stages.map((stage) => stage.height + 40)) / 2 + 16;
      stages.forEach((stage, i) => positions.push({ x: 372 + i * 292, y: middle - stage.height / 2, middle }));
    }
    const lowest = Math.max(16 + setupHeight, ...positions.map((pos, i) => pos.y + stages[i].height));
    const height = lowest + (portrait ? 24 : 64);
    const arrow = (d, key, extra) => <path key={key} d={d} className={extra ?? 'flow-line'} markerEnd={`url(#${marker})`} />;
    const setupX = portrait ? 120 : 20;
    const setupWidth = portrait ? 440 : 300;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={flow.title} className={portrait ? 'flow-svg flow-portrait' : 'flow-svg flow-screen'}>
        <defs><marker id={marker} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" className="flow-arrowhead" /></marker></defs>
        <rect x={setupX} y={16} width={setupWidth} height={setupHeight} rx={16} className="flow-setup" />
        <text x={setupX + 20} y={45} className="flow-heading">Needed first</text>
        {flow.needs.map((item, i) => {
          const y = 60 + i * (needHeight + 12);
          return (
            <Open key={item.title} form={item.form} label={item.title}>
              <g className="flow-need">
                <rect x={setupX + 14} y={y} width={setupWidth - 28} height={needHeight} rx={10} />
                <text x={setupX + 28} y={y + 25} className="flow-title">{item.title}</text>
                <Text lines={wrap(item.note, portrait ? 60 : 40)} x={setupX + 28} y={y + 44} gap={13} className="flow-note" />
              </g>
            </Open>
          );
        })}
        {portrait
          ? arrow(`M340 ${16 + setupHeight} V${positions[0].y - 4}`, 'setup')
          : arrow(`M320 ${positions[0].middle} H${positions[0].x - 4}`, 'setup')}
        {flow.stages.map((stage, i) => {
          const { x, y } = positions[i];
          const box = stages[i];
          return (
            <g key={stage.title}>
              {i > 0 && (portrait
                ? arrow(`M340 ${positions[i - 1].y + stages[i - 1].height} V${y - 4}`, 'in')
                : arrow(`M${positions[i - 1].x + boxWidth} ${positions[i].middle} H${x - 4}`, 'in'))}
              {i > 0 && (
                <text x={portrait ? 354 : x - (292 - boxWidth) / 2} y={portrait ? y - 22 : positions[i].middle - 10} textAnchor={portrait ? 'start' : 'middle'} className="flow-arrow-label">{flow.arrows[i - 1]}</text>
              )}
              <g className={i === 2 ? 'flow-stage flow-stage-goal' : 'flow-stage'}>
                <Open form={stage.form} label={stage.title}>
                  <rect x={x} y={y} width={boxWidth} height={box.height} rx={14} />
                  <circle cx={x + 24} cy={y + 24} r={12} className="flow-badge" />
                  <text x={x + 24} y={y + 28} textAnchor="middle" className="flow-number">{i + 1}</text>
                  <Text lines={box.title} x={x + 44} y={y + 29} gap={18} className="flow-title" />
                  <Text lines={box.note} x={x + 16} y={y + box.noteY} gap={15} className="flow-note" />
                </Open>
                {box.links.map((item, n) => (
                  <Open key={item.title} form={item.form} label={item.title}>
                    <text x={x + 16} y={y + box.linkY + n * 22} className="flow-sub">› {item.title}</text>
                  </Open>
                ))}
              </g>
            </g>
          );
        })}
        {flow.returnLabel && !portrait && (
          <g>
            {arrow(`M${positions[2].x + boxWidth / 2} ${positions[2].y + stages[2].height} V${lowest + 30} H${positions[0].x + boxWidth / 2} V${positions[0].y + stages[0].height + 4}`, 'back', 'flow-return')}
            <text x={(positions[0].x + positions[2].x + boxWidth) / 2} y={lowest + 50} textAnchor="middle" className="flow-arrow-label">{flow.returnLabel}</text>
          </g>
        )}
      </svg>
    );
  };

  return (
    <div className="manual-scroll">
      {draw(false)}
      {draw(true)}
      {flow.returnLabel && <p className="flow-return-print">{flow.returnLabel}</p>}
    </div>
  );
}
