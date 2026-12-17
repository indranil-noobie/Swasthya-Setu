'use client';

import {useCallback,useEffect,useState} from 'react';
import {AlertTriangle,Check,Pencil,Pill,Plus,Search} from 'lucide-react';
import {refreshPatientStore,usePatientStore} from '@/lib/store';
import {Card,CardHeading,PageHeading,Status,Toast} from '@/components/ui';

const commonMedicines=['Dolo 650','Crocin','Calpol','Combiflam','Brufen','Voveran','Ecosprin','Augmentin','Mox','Novamox','Azithral','Ciplox','Taxim-O','Monocef','Bactrim','Glycomet','Amaryl','Telma','Amlokind','Storvas','Pan 40','Omez','Cardace','Envas','Paracetamol','Ibuprofen','Amoxicillin','Azithromycin','Metformin','Atorvastatin','Amlodipine','Pantoprazole','Aspirin'];
const strengths=['5 mg','10 mg','20 mg','40 mg','50 mg','100 mg','250 mg','500 mg','650 mg','1 g','Other'];
const frequencies=['Once daily','Twice daily','Three times daily','At night','Every 8 hours','Only when needed','Other'];
const durations=['3 days','5 days','7 days','10 days','14 days','1 month','Ongoing'];
const stopReasons:{value:string;label:string}[]=[{value:'completed',label:'I finished the course'},{value:'side_effect',label:'It caused a side effect'},{value:'no_response',label:'It did not help'},{value:'allergy',label:'I had an allergic reaction'},{value:'other',label:'Another reason'}];
const alertTitles:Record<string,string>={allergy_exact:'Matches a recorded allergy',allergy_class:'Same family as a recorded allergy',failed_before:'You stopped this before',duplicate_therapy:'You may already take this'};
type Extra={stopReason:string|null;stopCategory:string|null;stoppedAt:string|null;duration:string};
type SafetyAlert={alert_type:string;severity:string;drug:string;detail:string};

