import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, Pause, Play, RotateCcw } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { resolveMediaUrl } from '@/shared/lib/media';
import { calm } from '../useManualUrl';
import { ScreenPicture } from './ScreenPicture';

const PAUSE = 4200; // time to read one station

/** The student's file: it gains one entry at every station. */
function StudentFile({ student, stations, at }) {
  return (
    <aside className="manual-file" aria-label={`File of ${student.name}`}>
      <h3>{student.name}</h3>
      <p>{student.programme}, {student.intake}</p>
      <ol>
        {stations.map((station, n) => (
          <li key={station.id} className={cn(n === at && 'is-new')} aria-hidden={n > at || undefined}>
            {n <= at && <><span>{station.entry.label}</span><b>{station.entry.value}</b></>}
          </li>
        ))}
      </ol>
    </aside>
  );
}

/** A-984: the whole working process, 12 stations from first setup to degree. */
export function ProductionLine({ data, stationId, onStation, onShow }) {
  const { production: { student, phases, stations }, features } = data;
  const [playing, setPlaying] = useState(false);
  const rail = useRef(null);
  const at = Math.max(0, stations.findIndex((station) => station.id === stationId));
  const last = stations.length - 1;
  const station = stations[at];
  const go = (to) => { setPlaying(false); onStation(stations[Math.max(0, Math.min(last, to))].id); };

  useEffect(() => {
    if (!playing) return undefined;
    if (at >= last) { setPlaying(false); return undefined; }
    const timer = setTimeout(() => onStation(stations[at + 1].id), PAUSE);
    return () => clearTimeout(timer);
  }, [playing, at, last, stations, onStation]);

  // On a small screen the track is longer than the page: keep the current station in view.
  useEffect(() => {
    const spot = rail.current?.querySelectorAll('li')[at];
    if (spot) rail.current.scrollTo?.({ left: spot.offsetLeft - (rail.current.clientWidth - spot.clientWidth) / 2, behavior: calm() ? 'auto' : 'smooth' });
  }, [at]);

  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') go(at + 1);
    if (event.key === 'ArrowLeft') go(at - 1);
  };
  const PlayIcon = playing ? Pause : at === last ? RotateCcw : Play;

  return (
    <>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <section className="manual-production manual-screen-only" aria-label="Production line" onKeyDown={onKeyDown}>
        <div className="manual-station">
          <img key={station.photo} src={resolveMediaUrl(station.photo)} alt="" className="manual-station-photo" />
          <div key={station.id} className="manual-station-text" aria-live="polite">
            <p className="manual-who">{station.who}</p>
            <h2>{station.title}</h2>
            <p>{station.text}</p>
            <ul style={{ '--screens': Math.max(3, station.screens.length) }}>
              {station.screens.map((id) => {
                const feature = features.find((item) => item.id === id);
                const body = <><ScreenPicture feature={feature} crop /><span>{feature.name}</span></>;
                return <li key={id}>{onShow ? <button type="button" onClick={() => onShow(id)} aria-label={`Show me: ${feature.name}`}>{body}</button> : body}</li>;
              })}
            </ul>
          </div>
          <StudentFile student={student} stations={stations} at={at} />
        </div>

        <div className="manual-track">
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" className="manual-control" aria-label="Previous station" disabled={at === 0} onClick={() => go(at - 1)}><ChevronLeft className="size-4" aria-hidden="true" /></button>
            <button type="button" className="manual-control manual-control-main" aria-label={playing ? 'Pause' : at === last ? 'Play again' : 'Play the whole line'} onClick={() => { if (at === last) onStation(stations[0].id); setPlaying(!playing); }}><PlayIcon className="size-5" aria-hidden="true" /></button>
            <button type="button" className="manual-control" aria-label="Next station" disabled={at === last} onClick={() => go(at + 1)}><ChevronRight className="size-4" aria-hidden="true" /></button>
          </div>
          <div ref={rail} className="manual-rail" style={{ '--at': at, '--count': stations.length }}>
            <div>
              <span className="manual-rail-line" aria-hidden="true"><i /></span>
              <span className={cn('manual-rail-file', !calm() && 'transition-[left] duration-700 ease-out')} aria-hidden="true"><FileText className="size-4" /></span>
              <ol>
                {stations.map((item, n) => (
                  <li key={item.id} className={cn(n < at && 'is-done', n === at && 'is-here')}>
                    <button type="button" aria-current={n === at ? 'step' : undefined} onClick={() => go(n)}><i aria-hidden="true" />{item.title}</button>
                  </li>
                ))}
              </ol>
              <div className="manual-phases">
                {phases.map((phase) => <span key={phase.id} style={{ flexGrow: stations.filter((item) => item.phase === phase.id).length }} className={cn(phase.id === station.phase && 'is-here')}>{phase.title}</span>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="manual-print-only">
        <p>File of {student.name}, {student.programme}, {student.intake}</p>
        {phases.map((phase) => (
          <section key={phase.id}>
            <h2>{phase.title}</h2>
            <table className="manual-table">
              <thead><tr><th>Station</th><th>Who</th><th>What happens</th><th>Entry in the file</th></tr></thead>
              <tbody>{stations.map((item, n) => item.phase === phase.id && <tr key={item.id}><td>{n + 1}. {item.title}</td><td>{item.who}</td><td>{item.text}</td><td>{item.entry.label}: {item.entry.value}</td></tr>)}</tbody>
            </table>
          </section>
        ))}
      </div>
    </>
  );
}
