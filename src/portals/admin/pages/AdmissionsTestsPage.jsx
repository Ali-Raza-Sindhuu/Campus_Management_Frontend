import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CalendarClock, Download, Plus, Upload } from 'lucide-react';
import { useAdmissionsLookups, useAdmissionsOperations, useCycles, useTestSession, useTestSessions } from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { Drawer } from '@/shared/ui/Drawer';
import { Field, Input } from '@/shared/ui/Field';
import { formatDate, formatTime } from '@/shared/lib/format';

function SessionForm({cycles,lookups,onSave,busy}) {
  const [form,setForm]=useState({cycleId:'',testName:'',startsAt:'',durationMin:120,rooms:[]});
  const set=(key,value)=>setForm((current)=>({...current,[key]:value}));
  const addRoom=()=>set('rooms',[...form.rooms,{roomId:'',seatCapacity:1}]);
  const roomEdit=(index,key,value)=>set('rooms',form.rooms.map((room,i)=>i===index?{...room,[key]:value}:room));
  const submit=async(e)=>{e.preventDefault();await onSave({...form,cycleId:Number(form.cycleId),durationMin:Number(form.durationMin),startsAt:new Date(form.startsAt).toISOString(),rooms:form.rooms.map((room)=>({roomId:Number(room.roomId),seatCapacity:Number(room.seatCapacity)}))});};
  return <form id="test-session-form" className="space-y-4" onSubmit={submit}>
    <Field label="Admission cycle" required>{(props)=><Select required value={form.cycleId} onChange={(e)=>set('cycleId',e.target.value)} {...props}><option value="">Choose cycle…</option>{cycles.map((cycle)=><option key={cycle.id} value={cycle.id}>{cycle.code} · {cycle.name}</option>)}</Select>}</Field>
    <Field label="Session name" required>{(props)=><Input required maxLength={150} value={form.testName} onChange={(e)=>set('testName',e.target.value)} {...props}/>}</Field>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Date & time" required>{(props)=><Input type="datetime-local" required value={form.startsAt} onChange={(e)=>set('startsAt',e.target.value)} {...props}/>}</Field><Field label="Duration (minutes)" required>{(props)=><Input type="number" min="15" max="480" value={form.durationMin} onChange={(e)=>set('durationMin',e.target.value)} {...props}/>}</Field></div>
    <div><div className="mb-2 flex justify-between"><p className="text-sm font-semibold">Venue rooms</p><Button type="button" size="sm" variant="secondary" onClick={addRoom}><Plus className="size-4"/>Add room</Button></div>{form.rooms.map((room,index)=><div key={index} className="mb-2 grid gap-2 sm:grid-cols-[1fr_120px_auto]"><Select aria-label="Exam venue room" value={room.roomId} onChange={(e)=>roomEdit(index,'roomId',e.target.value)}><option value="">Choose room…</option>{lookups.rooms.map((item)=><option key={item.id} value={item.id}>{item.buildingName} · {item.code} (capacity {item.examCapacity})</option>)}</Select><Input aria-label="Room seat capacity" type="number" min="1" value={room.seatCapacity} onChange={(e)=>roomEdit(index,'seatCapacity',e.target.value)}/><Button type="button" size="sm" variant="ghost" onClick={()=>set('rooms',form.rooms.filter((_,i)=>i!==index))}>Remove</Button></div>)}</div>
    <Button type="submit" className="sr-only" loading={busy}>Create test session</Button>
  </form>;
}

