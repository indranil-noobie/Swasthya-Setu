'use client';
import {useEffect,useRef,useState} from 'react';
import {AlertTriangle,Mic,Printer,Sparkles,Square} from 'lucide-react';
import {Card,CardHeading,Status} from '@/components/ui';
import {parseDictation,type DictatedMedicine,type Dictation} from '@/lib/dictation';

type SafetyAlert={alert_type:string;severity:string;drug:string;detail:string};
type Repeat={test:string;daysSince:number;lastPerformed:string;hospital:string|null};
const alertTitles:Record<string,string>={allergy_exact:'Matches a recorded allergy',allergy_class:'Same family as a recorded allergy',failed_before:'The patient stopped this before',duplicate_therapy:'The patient may already take this'};

export function ConsultationVoice({patientId,onGenerate}:{patientId:string;onGenerate:(dictation:Dictation)=>void}){
 const [language,setLanguage]=useState('bn-IN');
 const [listening,setListening]=useState(false);
 const [transcript,setTranscript]=useState('');
 const [interim,setInterim]=useState('');
 const [error,setError]=useState('');
 const [alerts,setAlerts]=useState<SafetyAlert[]>([]);
 const [repeats,setRepeats]=useState<Repeat[]>([]);
 const [checked,setChecked]=useState(false);
 const recognizerRef=useRef<any>(null);
 useEffect(()=>()=>{try{recognizerRef.current?.abort?.();}catch{}},[]);

 function speak(){
  if(listening){try{recognizerRef.current?.stop();}catch{}return;}
  const win=window as Window&{webkitSpeechRecognition?:new()=>any;SpeechRecognition?:new()=>any};
  const Recognition=win.SpeechRecognition||win.webkitSpeechRecognition;
  if(!Recognition){setError('Voice input works in Google Chrome or Microsoft Edge. Open Swasthya Setu in one of them, or type the consultation below.');return;}
  if(!window.isSecureContext){setError('The microphone works only on https:// or http://localhost.');return;}
  const recognizer=new Recognition();
  recognizer.lang=language;recognizer.continuous=true;recognizer.interimResults=true;recognizer.maxAlternatives=1;
  let finalText='';
  recognizer.onstart=()=>{setError('');setListening(true);};
  recognizer.onresult=(event:any)=>{
   let live='';
   for(let i=event.resultIndex;i<event.results.length;i++){const result=event.results[i];if(result.isFinal)finalText+=`${result[0].transcript} `;else live+=result[0].transcript;}
   if(finalText.trim()){const piece=finalText.trim();finalText='';setTranscript(value=>`${value}${value&&!/[\s.।]$/.test(value)?'. ':value?' ':''}${piece}`);}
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
    'language-not-supported':'This browser does not support that language. Switch to English (India).'
   };
   setError(messages[code]||'Voice capture stopped. Please try again or type the consultation.');
  };
  recognizer.onend=()=>{setListening(false);setInterim('');recognizerRef.current=null;};
  recognizerRef.current=recognizer;
  try{recognizer.start();}catch{setListening(false);setError('The microphone could not start. Please try again.');}
 }

 async function generate(){
  if(!transcript.trim()){setError('Speak or type the consultation first.');return;}
  setError('');setChecked(false);setAlerts([]);setRepeats([]);
  try{recognizerRef.current?.stop?.();}catch{}
  const parsed=parseDictation(transcript);
  onGenerate(parsed);
  if(patientId&&(parsed.medicines.length||parsed.tests.length)){
   try{
    const response=await fetch('/api/doctor/checks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({patientId,drugs:parsed.medicines.map(item=>item.name),tests:parsed.tests})});
    const body=await response.json().catch(()=>({}));
    if(response.ok){setAlerts(Array.isArray(body.alerts)?body.alerts:[]);setRepeats(Array.isArray(body.repeats)?body.repeats:[]);setChecked(true);}
   }catch{}
  }
 }

 return <Card className="section-card" style={{marginBottom:16}}>
  <CardHeading title="Dictate the consultation" action={<Status tone="blue">Voice to prescription</Status>}/>
  <p className="small muted" style={{lineHeight:1.6,marginTop:0}}>Speak in Bengali or English: the problem, the diagnosis, each medicine with its dose, how often and for how long, any tests, and when to come back. Then press Generate prescription. Check every field before saving.</p>
  <div style={{display:'flex',gap:10,alignItems:'end',flexWrap:'wrap'}}>
   <div className="field" style={{minWidth:180}}><label htmlFor="dictation-language">Voice language</label><select id="dictation-language" value={language} onChange={event=>setLanguage(event.target.value)} disabled={listening}><option value="bn-IN">Bengali</option><option value="en-IN">English (India)</option></select></div>
   <button type="button" className="btn btn-secondary" onClick={speak}>{listening?<Square size={15}/>:<Mic size={15}/>} {listening?'Stop':'Speak'}</button>
   <button type="button" className="btn btn-primary" onClick={()=>void generate()}><Sparkles size={15}/> Generate prescription</button>
  </div>
  <div className="field" style={{marginTop:12}}><label htmlFor="dictation-text">What you said (you can edit it)</label><textarea id="dictation-text" rows={4} maxLength={4000} value={transcript} onChange={event=>setTranscript(event.target.value)} placeholder="Example: Patient has fever for three days. Diagnosis viral fever. Paracetamol 500 mg twice daily for five days. Advise CBC. Follow up after one week."/>{interim&&<span className="row-sub">Hearing: {interim}</span>}</div>
  <p className="small muted" style={{marginBottom:0}}>Tip: say medicine names clearly. In Bengali mode the browser may write English medicine names in Bengali letters, and the common ones are still recognised.</p>
  {error&&<p className="login-error" role="alert" style={{marginTop:10}}>{error}</p>}
  {checked&&(alerts.length>0||repeats.length>0)&&<div style={{marginTop:12,display:'grid',gap:8}}>
   {alerts.map((item,index)=><div className="alert" role="alert" key={`${item.alert_type}-${index}`}><AlertTriangle size={17}/><span><strong>{alertTitles[item.alert_type]||'Please review'}: {item.drug}.</strong> {item.detail}</span></div>)}
   {repeats.map((item,index)=><div className="alert" role="alert" key={`${item.test}-${index}`}><AlertTriangle size={17}/><span><strong>Repeated test: {item.test}.</strong> Done {item.daysSince} days ago{item.hospital?` at ${item.hospital}`:''}.</span></div>)}
  </div>}
  {checked&&!alerts.length&&!repeats.length&&<p className="small muted" style={{marginTop:10}}>No allergy, earlier-problem or repeated-test alerts were found in the shared record. The doctor still decides.</p>}
 </Card>;
}