export default function MedicinesPage(){
 const {medicines,loading,error}=usePatientStore();
 const [add,setAdd]=useState(false);const [name,setName]=useState('');const [strength,setStrength]=useState('');const [customStrength,setCustomStrength]=useState('');const [frequency,setFrequency]=useState(frequencies[0]);const [duration,setDuration]=useState('');
 const [toast,setToast]=useState('');const [formError,setFormError]=useState('');const [saving,setSaving]=useState(false);
 const [alerts,setAlerts]=useState<SafetyAlert[]>([]);const [alertFor,setAlertFor]=useState('');
 const [stopTarget,setStopTarget]=useState<{id:string;name:string}|null>(null);const [stopCategory,setStopCategory]=useState('completed');const [stopNote,setStopNote]=useState('');
 const [changeTarget,setChangeTarget]=useState<{id:string;name:string;dose:string;frequency:string}|null>(null);const [newStrength,setNewStrength]=useState('');const [newCustom,setNewCustom]=useState('');const [newFrequency,setNewFrequency]=useState('');
 const [dialogError,setDialogError]=useState('');const [dialogBusy,setDialogBusy]=useState(false);
 const [query,setQuery]=useState('');
 const [extra,setExtra]=useState<Record<string,Extra>>({});

 const reload=useCallback(async()=>{
  try{
   const response=await fetch('/api/patient/medicines',{cache:'no-store'});const body=await response.json();
   if(!response.ok)return;
   const map:Record<string,Extra>={};
   for(const item of body.medicines??[])map[item.id]={stopReason:item.stopReason??null,stopCategory:item.stopCategory??null,stoppedAt:item.stoppedAt??null,duration:item.duration??''};
   setExtra(map);
  }catch{}
 },[]);
 useEffect(()=>{void reload();},[reload,medicines.length]);

 async function call(method:'POST'|'PATCH',payload:Record<string,unknown>){
  const response=await fetch('/api/patient/medicines',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'Something went wrong. Please retry.');
  return result;
 }
 async function refreshAll(){await refreshPatientStore();await reload();}

 function openAdd(){setAdd(true);setFormError('');setName('');setStrength('');setCustomStrength('');setFrequency(frequencies[0]);setDuration('');}
 async function save(event:React.FormEvent){
  event.preventDefault();
  const dose=strength==='Other'?customStrength.trim():strength;
  if(name.trim().length<2||!dose){setFormError('Enter the medicine name and choose its strength.');return;}
  setSaving(true);setFormError('');
  try{
   const result=await call('POST',{name:name.trim(),dose,frequency,duration});
   const found=Array.isArray(result.alerts)?result.alerts as SafetyAlert[]:[];
   setAlerts(found);setAlertFor(name.trim());
   setAdd(false);
   setToast(found.length?'Medicine saved. Please read the safety notes.':'Medicine saved to your account.');
   await refreshAll();
  }catch(cause){setFormError(cause instanceof Error?cause.message:'Medicine could not be saved. Please retry.');}
  finally{setSaving(false);}
 }

 async function confirmStop(){
  if(!stopTarget)return;
  setDialogBusy(true);setDialogError('');
  try{
   await call('PATCH',{id:stopTarget.id,status:'stopped',stopCategory,stopReason:stopNote.trim()||stopReasons.find(item=>item.value===stopCategory)?.label||''});
   setToast(`${stopTarget.name} marked as stopped.`);setStopTarget(null);setStopNote('');setStopCategory('completed');
   await refreshAll();
  }catch(cause){setDialogError(cause instanceof Error?cause.message:'Medicine status was not updated.');}
  finally{setDialogBusy(false);}
 }
 async function confirmChange(){
  if(!changeTarget)return;
  const dose=newStrength==='Other'?newCustom.trim():newStrength;
  if(!dose&&!newFrequency){setDialogError('Choose a new strength or a new frequency.');return;}
  setDialogBusy(true);setDialogError('');
  try{
   await call('PATCH',{id:changeTarget.id,dose:dose||undefined,frequency:newFrequency||undefined});
   setToast(`${changeTarget.name} updated. The earlier dose is kept in your history.`);setChangeTarget(null);setNewStrength('');setNewCustom('');setNewFrequency('');
   await refreshAll();
  }catch(cause){setDialogError(cause instanceof Error?cause.message:'Dose change was not saved.');}
  finally{setDialogBusy(false);}
 }

 const matches=(value:string)=>!query.trim()||value.toLowerCase().includes(query.trim().toLowerCase());
 const active=medicines.filter(medicine=>medicine.status==='active'&&matches(medicine.name));
 const stopped=medicines.filter(medicine=>medicine.status==='stopped'&&matches(medicine.name));
 const reasonLabel=(id:string)=>{const info=extra[id];if(!info)return '';const label=stopReasons.find(item=>item.value===info.stopCategory)?.label;return [label,info.stopReason&&info.stopReason!==label?info.stopReason:''].filter(Boolean).join(' - ');};

 return <div className="page"><PageHeading eyebrow="Your treatment" title="Medicines" subtitle="Review your current and past medicines. Doctors see why a medicine was stopped." action={<button className="btn btn-primary" onClick={openAdd}><Plus size={15}/> Add medicine</button>}/>
  {error&&<div className="alert" role="alert"><span>{error}</span><button className="btn btn-secondary" onClick={()=>void refreshPatientStore()}>Retry</button></div>}
  {alerts.length>0&&<Card className="section-card" style={{marginBottom:15}}><CardHeading title={`Safety notes for ${alertFor}`} action={<Status tone="warn">{alerts.length} to review</Status>}/>{alerts.map((item,index)=><div className="list-row" key={`${item.alert_type}-${index}`}><div className="row-icon"><AlertTriangle size={17}/></div><div className="row-main"><div className="row-title">{alertTitles[item.alert_type]||'Please review'}</div><div className="row-sub">{item.detail}</div></div></div>)}<p className="small muted" style={{lineHeight:1.6}}>These reminders come from the records in your account. They are not medical advice. Please ask your doctor or pharmacist before you take this medicine.</p><button className="btn btn-secondary" onClick={()=>setAlerts([])}>Got it</button></Card>}
  {!loading&&medicines.length>0&&<div className="field" style={{marginBottom:15}}><label htmlFor="medicine-search"><Search size={13}/> Search your medicines</label><input id="medicine-search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Type a medicine name"/></div>}
  {loading?<div className="record-preview" role="status">Loading medicines…</div>:<>
   <Card className="section-card"><CardHeading title="Current medicines" action={<Status tone="green">{active.length} active</Status>}/>{active.map(medicine=><div className="list-row" key={medicine.id}><div className="row-icon"><Pill size={17}/></div><div className="row-main"><div className="row-title">{medicine.name} {medicine.dose}</div><div className="row-sub">{medicine.frequency}{extra[medicine.id]?.duration?` · ${extra[medicine.id].duration}`:''} · started {medicine.date}</div></div><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button className="btn btn-secondary" onClick={()=>{setChangeTarget({id:medicine.id,name:medicine.name,dose:medicine.dose,frequency:medicine.frequency});setNewStrength('');setNewCustom('');setNewFrequency('');setDialogError('');}}><Pencil size={13}/> Change dose</button><button className="btn btn-secondary" onClick={()=>{setStopTarget({id:medicine.id,name:medicine.name});setStopCategory('completed');setStopNote('');setDialogError('');}}>Mark stopped</button></div></div>)}{!active.length&&<p className="small muted">{query?'No active medicine matches your search.':'No active medicines recorded yet.'}</p>}</Card>
   <div style={{height:15}}/><Card className="section-card"><CardHeading title="Past medicines"/>{stopped.map(medicine=><div className="list-row" key={medicine.id}><div className="row-icon"><Pill size={16}/></div><div className="row-main"><div className="row-title">{medicine.name} {medicine.dose}</div><div className="row-sub">{medicine.frequency}{extra[medicine.id]?.stoppedAt?` · stopped ${extra[medicine.id].stoppedAt}`:''}</div>{reasonLabel(medicine.id)&&<div className="row-sub" style={{marginTop:4}}>Why: {reasonLabel(medicine.id)}</div>}</div><Status tone="gray">Stopped</Status></div>)}{!stopped.length&&<div className="record-preview"><p>{query?'No past medicine matches your search.':'No stopped medicines in your account.'}</p></div>}</Card>
  </>}

  {add&&<div className="modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!saving)setAdd(false)}}><Card className="section-card medicine-dialog" role="dialog" aria-modal={true} aria-labelledby="add-medicine-title"><CardHeading title="Add a medicine"/><form onSubmit={save} style={{display:'grid',gap:13}}>
   <div className="field"><label htmlFor="medicine-name">Medicine name</label><input id="medicine-name" list="medicine-suggestions" autoComplete="off" required minLength={2} maxLength={160} value={name} onChange={event=>setName(event.target.value)} placeholder="Start typing, for example Dolo 650"/><datalist id="medicine-suggestions">{commonMedicines.map(item=><option key={item} value={item}/>)}</datalist></div>
   <div className="field"><label htmlFor="medicine-strength">Strength</label><select id="medicine-strength" required value={strength} onChange={event=>setStrength(event.target.value)}><option value="">Choose strength</option>{strengths.map(item=><option key={item} value={item}>{item}</option>)}</select></div>
   {strength==='Other'&&<div className="field"><label htmlFor="medicine-custom">Strength or dose</label><input id="medicine-custom" required maxLength={120} value={customStrength} onChange={event=>setCustomStrength(event.target.value)} placeholder="For example, 2.5 mg or 5 ml"/></div>}
   <div className="field"><label htmlFor="medicine-frequency">How often</label><select id="medicine-frequency" value={frequency} onChange={event=>setFrequency(event.target.value)}>{frequencies.map(item=><option key={item} value={item}>{item}</option>)}</select></div>
   <div className="field"><label htmlFor="medicine-duration">For how long (optional)</label><select id="medicine-duration" value={duration} onChange={event=>setDuration(event.target.value)}><option value="">Not sure</option>{durations.map(item=><option key={item} value={item}>{item}</option>)}</select></div>
   {formError&&<p className="login-error" role="alert">{formError}</p>}<div className="dialog-actions"><button className="btn btn-primary" disabled={saving}><Check size={14}/>{saving?'Saving…':'Save medicine'}</button><button type="button" className="btn btn-secondary" disabled={saving} onClick={()=>setAdd(false)}>Cancel</button></div></form></Card></div>}

  {stopTarget&&<div className="modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!dialogBusy)setStopTarget(null)}}><Card className="section-card medicine-dialog" role="dialog" aria-modal={true}><CardHeading title={`Stop ${stopTarget.name}?`}/><div style={{display:'grid',gap:13}}>
   <p className="small muted" style={{lineHeight:1.6,margin:0}}>It stays in your medicine history. Telling us why helps doctors avoid prescribing it again by mistake.</p>
   <div className="field"><label htmlFor="stop-reason">Why are you stopping it?</label><select id="stop-reason" value={stopCategory} onChange={event=>setStopCategory(event.target.value)}>{stopReasons.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
   <div className="field"><label htmlFor="stop-note">Details (optional)</label><input id="stop-note" maxLength={300} value={stopNote} onChange={event=>setStopNote(event.target.value)} placeholder="For example, rash after two days"/></div>
   {dialogError&&<p className="login-error" role="alert">{dialogError}</p>}<div className="dialog-actions"><button className="btn btn-primary" disabled={dialogBusy} onClick={()=>void confirmStop()}>{dialogBusy?'Saving…':'Mark as stopped'}</button><button className="btn btn-secondary" disabled={dialogBusy} onClick={()=>setStopTarget(null)}>Cancel</button></div></div></Card></div>}

  {changeTarget&&<div className="modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!dialogBusy)setChangeTarget(null)}}><Card className="section-card medicine-dialog" role="dialog" aria-modal={true}><CardHeading title={`Change ${changeTarget.name}`}/><div style={{display:'grid',gap:13}}>
   <p className="small muted" style={{lineHeight:1.6,margin:0}}>Now: {changeTarget.dose}, {changeTarget.frequency}. The earlier dose stays in your history.</p>
   <div className="field"><label htmlFor="new-strength">New strength</label><select id="new-strength" value={newStrength} onChange={event=>setNewStrength(event.target.value)}><option value="">Keep the same</option>{strengths.map(item=><option key={item} value={item}>{item}</option>)}</select></div>
   {newStrength==='Other'&&<div className="field"><label htmlFor="new-custom">New strength or dose</label><input id="new-custom" maxLength={120} value={newCustom} onChange={event=>setNewCustom(event.target.value)} placeholder="For example, 2.5 mg"/></div>}
   <div className="field"><label htmlFor="new-frequency">New frequency</label><select id="new-frequency" value={newFrequency} onChange={event=>setNewFrequency(event.target.value)}><option value="">Keep the same</option>{frequencies.map(item=><option key={item} value={item}>{item}</option>)}</select></div>
   {dialogError&&<p className="login-error" role="alert">{dialogError}</p>}<div className="dialog-actions"><button className="btn btn-primary" disabled={dialogBusy} onClick={()=>void confirmChange()}>{dialogBusy?'Saving…':'Save change'}</button><button className="btn btn-secondary" disabled={dialogBusy} onClick={()=>setChangeTarget(null)}>Cancel</button></div></div></Card></div>}
  {toast&&<Toast message={toast} onDone={()=>setToast('')}/>}
 </div>;
}
