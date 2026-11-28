export const pkr = (value: number) => `PKR ${Math.round(value).toLocaleString('en-PK')}`;
export default function FeeTab() { return <section className="rounded-3xl bg-white p-6 text-sm text-slate-600 shadow-sm">Fee setup is available in the connected Finance workspace. This legacy ERP panel has no local finance records.</section>; }