const esc=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

export function PrescriptionPreview({patientName,reason,diagnosis,medicines,investigation,followUp}:{patientName:string;reason:string;diagnosis:string;medicines:DictatedMedicine[];investigation:string;followUp:string}){
 const date=new Date().toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'});
 const rows=medicines.filter(item=>item.name.trim());
 function print(){
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Prescription</title><style>body{font-family:'Segoe UI',Arial,sans-serif;color:#14171B;margin:32px}h1{font-size:22px;margin:0}h2{font-size:15px;margin:18px 0 6px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:7px 6px;border-bottom:1px solid #ccc;font-size:14px}p{margin:4px 0;font-size:14px}.note{margin-top:28px;font-size:12px;color:#555}</style></head><body><h1>Swasthya Setu · Prescription</h1><p>Patient: <strong>${esc(patientName||'')}</strong> · Date: ${esc(date)}</p>${reason?`<h2>Reason for visit</h2><p>${esc(reason)}</p>`:''}${diagnosis?`<h2>Diagnosis</h2><p>${esc(diagnosis)}</p>`:''}<h2>Medicines</h2>${rows.length?`<table><thead><tr><th>Medicine</th><th>Dose</th><th>How often</th><th>For</th></tr></thead><tbody>${rows.map(item=>`<tr><td>${esc(item.name)}</td><td>${esc(item.dose)}</td><td>${esc(item.frequency)}</td><td>${esc(item.duration)}</td></tr>`).join('')}</tbody></table>`:'<p>None</p>'}${investigation?`<h2>Tests advised</h2><p>${esc(investigation)}</p>`:''}${followUp?`<h2>Follow-up</h2><p>${esc(followUp)}</p>`:''}<p class="note">Draft generated from the doctor’s dictation and reviewed by the doctor. Not valid without the doctor’s signature.</p></body></html>`;
  const win=window.open('','_blank');
  if(!win)return;
  win.document.write(html);win.document.close();win.focus();win.print();
 }
 return <Card className="section-card" style={{marginTop:16}}>
  <CardHeading title="Prescription preview" action={<button type="button" className="btn btn-secondary" onClick={print}><Printer size={14}/> Print</button>}/>
  <p className="small muted" style={{marginTop:0}}>Patient: <strong>{patientName||'Not selected'}</strong> · {date}</p>
  {reason&&<div className="record-preview" style={{marginBottom:10}}><h4>Reason for visit</h4><p>{reason}</p></div>}
  {diagnosis&&<div className="record-preview" style={{marginBottom:10}}><h4>Diagnosis</h4><p>{diagnosis}</p></div>}
  <div className="record-preview" style={{marginBottom:10}}><h4>Medicines</h4>{rows.length?<div className="table-wrap"><table className="table"><thead><tr><th>Medicine</th><th>Dose</th><th>How often</th><th>For</th></tr></thead><tbody>{rows.map((item,index)=><tr key={`${item.name}-${index}`}><td className="table-name">{item.name}</td><td>{item.dose||'-'}</td><td>{item.frequency||'-'}</td><td>{item.duration||'-'}</td></tr>)}</tbody></table></div>:<p>No medicine was found in the dictation.</p>}</div>
  {investigation&&<div className="record-preview" style={{marginBottom:10}}><h4>Tests advised</h4><p>{investigation}</p></div>}
  {followUp&&<div className="record-preview" style={{marginBottom:10}}><h4>Follow-up</h4><p>{followUp}</p></div>}
  <p className="small muted" style={{marginBottom:0}}>This is a draft from the dictation. Review it, then use Save visit to patient record to send it to the patient’s account.</p>
 </Card>;
}
