import { Link } from 'react-router-dom';
import { ArrowRight, FileText, Layers3, Play, Search } from 'lucide-react';
import { Button } from '@/shared/ui/Button';

const stageNames = ['Prepare', 'Take action', 'Review', 'Continue'];

function Stage({ number, title, children, tone = 'neutral' }) {
  return <section className={`manual-module-stage is-${tone}`}><header><span>{String(number).padStart(2, '0')}</span><strong>{title}</strong></header>{children}</section>;
}

function StageCard({ feature, title, note, tone = 'work', onShow, linkTo }) {
  return (
    <article className={`manual-module-card is-${tone}`}>
      <div className="manual-module-card-icon"><FileText className="size-5" aria-hidden="true" /></div>
      <div className="min-w-0 flex-1"><h4>{title}</h4><p>{note}</p></div>
      {feature && <div className="manual-module-card-actions"><button type="button" onClick={() => onShow(feature.id)} aria-label={`Show me ${feature.name}`}><Play className="size-3.5" />Show me</button>{linkTo && <Link to={linkTo(feature)} aria-label={`Open ${feature.name}`}><ArrowRight className="size-4" /></Link>}</div>}
    </article>
  );
}

export function ModulesFlowView({ data, params, go }) {
  const byId = Object.fromEntries(data.features.map((feature) => [feature.id, feature]));
  const selectedModule = data.modules.includes(params.get('module')) ? params.get('module') : data.modules[0];
  const features = data.features.filter((feature) => feature.group === selectedModule);
  const selected = features.find((feature) => feature.id === params.get('feature')) ?? features[0];
  const flow = data.flows[selected?.id];
  const stages = flow?.stages ?? [];
  const linkTo = (feature) => `/admin/manual/modules-flows?module=${encodeURIComponent(feature.group)}&feature=${encodeURIComponent(feature.id)}`;
  const stage = (index, fallback) => stages[index] ?? { title: fallback, note: selected?.steps?.[index] ?? selected?.description ?? 'Review the information and continue to the next part of the workflow.', form: selected?.id, links: [] };
  const prepare = stage(0, 'Open the workspace');
  const action = stage(1, 'Complete the task');
  const review = stage(2, 'Review the result');
  const continueStage = stage(3, 'Continue to linked pages');
  const featureOf = (item) => byId[item.form] ?? selected;
  const goFeature = (feature) => go({ module: feature.group, feature: feature.id, form: null }, { replace: true });

  return (
    <div className="manual-modules-flow">
      <nav className="manual-module-tabs" aria-label="Manual modules">
        {data.modules.map((module) => <button key={module} type="button" aria-selected={module === selectedModule} onClick={() => go({ module, feature: null, form: null }, { replace: true })}>{module}</button>)}
      </nav>
      <nav className="manual-function-tabs" aria-label={`${selectedModule} functionalities`}>
        <span>Functionalities</span>
        {features.map((feature) => <button key={feature.id} type="button" aria-current={feature.id === selected.id ? 'page' : undefined} onClick={() => goFeature(feature)}><Search className="size-3.5" aria-hidden="true" />{feature.name}</button>)}
      </nav>

      <section className="manual-reference-card manual-module-flow-card">
        <header className="manual-module-flow-head"><div><p className="manual-overline">{selectedModule}</p><h2>{selected.name}</h2><p>{selected.description}</p></div><Button onClick={() => go({ module: selectedModule, feature: selected.id, form: selected.id })}><Play aria-hidden="true" />Show me</Button></header>
        <div className="manual-module-board">
          <Stage number={1} title={stageNames[0]} tone="source"><div className="manual-module-inputs"><StageCard feature={selected} title="Set up and open" note={prepare.note} tone="source" onShow={() => go({ module: selectedModule, feature: selected.id, form: featureOf(prepare).id })} /><StageCard feature={featureOf(prepare)} title={prepare.title} note={prepare.note} tone="source" onShow={() => go({ module: selectedModule, feature: selected.id, form: featureOf(prepare).id })} /></div></Stage>
          <div className="manual-module-connector"><ArrowRight aria-hidden="true" /></div>
          <Stage number={2} title={stageNames[1]} tone="work"><StageCard feature={featureOf(action)} title={action.title} note={action.note} onShow={() => go({ module: selectedModule, feature: selected.id, form: featureOf(action).id })} /></Stage>
          <div className="manual-module-connector"><ArrowRight aria-hidden="true" /></div>
          <Stage number={3} title={stageNames[2]} tone="review"><StageCard feature={featureOf(review)} title={review.title} note={review.note} tone="review" onShow={() => go({ module: selectedModule, feature: selected.id, form: featureOf(review).id })} /></Stage>
          <div className="manual-module-connector"><ArrowRight aria-hidden="true" /></div>
          <Stage number={4} title={stageNames[3]} tone="linked"><div className="manual-module-results">{(continueStage.links?.length ? continueStage.links : [{ title: continueStage.title, form: continueStage.form }]).map((item) => <Link key={item.title} to={linkTo(featureOf(item))}><span><Layers3 className="size-4" aria-hidden="true" /></span><b>{item.title}</b><ArrowRight className="ml-auto size-4" /></Link>)}</div></Stage>
        </div>
        <div className="manual-module-legend"><span><i className="is-source" />Source information</span><span><i className="is-work" />Working record</span><span><i className="is-review" />Review / validation</span><span><i className="is-linked" />Linked pages</span></div>
      </section>

      <section className="manual-module-actions"><h3>Available actions</h3><div>{(selected.actions ?? []).map((actionName) => <span key={actionName}>{actionName}</span>)}</div><p>Pages and actions depend on your assigned permissions.</p></section>
    </div>
  );
}
