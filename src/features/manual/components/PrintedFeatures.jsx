/** The written manual: printed only, so the screen stays pictures. */
export function PrintedFeatures({ modules, features }) {
  return (
    <div className="manual-print-only">
      {modules.filter((module) => features.some((feature) => feature.group === module)).map((module) => (
        <section key={module}>
          <h2>{module}</h2>
          <table className="manual-table manual-features">
            <thead><tr><th>Name</th><th>What it does</th><th>Steps</th><th>Note</th></tr></thead>
            <tbody>
              {features.filter((feature) => feature.group === module).map((feature) => (
                <tr key={feature.id}><td>{feature.name}</td><td>{feature.description}</td><td><ol className="list-decimal pl-4">{feature.steps.map((step) => <li key={step}>{step}</li>)}</ol></td><td>{feature.note}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
