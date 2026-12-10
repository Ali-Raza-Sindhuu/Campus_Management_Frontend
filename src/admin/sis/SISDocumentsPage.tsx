import { useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { FileUpload } from "@/components/ui/file-upload";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { addSISDocument, reviewSISDocument, type SISDocumentStatus } from "@/apps/campus-erp/store/sisOperationsSlice";
import { canPerformAdminAction, getActiveAdminRole } from "@/admin/access/adminAccess";

const categories = ["Identity / CNIC", "Previous Qualification", "Photograph", "Domicile", "Equivalence", "Other"];
const id = () => `DOC-${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Date.now()}`;
const input = "mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-500";

export function SISDocumentsPage() {
  const dispatch=useAppDispatch();
  const students=useAppSelector(s=>s.sisRecords.records);
  const documents=useAppSelector(s=>s.sisOperations.documents);
  const role=getActiveAdminRole();
  const canCreate=canPerformAdminAction("/admin/sis/documents","create",role);
  const canEdit=canPerformAdminAction("/admin/sis/documents","edit",role);
  const [studentId,setStudentId]=useState(""); const [category,setCategory]=useState(categories[0]);
  const [expiryDate,setExpiryDate]=useState(""); const [note,setNote]=useState("");
  const [uploadFile,setUploadFile]=useState<File|null>(null);
  const [reviewId,setReviewId]=useState(""); const [reviewNote,setReviewNote]=useState("");
  const [query,setQuery]=useState(""); const [filter,setFilter]=useState("All");
  const [message,setMessage]=useState(""); const [error,setError]=useState("");
  const visible=documents.filter(d=>(filter==="All"||d.status===filter)&&`${students.find(s=>s.id===d.studentId)?.fullName??""} ${d.fileName} ${d.category}`.toLowerCase().includes(query.toLowerCase()));
  const upload=(file?:File)=>{
    if(!canCreate){setError("You do not have permission to add student documents.");return;}
    if(!studentId||!file){setError("Select a student and a file.");return;}
    if(file.size>10*1024*1024){setError("File exceeds the 10 MB metadata intake limit.");return;}
    const now=new Date().toISOString();
    dispatch(addSISDocument({id:id(),studentId,category,fileName:file.name,mimeType:file.type||"application/octet-stream",size:file.size,status:"Pending",expiryDate,note:note.trim(),uploadedAt:now,reviewedAt:"",reviewedBy:"",reviewNote:""}));
    setUploadFile(null);setMessage("Document metadata added to the verification queue.");setError("");setNote("");setExpiryDate("");
  };
  const review=(status:SISDocumentStatus)=>{
    if(!canEdit||!reviewId||!role){setError("Select a document and ensure you have review permission.");return;}
    if(!reviewNote.trim()){setError("Add a review note before verifying or rejecting.");return;}
    dispatch(reviewSISDocument({id:reviewId,status,reviewedBy:role,reviewNote}));
    setMessage(`Document marked ${status.toLowerCase()}.`);setError("");setReviewId("");setReviewNote("");
  };
  const bytes=(n:number)=>n<1024*1024?`${(n/1024).toFixed(1)} KB`:`${(n/1024/1024).toFixed(2)} MB`;
  return <div className="space-y-5">
    <Header title="Documents & Verification" desc="Register student document metadata, review submissions and track expiry dates."/>
    {(message||error)&&<Notice error={error} message={message} clear={()=>{setError("");setMessage("");}}/>}
    <div className="grid gap-3 sm:grid-cols-3"><Metric label="Total documents" value={documents.length}/><Metric label="Pending review" value={documents.filter(d=>d.status==="Pending").length}/><Metric label="Verified" value={documents.filter(d=>d.status==="Verified").length}/></div>
    <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-900">Add student document</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <label className="text-xs font-semibold text-slate-600">Student<select className={input} value={studentId} onChange={e=>setStudentId(e.target.value)}><option value="">Select student</option>{students.map(s=><option key={s.id} value={s.id}>{s.fullName} · {s.studentNumber}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600">Document category<select className={input} value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600">Expiry date (optional)<input type="date" className={input} value={expiryDate} onChange={e=>setExpiryDate(e.target.value)}/></label>
      <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Note<input className={input} value={note} onChange={e=>setNote(e.target.value)} placeholder="Document context or reference"/></label>
      <FileUpload className="sm:col-span-2 lg:col-span-3" ariaLabel="Student document" title="Upload student document" description="Choose a document file · Maximum 10 MB" disabled={!canCreate} selectedFiles={uploadFile?[uploadFile]:[]} onFilesAccepted={files=>{setUploadFile(files[0]??null);upload(files[0]);}}/>
    </div><p className="mt-3 text-xs text-amber-700">Current prototype stores filename, type and size only. File bytes are not uploaded or persisted. Connect secure object storage and malware scanning before production use.</p></section>
    <section className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><h2 className="font-semibold text-slate-900">Verification queue</h2><div className="flex gap-2"><input className="h-10 rounded-xl border border-slate-200 px-3 text-sm" placeholder="Search student or file" value={query} onChange={e=>setQuery(e.target.value)}/><select className="h-10 rounded-xl border border-slate-200 px-3 text-sm" value={filter} onChange={e=>setFilter(e.target.value)}>{["All","Pending","Verified","Rejected"].map(x=><option key={x}>{x}</option>)}</select></div></div>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="text-xs uppercase text-slate-400"><tr>{["Student","Document","File","Size","Expiry","Status","Action"].map(x=><th key={x} className="px-3 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{visible.map(d=><tr key={d.id}><td className="px-3 py-3 font-medium">{students.find(s=>s.id===d.studentId)?.fullName??"Unknown"}</td><td className="px-3 py-3">{d.category}</td><td className="px-3 py-3">{d.fileName}</td><td className="px-3 py-3">{bytes(d.size)}</td><td className="px-3 py-3">{d.expiryDate||"—"}</td><td className="px-3 py-3"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{d.status}</span></td><td className="px-3 py-3"><button onClick={()=>{setReviewId(d.id);setReviewNote("");}} className="text-xs font-semibold text-emerald-700">Review</button></td></tr>)}{visible.length===0&&<tr><td colSpan={7} className="py-10 text-center text-slate-400">No matching documents.</td></tr>}</tbody></table></div>
    </section>
    {reviewId&&<section className="rounded-2xl border border-emerald-200 bg-white p-5"><h2 className="font-semibold">Review document</h2><p className="mt-1 text-xs text-slate-500">{documents.find(d=>d.id===reviewId)?.fileName}</p><textarea className="mt-3 min-h-20 w-full rounded-xl border border-slate-200 p-3 text-sm" placeholder="Required review note" value={reviewNote} onChange={e=>setReviewNote(e.target.value)}/><div className="mt-3 flex flex-wrap gap-2"><button disabled={!canEdit} onClick={()=>review("Verified")} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Verify</button><button disabled={!canEdit} onClick={()=>review("Rejected")} className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-40">Reject</button><button onClick={()=>setReviewId("")} className="rounded-xl border px-4 py-2 text-sm">Cancel</button></div></section>}
  </div>;
}
function Header({title,desc}:{title:string;desc:string}){return <div><p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Student Information System</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1><p className="mt-1 text-sm text-slate-500">{desc}</p></div>}
function Notice({error,message,clear}:{error:string;message:string;clear:()=>void}){return <div className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${error?"border-rose-200 bg-rose-50 text-rose-700":"border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{error?<AlertCircle className="size-4"/>:<CheckCircle2 className="size-4"/>}{error||message}<button className="ml-auto" onClick={clear}>Dismiss</button></div>}
function Metric({label,value}:{label:string;value:number}){return <div className="rounded-2xl border bg-white p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p></div>}
