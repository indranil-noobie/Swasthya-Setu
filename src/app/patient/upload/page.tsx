'use client';

import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,CheckCircle2,FileUp,Mic,Square,UploadCloud} from 'lucide-react';
import {addRecord} from '@/lib/store';
import {hospitalGroups} from '@/lib/wb-hospitals';
import {photosToPdf} from '@/lib/photos-to-pdf';
import {PhotoCapture,type Photo} from '@/components/photo-capture';
import {Card,PageHeading,PrivacyNote,Status,Toast} from '@/components/ui';

type Kind='Prescription'|'Report';
const reportTypes=['Blood sugar','HbA1c','CBC','Lipid profile','LFT','Creatinine','TSH','Urine routine','ECG','Chest X-ray','Other'];
const frequencies=['Once daily','Twice daily','Three times daily','At night','Only when needed','Other'];
const OTHER_MEDICINE='__other__';
const OTHER_HOSPITAL='__other_hospital__';
const medicineGroups:{group:string;items:string[]}[]=[
 {group:'Pain and fever',items:['Paracetamol 500 mg','Dolo 650','Ibuprofen 400 mg','Diclofenac 50 mg']},
 {group:'Infection',items:['Amoxicillin 500 mg','Augmentin 625','Azithromycin 500 mg','Ciprofloxacin 500 mg','Cefixime 200 mg','Metronidazole 400 mg']},
 {group:'Diabetes',items:['Metformin 500 mg','Glimepiride 1 mg','Insulin']},
 {group:'Blood pressure and heart',items:['Amlodipine 5 mg','Telmisartan 40 mg','Losartan 50 mg','Atenolol 50 mg','Atorvastatin 10 mg','Aspirin 75 mg','Clopidogrel 75 mg']},
 {group:'Stomach',items:['Pantoprazole 40 mg','Omeprazole 20 mg','Domperidone 10 mg','ORS']},
 {group:'Allergy, cold and asthma',items:['Cetirizine 10 mg','Levocetirizine 5 mg','Montelukast 10 mg','Salbutamol inhaler']},
 {group:'Thyroid and vitamins',items:['Levothyroxine 50 mcg','Vitamin D3','Vitamin B12','Iron and folic acid','Calcium']},
];
const today=()=>new Date().toISOString().slice(0,10);

