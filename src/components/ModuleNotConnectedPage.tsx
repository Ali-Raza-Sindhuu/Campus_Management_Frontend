import { CircleHelp } from "lucide-react";

export function ModuleNotConnectedPage({
  title,
  description,
  plannedContent,
}: {
  title: string;
  description: string;
  plannedContent: string[];
}) {
  return (
    <main className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
          <CircleHelp className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Module not connected yet</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
        </div>
      </div>
      <section className="mt-6 rounded-xl bg-slate-50 p-4">
        <h2 className="text-sm font-semibold text-slate-800">Planned module contents</h2>
        <ul className="mt-2 list-inside list-disc space-y-1.5 text-sm text-slate-600">
          {plannedContent.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>
      <p className="mt-4 text-xs text-slate-500">No records are displayed or stored until the corresponding backend API is available.</p>
    </main>
  );
}
