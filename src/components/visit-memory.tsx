'use client';
import {useState} from 'react';

export function VisitMemory({patientId}:{patientId:string}){
 const [text,setText]=useState('');
 const [busy,setBusy]=useState(false);
 async function load(){
  setBusy(true);
  try{
   const response=await fetch(`/api/doctor/patients/${patientId}/memory`,{cache:'no-store'});
   const data=await response.json();
   setText(data.summary||data.error||'No summary available.');
  }catch{setText('Could not load the summary. Please retry.');}
  setBusy(false);
 }
 return <section className="record-preview" style={{marginBottom:14}}>
  <h2>Since the last visit</h2>
  <p>What the patient has noted, recalled by Geniffy. Confirm it with the patient.</p>
  <button type="button" onClick={load} disabled={busy}>{busy?'Retrieving…':'Retrieve summary'}</button>
  {text&&<p style={{whiteSpace:'pre-line'}}>{text}</p>}
 </section>;
}
