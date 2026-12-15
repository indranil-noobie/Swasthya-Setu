'use client';

import {useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,Camera,FileUp,Mic,Save,UploadCloud} from 'lucide-react';
import {addRecord} from '@/lib/store';
import {Card,PageHeading,PrivacyNote,Status,Toast} from '@/components/ui';

const recordKinds=['Visit','Prescription','Investigation','Allergy'];
export default function UploadPage(){
 const [kind,setKind]=useState('Visit');
 const [title,setTitle]=useState('');
 const [hospital,setHospital]=useState('');
 const [date,setDate]=useState(new Date().toISOString().slice(0,10));
 const [details,setDetails]=useState('');
 const [draft,setDraft]=useState(false);
 const [recordSaved,setRecordSaved]=useState(false);
 const [saving,setSaving]=useState(false);
 const [uploading,setUploading]=useState(false);
 const [error,setError]=useState('');
 const [toast,setToast]=useState('');
 const [file,setFile]=useState<File|null>(null);
 const [fileRefValue,setFileRefValue]=useState('');
 const fileRef=useRef<HTMLInputElement>(null);
 const [listening,setListening]=useState(false);
 const [voiceLanguage,setVoiceLanguage]=useState('bn-IN');

 function voice(){
  const win=window as Window&{webkitSpeechRecognition?:new()=>any;SpeechRecognition?:new()=>any};
  const Recognition=win.SpeechRecognition||win.webkitSpeechRecognition;
  if(!Recognition){setError('Voice input is not supported in this browser. You can type your notes instead.');return;}
  const recognizer=new Recognition();recognizer.lang=voiceLanguage;recognizer.interimResults=false;recognizer.maxAlternatives=1;
  recognizer.onstart=()=>{setError('');setListening(true);};
  recognizer.onend=()=>setListening(false);
  recognizer.onerror=()=>{setListening(false);setError('Voice capture did not finish. Check microphone permission and try again.');};
  recognizer.onresult=(event:any)=>setDetails(value=>`${value}${value?' ':''}${event.results[0][0].transcript}`);
  try{recognizer.start();}catch{setListening(false);setError('Microphone could not start. Please try again.');}
 }
 function review(event:React.FormEvent){
  event.preventDefault();setError('');
  if(!title.trim()){setError('Add a record title to continue.');return;}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>new Date().toISOString().slice(0,10)){setError('Choose a valid record date that is not in the future.');return;}
  if(file&&(file.size>10*1024*1024||!['application/pdf','image/jpeg','image/png','image/webp'].includes(file.type))){setError('Choose a PDF, JPG, PNG, or WebP file smaller than 10 MB.');return;}
  setDraft(true);
 }
 async function saveRecord(){
  setSaving(true);setError('');
  try{await addRecord({id:'',kind,title:title.trim(),hospital:hospital.trim()||'Patient reported',date,diagnosis:title.trim(),details:details.trim(),status:'reported'});setRecordSaved(true);setToast('Record saved to your health history.');}
  catch(cause){setError(cause instanceof Error?cause.message:'Record could not be saved. Please retry.');}
  finally{setSaving(false);}
 }
 async function uploadFile(){
  if(!file){setError('Choose a file before uploading.');return;}
  setUploading(true);setError('');
  try{
   const form=new FormData();form.set('file',file);form.set('title',title.trim());form.set('date',date);
   const response=await fetch('/api/patient/documents',{method:'POST',body:form});const result=await response.json();
   if(!response.ok)throw new Error(result.error||'Document upload failed.');
   setToast('Document uploaded securely.');setFile(null);setFileRefValue('');if(fileRef.current)fileRef.current.value='';
  }catch(cause){setError(cause instanceof Error?cause.message:'Document upload failed. Please retry.');}
  finally{setUploading(false);}
 }
 function reset(){setTitle('');setDetails('');setHospital('');setFile(null);setFileRefValue('');setDraft(false);setRecordSaved(false);if(fileRef.current)fileRef.current.value='';}

 return <div className="page">
  <PageHeading eyebrow="Add to your health history" title="Add a record" subtitle="Enter details and review them before saving." action={<Link className="btn btn-secondary" href="/patient/dashboard"><ArrowLeft size={15}/> Back</Link>}/>
  <div className="grid grid-2"><div><Card className="section-card">
   <div className="card-heading"><h2 className="card-title">What would you like to add?</h2></div>
   <div className="pill-tabs" role="group" aria-label="Record type">{recordKinds.map(value=><button type="button" key={value} aria-pressed={kind===value} className={`pill-tab ${kind===value?'active':''}`} onClick={()=>setKind(value)}>{value}</button>)}</div>
   <form onSubmit={review} style={{marginTop:18,display:'grid',gap:14}}>
    <div className="field"><label htmlFor="record-title">Record name *</label><input id="record-title" maxLength={160} placeholder="For example, clinic visit or blood test" value={title} onChange={event=>setTitle(event.target.value)} required/></div>
    {kind==='Visit'&&<div className="field"><label htmlFor="hospital">Hospital or clinic</label><input id="hospital" maxLength={200} placeholder="Where did you receive care?" value={hospital} onChange={event=>setHospital(event.target.value)}/></div>}
    <div className="field"><label htmlFor="record-date">Record date *</label><input id="record-date" type="date" max={new Date().toISOString().slice(0,10)} value={date} onChange={event=>setDate(event.target.value)} required/></div>
    <div className="field"><label htmlFor="record-details">Notes or directions</label><textarea id="record-details" maxLength={5000} placeholder="Add details you would like to remember…" value={details} onChange={event=>setDetails(event.target.value)}/></div>
    <div className="upload-tools"><label className="field"><span>Voice input language</span><select value={voiceLanguage} onChange={event=>setVoiceLanguage(event.target.value)}><option value="bn-IN">Bengali</option><option value="en-IN">English (India)</option></select></label><button type="button" className="btn btn-secondary" onClick={voice} disabled={listening}><Mic size={15}/>{listening?'Listening…':'Speak'}</button></div>
    <div className="field"><label htmlFor="record-file">Attach a document (optional)</label><input ref={fileRef} id="record-file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" capture="environment" onChange={event=>{const selected=event.target.files?.[0]??null;setFile(selected);setFileRefValue(selected?.name??'');setError('');}}/>{fileRefValue&&<span className="row-sub">Selected: {fileRefValue}</span>}</div>
    {error&&<p className="login-error" role="alert">{error}</p>}
    <button className="btn btn-primary" type="submit" disabled={recordSaved}><FileUp size={15}/> Review record</button>
   </form>
  </Card></div><div>
   <Card className="section-card"><div className="card-heading"><h2 className="card-title">Your information stays yours</h2><UploadCloud size={17} color="#6290a9"/></div><div className="record-preview"><h4>Check before saving</h4><p>Records you add are marked as patient reported until a clinician verifies them. An attached file is stored in a private Supabase bucket.</p></div><div style={{height:13}}/><PrivacyNote>Your changes are sent to your signed-in CareBridge account.</PrivacyNote></Card>
   {draft&&<Card className="section-card" style={{marginTop:14}}><div className="card-heading"><h2 className="card-title">Review your record</h2><Status tone={recordSaved?'green':'warn'}>{recordSaved?'Saved':'Patient reported'}</Status></div><div className="record-preview"><h4>{title}</h4><p>{kind} · {hospital||'Patient record'} · {date}{details&&<><br/>{details}</>}</p></div>{!recordSaved?<div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:14}}><button className="btn btn-primary" disabled={saving} onClick={saveRecord}><Save size={14}/>{saving?'Saving…':'Confirm and save'}</button><button className="btn btn-secondary" disabled={saving} onClick={()=>setDraft(false)}>Edit details</button></div>:<div style={{display:'grid',gap:9,marginTop:14}}>{file&&<button className="btn btn-secondary" disabled={uploading} onClick={uploadFile}><Camera size={14}/>{uploading?'Uploading securely…':'Upload attached document'}</button>}<Link className="btn btn-secondary" href="/patient/history">View health history</Link><button className="btn btn-primary" onClick={reset}>Add another record</button></div>}{error&&<p className="login-error" role="alert" style={{marginTop:12}}>{error}</p>}</Card>}
  </div></div>
  {toast&&<Toast message={toast} onDone={()=>setToast('')}/>}
 </div>;
}