export default function UploadPage(){
 const [kind,setKind]=useState<Kind>('Prescription');
 const [medicine,setMedicine]=useState('');
 const [customMedicine,setCustomMedicine]=useState('');
 const [reportType,setReportType]=useState(reportTypes[0]);
 const [customReport,setCustomReport]=useState('');
 const [frequency,setFrequency]=useState(frequencies[0]);
 const [hospital,setHospital]=useState('');
 const [customHospital,setCustomHospital]=useState('');
 const [date,setDate]=useState(today());
 const [details,setDetails]=useState('');
 const [allergy,setAllergy]=useState('');
 const [file,setFile]=useState<File|null>(null);
 const [photos,setPhotos]=useState<Photo[]>([]);
 const [saving,setSaving]=useState(false);
 const [recordSaved,setRecordSaved]=useState(false);
 const [finished,setFinished]=useState(false);
 const [alertCount,setAlertCount]=useState(0);
 const [error,setError]=useState('');
 const [toast,setToast]=useState('');
 const fileRef=useRef<HTMLInputElement>(null);
 const photosRef=useRef<Photo[]>([]);
 photosRef.current=photos;
 const [listening,setListening]=useState(false);
 const [interim,setInterim]=useState('');
 const [voiceLanguage,setVoiceLanguage]=useState('bn-IN');
 const recognizerRef=useRef<any>(null);

 useEffect(()=>()=>{try{recognizerRef.current?.abort?.();}catch{}photosRef.current.forEach(photo=>URL.revokeObjectURL(photo.url));},[]);

 function voice(){
  if(listening){try{recognizerRef.current?.stop();}catch{}return;}
  const win=window as Window&{webkitSpeechRecognition?:new()=>any;SpeechRecognition?:new()=>any};
  const Recognition=win.SpeechRecognition||win.webkitSpeechRecognition;
  if(!Recognition){setError('Voice input works in Google Chrome or Microsoft Edge. Open Swasthya Setu in one of them, or type your notes.');return;}
  if(!window.isSecureContext){setError('The microphone works only on https:// or http://localhost. Open the app at http://localhost:3000 on this computer.');return;}
  const recognizer=new Recognition();
  recognizer.lang=voiceLanguage;recognizer.continuous=true;recognizer.interimResults=true;recognizer.maxAlternatives=1;
  let finalText='';
  recognizer.onstart=()=>{setError('');setListening(true);};
  recognizer.onresult=(event:any)=>{
   let live='';
   for(let i=event.resultIndex;i<event.results.length;i++){const result=event.results[i];if(result.isFinal)finalText+=`${result[0].transcript} `;else live+=result[0].transcript;}
   if(finalText.trim()){const piece=finalText.trim();finalText='';setDetails(value=>`${value}${value&&!value.endsWith(' ')?' ':''}${piece}`);}
   setInterim(live);
  };
  recognizer.onerror=(event:any)=>{
   const code=String(event?.error||'');
   if(code==='aborted')return;
   const messages:Record<string,string>={
    'not-allowed':'Microphone permission is blocked. Click the lock icon in the address bar, allow Microphone, then try again.',
    'service-not-allowed':'Microphone permission is blocked. Click the lock icon in the address bar, allow Microphone, then try again.',
    'no-speech':'No speech was heard. Tap Speak and talk close to the microphone.',
    'audio-capture':'No microphone was found. Connect one and try again.',
    'network':'Voice input needs an internet connection because the browser sends audio to its speech service.',
    'language-not-supported':'This browser does not support that language. Switch the language to English (India).'
   };
   setError(messages[code]||'Voice capture stopped. Please try again or type your notes.');
  };
  recognizer.onend=()=>{setListening(false);setInterim('');recognizerRef.current=null;};
  recognizerRef.current=recognizer;
  try{recognizer.start();}catch{setListening(false);setError('The microphone could not start. Please try again.');}
 }

 function clearPhotos(){photosRef.current.forEach(photo=>URL.revokeObjectURL(photo.url));setPhotos([]);}
 // A chosen file and camera photos are alternatives, so choosing one clears the other.
 function pickFile(selected:File|null){
  setError('');
  if(selected&&(selected.size>10*1024*1024||!['application/pdf','image/jpeg','image/png','image/webp'].includes(selected.type))){
   setFile(null);if(fileRef.current)fileRef.current.value='';
   setError('Choose a PDF, JPG, PNG, or WebP file smaller than 10 MB.');return;
  }
  if(selected)clearPhotos();
  setFile(selected);
 }
 function changePhotos(update:(previous:Photo[])=>Photo[]){
  setPhotos(update);
  setFile(null);if(fileRef.current)fileRef.current.value='';
 }

 function reset(){
  setMedicine('');setCustomMedicine('');setCustomReport('');setHospital('');setCustomHospital('');setDetails('');setAllergy('');setFile(null);clearPhotos();setDate(today());
  setRecordSaved(false);setFinished(false);setAlertCount(0);setError('');
  if(fileRef.current)fileRef.current.value='';
 }

 async function save(event:React.FormEvent){
  event.preventDefault();setError('');
  const medicineName=medicine===OTHER_MEDICINE?customMedicine.trim():medicine.trim();
  const hospitalName=hospital===OTHER_HOSPITAL?customHospital.trim():hospital.trim();
  const name=kind==='Prescription'?medicineName:(reportType==='Other'?customReport.trim():reportType);
  if(!name){setError(kind==='Prescription'?(medicine===OTHER_MEDICINE?'Type the name of the medicine.':'Choose a medicine from the list, or choose Other.'):'Enter the report name.');return;}
  if(hospital===OTHER_HOSPITAL&&!hospitalName){setError('Type the name of the hospital or clinic, or choose one from the list.');return;}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>today()){setError('Choose a valid date that is not in the future.');return;}
  setSaving(true);
  try{
   // Turn the camera photos into one PDF before anything is saved, so a failure here leaves nothing half-done.
   let upload=file;
   if(photos.length){
    try{upload=await photosToPdf(photos.map(photo=>photo.blob),`${name}-${date}`);}
    catch(cause){throw new Error(cause instanceof Error?cause.message:'The photos could not be turned into a PDF.');}
   }
   if(!recordSaved){
    if(kind==='Prescription'){
     // Saved straight to the medicines list, so it appears on the Medicines page with its dose and frequency.
     const directions=details.trim()||'As directed';
     const suffix=hospitalName?` · Prescribed at ${hospitalName}`:'';
     const dose=(directions.slice(0,Math.max(10,120-suffix.length))+suffix).slice(0,120);
     const response=await fetch('/api/patient/medicines',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,dose,frequency})});
     const result=await response.json().catch(()=>({}));
     if(!response.ok)throw new Error(result.error||'Could not save the medicine. Please retry.');
     setAlertCount(Array.isArray(result.alerts)?result.alerts.length:0);
    }else{
     await addRecord({id:'',kind:'Investigation',title:name,hospital:hospitalName||'Patient reported',date,diagnosis:name,details:details.trim(),status:'reported'});
    }
    if(allergy.trim())await addRecord({id:'',kind:'Allergy',title:allergy.trim(),hospital:hospitalName||'Patient reported',date,diagnosis:allergy.trim(),details:'',status:'reported'});
    setRecordSaved(true);
   }
   if(upload){
    const form=new FormData();form.set('file',upload);form.set('title',name);form.set('date',date);
    const response=await fetch('/api/patient/documents',{method:'POST',body:form});
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(`Your record is saved, but the file did not upload: ${result.error||'please press Save again to retry the upload.'}`);
   }
   setFinished(true);
   setToast(kind==='Prescription'?'Saved. The medicine is now in your Medicines list.':upload?'Saved. The file is in Reports and the entry is in your health history.':'Record saved to your health history.');
  }catch(cause){
   setError(cause instanceof Error?cause.message:'Could not save. Please retry.');
  }finally{setSaving(false);}
 }

 return <div className="page">
  <PageHeading eyebrow="Add to your health history" title="Add a record" subtitle="Choose what you are adding, fill in the details, and save in one step." action={<Link className="btn btn-secondary" href="/patient/dashboard"><ArrowLeft size={15}/> Back</Link>}/>
  <div className="grid grid-2"><div><Card className="section-card">
   <div className="card-heading"><h2 className="card-title">What would you like to add?</h2></div>
   <div className="pill-tabs" role="group" aria-label="Record type">{(['Prescription','Report'] as Kind[]).map(value=><button type="button" key={value} aria-pressed={kind===value} className={`pill-tab ${kind===value?'active':''}`} onClick={()=>{setKind(value);setError('');}} disabled={saving||finished}>{value==='Prescription'?'Prescription':'Report'}</button>)}</div>
   <form onSubmit={save} style={{marginTop:18,display:'grid',gap:14}}>
    {kind==='Prescription'?<>
     <div className="field"><label htmlFor="medicine">Medicine *</label><select id="medicine" value={medicine} onChange={event=>setMedicine(event.target.value)} required disabled={recordSaved}><option value="" disabled>Select a medicine</option>{medicineGroups.map(group=><optgroup key={group.group} label={group.group}>{group.items.map(item=><option key={item} value={item}>{item}</option>)}</optgroup>)}<option value={OTHER_MEDICINE}>Other (type the name)</option></select></div>
     {medicine===OTHER_MEDICINE&&<div className="field"><label htmlFor="medicine-other">Medicine name *</label><input id="medicine-other" maxLength={160} placeholder="Type the medicine name and strength" value={customMedicine} onChange={event=>setCustomMedicine(event.target.value)} required disabled={recordSaved}/></div>}
     <div className="field"><label htmlFor="frequency">How often</label><select id="frequency" value={frequency} onChange={event=>setFrequency(event.target.value)} disabled={recordSaved}>{frequencies.map(value=><option key={value} value={value}>{value}</option>)}</select></div>
    </>:<>
     <div className="field"><label htmlFor="report-type">Report type *</label><select id="report-type" value={reportType} onChange={event=>setReportType(event.target.value)} disabled={recordSaved}>{reportTypes.map(value=><option key={value} value={value}>{value}</option>)}</select></div>
     {reportType==='Other'&&<div className="field"><label htmlFor="report-name">Report name *</label><input id="report-name" maxLength={160} placeholder="Name of the test or report" value={customReport} onChange={event=>setCustomReport(event.target.value)} required disabled={recordSaved}/></div>}
    </>}
    <div className="field"><label htmlFor="hospital">Hospital or clinic</label><select id="hospital" value={hospital} onChange={event=>setHospital(event.target.value)} disabled={recordSaved}><option value="">Not sure or not applicable</option>{hospitalGroups.map(group=><optgroup key={group.location} label={group.location}>{group.hospitals.map(item=><option key={item.name} value={item.name}>{item.name} ({item.type})</option>)}</optgroup>)}<option value={OTHER_HOSPITAL}>Other (type the name)</option></select></div>
    {hospital===OTHER_HOSPITAL&&<div className="field"><label htmlFor="hospital-other">Hospital or clinic name *</label><input id="hospital-other" maxLength={200} placeholder="Type the hospital, clinic or organisation name" value={customHospital} onChange={event=>setCustomHospital(event.target.value)} required disabled={recordSaved}/></div>}
    <div className="field"><label htmlFor="record-date">Date *</label><input id="record-date" type="date" max={today()} value={date} onChange={event=>setDate(event.target.value)} required disabled={recordSaved}/></div>
    <div className="field"><label htmlFor="record-details">{kind==='Prescription'?'Dose and directions':'Result or notes'}</label><textarea id="record-details" maxLength={5000} placeholder={kind==='Prescription'?'For example, 1 tablet after food for 5 days':'Key results or anything the doctor said'} value={details} onChange={event=>setDetails(event.target.value)} disabled={recordSaved}/>{interim&&<span className="row-sub">Hearing: {interim}</span>}</div>
    <div className="upload-tools"><label className="field"><span>Voice input language</span><select value={voiceLanguage} onChange={event=>setVoiceLanguage(event.target.value)} disabled={listening}><option value="bn-IN">Bengali</option><option value="en-IN">English (India)</option></select></label><button type="button" className="btn btn-secondary" onClick={voice} disabled={recordSaved}>{listening?<Square size={15}/>:<Mic size={15}/>}{listening?'Stop':'Speak'}</button></div>
    <div className="field"><label htmlFor="allergy">Allergy or reaction to note (optional)</label><input id="allergy" maxLength={160} placeholder="For example, penicillin" value={allergy} onChange={event=>setAllergy(event.target.value)} disabled={recordSaved}/></div>
    <div className="field"><label htmlFor="record-file">Attach the {kind==='Prescription'?'prescription':'report'} (photo or PDF)</label><input ref={fileRef} id="record-file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={event=>pickFile(event.target.files?.[0]??null)} disabled={finished}/>{file&&<span className="row-sub">Selected: {file.name}</span>}</div>
    <div className="field"><span>Or take photos of the {kind==='Prescription'?'prescription':'report'}</span><PhotoCapture photos={photos} setPhotos={changePhotos} disabled={finished}/></div>
    {error&&<p className="login-error" role="alert">{error}</p>}
    {!finished?<button className="btn btn-primary" type="submit" disabled={saving}><FileUp size={15}/> {saving?(photos.length?'Making PDF and saving…':'Saving…'):recordSaved?'Retry upload':'Save record'}</button>
    :<div style={{display:'grid',gap:9}}><p className="login-notice" role="status"><CheckCircle2 size={14}/> Saved.{alertCount>0?` The safety check found ${alertCount} thing${alertCount===1?'':'s'} for your doctor to review.`:''}</p>{kind==='Prescription'&&<Link className="btn btn-secondary" href="/patient/medicines">View my medicines</Link>}<Link className="btn btn-secondary" href="/patient/reports">View reports</Link><Link className="btn btn-secondary" href="/patient/history">View health history</Link><button type="button" className="btn btn-primary" onClick={reset}>Add another record</button></div>}
   </form>
  </Card></div><div>
   <Card className="section-card"><div className="card-heading"><h2 className="card-title">Your information stays yours</h2><UploadCloud size={17} color="#6290a9"/></div><div className="record-preview"><h4>Saved in one step</h4><p>Pressing Save adds the medicine to your Medicines list, or the report to your health history, and uploads any attached file to Reports. Photos you take are combined into one PDF on your device first. Entries are marked patient reported until a clinician verifies them. Files go to a private Supabase bucket.</p></div><div style={{height:13}}/><PrivacyNote>Your changes are sent to your signed-in Swasthya Setu account.</PrivacyNote></Card>
   <Card className="section-card" style={{marginTop:14}}><div className="card-heading"><h2 className="card-title">Status</h2><Status tone={finished?'green':'warn'}>{finished?'Saved':'Not saved yet'}</Status></div><div className="record-preview"><p>{kind==='Prescription'?'The medicine is checked against your allergies and current medicines when a doctor opens your record.':'Standard report types help the system warn when the same test is repeated too soon.'}</p></div></Card>
  </div></div>
  {toast&&<Toast message={toast} onDone={()=>setToast('')}/>}
 </div>;
}