function SessionDetail({id,operations}) {
  const query=useTestSession(id);
  const [marks,setMarks]=useState([]);
  useEffect(()=>setMarks((query.data?.candidates??[]).map((candidate)=>({id:candidate.id,rollNo:candidate.rollNo,attendance:candidate.attendance,marks:candidate.marks??''}))),[query.data?.id,query.data?.status]);
  const update=(index,key,value)=>setMarks((rows)=>rows.map((row,i)=>i===index?{...row,[key]:value}:row));
  const run=async(mutation,message)=>{try{await mutation.mutateAsync(id);toast.success(message);}catch(error){toast.error(error.message);}};
  const importCsv=async(file)=>{
    if(!file)return;
    const text=await file.text();const lines=text.trim().split(/\r?\n/);const header=lines.shift().split(',').map((item)=>item.trim().toLowerCase());
    const at={rollNo:header.indexOf('rollno'),attendance:header.indexOf('attendance'),marks:header.indexOf('marks')};
    if(at.rollNo<0){toast.error('CSV needs a rollNo column.');return;}
    const records=new Map(lines.map((line)=>{const cols=line.split(',').map((item)=>item.trim());return [cols[at.rollNo],{attendance:cols[at.attendance]||'present',marks:cols[at.marks]??''}];}));
    setMarks((rows)=>rows.map((row)=>records.has(row.rollNo)?{...row,...records.get(row.rollNo)}:row));
    toast.success('CSV marks loaded. Review them and save the grid.');
  };
  if(query.isLoading)return <div className="p-6 text-ink-500">Loading session…</div>;
  if(query.error)return <div className="p-5 text-danger-700">{query.error.message}</div>;
  const session=query.data;
  const save=async()=>{try{await operations.marks.mutateAsync({id,rows:marks.map((row)=>({id:row.id,attendance:row.attendance,marks:row.marks===''?null:Number(row.marks)}))});toast.success('Marks saved');}catch(error){toast.error(error.message);}};
  return <div className="space-y-5 p-1">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display text-xl font-bold">{session.testName}</h2><p className="mt-1 text-sm text-ink-500">{session.cycleCode} · {formatDate(session.startsAt)} at {formatTime(session.startsAt)} · {session.durationMin} minutes · {session.capacity} seats</p><div className="mt-2 flex flex-wrap gap-2">{session.rooms.map((room)=><span key={room.roomId} className="rounded-full bg-ink-100 px-3 py-1 text-xs">{room.buildingName} · {room.roomCode}: {room.seatCapacity}</span>)}</div></div><StatusBadge status={session.status}/></div>
    <div className="flex flex-wrap gap-2"><Button size="sm" onClick={()=>run(operations.allocate,'Candidates allocated')} disabled={!['scheduled','draft'].includes(session.status)}>Allocate candidates</Button><Button size="sm" variant="secondary" onClick={()=>run(operations.rollSlips,'Roll slips published')} disabled={session.status!=='allocated'}><Download className="size-4"/>Publish roll slips</Button><label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-ink-300 px-3 text-sm font-semibold hover:bg-ink-50"><Upload className="size-4"/>Import CSV<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e)=>importCsv(e.target.files?.[0])}/></label><Button size="sm" variant="secondary" onClick={save} loading={operations.marks.isPending}>Save marks</Button><Button size="sm" variant="secondary" onClick={()=>run(operations.verifyMarks,'Marks verified')} disabled={session.status!=='marks_entered'}>Verify marks</Button><Button size="sm" onClick={()=>run(operations.publishResults,'Results published')} disabled={session.status!=='marks_verified'}>Publish results</Button></div>
    <div className="overflow-x-auto rounded-lg border border-ink-200"><table className="w-full text-sm"><thead className="bg-ink-50 text-left"><tr>{['Roll no.','Applicant','Room / seat','Attendance','Marks','Verification'].map((label)=><th key={label} className="px-3 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-ink-100">{session.candidates.map((candidate,index)=><tr key={candidate.id}><td className="px-3 py-2 font-mono">{candidate.rollNo}</td><td className="px-3 py-2">{candidate.applicantName} · {candidate.applicationNo}</td><td className="px-3 py-2">{candidate.roomCode??'—'} / {candidate.seatNo??'—'}</td><td className="px-3 py-2"><Select aria-label={`Attendance ${candidate.rollNo}`} value={marks[index]?.attendance??candidate.attendance} onChange={(e)=>update(index,'attendance',e.target.value)}><option value="unmarked">Unmarked</option><option value="present">Present</option><option value="absent">Absent</option><option value="excused">Excused</option></Select></td><td className="px-3 py-2"><Input aria-label={`Marks ${candidate.rollNo}`} type="number" min="0" max="100" step="0.01" value={marks[index]?.marks??''} onChange={(e)=>update(index,'marks',e.target.value)} /></td><td className="px-3 py-2">{candidate.verifiedBy?'Verified':'—'}</td></tr>)}</tbody></table>{!session.candidates.length&&<div className="p-8 text-center text-sm text-ink-500">Allocate candidates to populate the marks grid.</div>}</div>
  </div>;
}

/** A-307 Admission test sessions, room allocations, roll slips and marks grid. */
export default function AdmissionsTestsPage() {
  useDocumentTitle('Admission tests');
  const [cycleId,setCycleId]=useState('');
  const [selectedId,setSelectedId]=useState(null);
  const [open,setOpen]=useState(false);
  const cycles=useCycles({page:1,pageSize:100,sort:'-opens'});
  const lookups=useAdmissionsLookups();
  const sessions=useTestSessions(cycleId?{cycleId:Number(cycleId)}:{});
  const operations=useAdmissionsOperations();
  const create=async(body)=>{try{const result=await operations.createTest.mutateAsync(body);toast.success('Test session created');setOpen(false);setSelectedId(result.data.id);}catch(error){toast.error(error.message);}};
  const rows=sessions.data??[];
  return <div><PageHeader title="Admission tests" description="Schedule test sessions, allocate venues and candidates, then verify and publish results." actions={<Button onClick={()=>setOpen(true)}><Plus className="size-4"/>Create session</Button>}/>
    <div className="mt-5 flex items-center gap-3"><label htmlFor="test-cycle" className="text-sm font-semibold">Cycle</label><Select id="test-cycle" className="w-72" value={cycleId} onChange={(e)=>setCycleId(e.target.value)}><option value="">All cycles</option>{(cycles.data?.items??[]).map((cycle)=><option key={cycle.id} value={cycle.id}>{cycle.code} · {cycle.name}</option>)}</Select></div>
    <div className="mt-5 overflow-hidden rounded-xl border border-ink-200 bg-white"><table className="w-full text-sm"><thead className="bg-ink-50 text-left"><tr>{['Session','Cycle','Date / time','Candidates','Capacity','Status',''].map((label)=><th key={label} className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-ink-100">{rows.map((row)=><tr key={row.id}><td className="px-4 py-3 font-semibold">{row.testName}</td><td className="px-4 py-3">{row.cycleCode}</td><td className="px-4 py-3">{formatDate(row.startsAt)} · {formatTime(row.startsAt)}</td><td className="px-4 py-3">{row.candidateCount}</td><td className="px-4 py-3">{row.capacity}</td><td className="px-4 py-3"><StatusBadge status={row.status}/></td><td className="px-4 py-3"><Button size="sm" variant="secondary" onClick={()=>setSelectedId(row.id)}>Manage</Button></td></tr>)}</tbody></table>{sessions.isLoading?<div className="p-8 text-center">Loading sessions…</div>:!rows.length&&<div className="p-8"><EmptyState icon={CalendarClock} title="No test sessions" description="Create a session to schedule a test and assign rooms."/></div>}</div>
    <Drawer open={open} onOpenChange={setOpen} title="Create test session" width="wide" footer={({requestClose})=><div className="flex justify-end gap-2"><Button variant="secondary" onClick={requestClose}>Cancel</Button><Button type="submit" form="test-session-form" loading={operations.createTest.isPending}>Create session</Button></div>}>{lookups.data&&<SessionForm cycles={cycles.data?.items??[]} lookups={lookups.data} onSave={create} busy={operations.createTest.isPending}/>}</Drawer>
    <Drawer open={Boolean(selectedId)} onOpenChange={(value)=>!value&&setSelectedId(null)} title="Test session details" width="wide" footer={({requestClose})=><div className="flex justify-end"><Button variant="secondary" onClick={requestClose}>Close</Button></div>}>{selectedId&&<SessionDetail id={selectedId} operations={operations}/>}</Drawer>
  </div>;
}
