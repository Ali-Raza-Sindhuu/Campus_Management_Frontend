import { useState } from "react";
import { notificationPreferences as seed } from "../mockData";
import type { NotificationPreference } from "../types";
import { PageHeader } from "../ReportsSettingsShared";

export default function NotificationSettingsPage(){
 const [items,setItems]=useState<NotificationPreference[]>(seed);const [saved,setSaved]=useState(false);
 const change=(id:string,key:"email"|"inApp",value:boolean)=>{setItems(items.map(x=>x.id===id?{...x,[key]:value}:x));setSaved(false);};
 return <div className="p-4 sm:p-6"><PageHeader title="Notification Settings" description="Choose which HRMS events should send email and in-app notifications."/>
 <div className="overflow-hidden rounded-xl border bg-white"><div className="grid grid-cols-[1fr_90px_90px] gap-2 border-b bg-slate-50 p-4 text-xs font-semibold uppercase text-slate-500 sm:grid-cols-[1fr_120px_120px]"><span>Notification event</span><span className="text-center">Email</span><span className="text-center">In-app</span></div>{items.map(n=><div key={n.id} className="grid grid-cols-[1fr_90px_90px] items-center gap-2 border-b p-4 last:border-0 sm:grid-cols-[1fr_120px_120px]"><div><p className="text-sm font-medium">{n.label}</p><p className="mt-1 text-xs text-slate-500">{n.description}</p></div><div className="text-center"><input aria-label={`${n.label} email`} type="checkbox" checked={n.email} onChange={e=>change(n.id,"email",e.target.checked)} className="h-4 w-4 accent-sky-700"/></div><div className="text-center"><input aria-label={`${n.label} in-app`} type="checkbox" checked={n.inApp} onChange={e=>change(n.id,"inApp",e.target.checked)} className="h-4 w-4 accent-sky-700"/></div></div>)}</div><div className="mt-5 flex justify-end"><button onClick={()=>setSaved(true)} className="rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-medium text-white">Save preferences</button></div>{saved&&<p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">Preferences saved in local page state only. A production version must persist these settings to the user's account.</p>}</div>;
}
