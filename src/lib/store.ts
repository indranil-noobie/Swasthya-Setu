'use client';

import {useSyncExternalStore} from 'react';
import type {MedicalRecord,Medication} from './data';
import {createClient} from './supabase/client';

type State={records:MedicalRecord[];medicines:Medication[];loading:boolean;error:string;};
const initial:State={records:[],medicines:[],loading:true,error:''};
let state:State=initial;
let hydrated=false;
let hydrationPromise:Promise<void>|null=null;
const listeners=new Set<()=>void>();
function emit(){listeners.forEach(listener=>listener());}
async function readJson<T>(response:Response):Promise<T>{const body=await response.json().catch(()=>({}));if(!response.ok)throw new Error(typeof body.error==='string'?body.error:'The request failed. Please try again.');return body as T;}
function hydrate(){
 if(typeof window==='undefined'||hydrated)return;
 hydrated=true;
 state={...state,loading:true,error:''};
 hydrationPromise=(async()=>{
  try{
   const supabase=createClient();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user)throw new Error('Sign in to access your health records.');
   const [recordsResponse,medicinesResponse]=await Promise.all([fetch('/api/patient/records',{cache:'no-store'}),fetch('/api/patient/medicines',{cache:'no-store'})]);
   const [{records},{medicines}]=await Promise.all([readJson<{records:MedicalRecord[]}>(recordsResponse),readJson<{medicines:Medication[]}>(medicinesResponse)]);
   state={...state,records,medicines,loading:false,error:''};
  }catch(error){state={...state,records:[],medicines:[],loading:false,error:error instanceof Error?error.message:'Unable to load your records.'};}
  emit();
 })();
}
export async function refreshPatientStore(){hydrated=false;hydrationPromise=null;hydrate();await hydrationPromise;}
export function usePatientStore(){return useSyncExternalStore(callback=>{listeners.add(callback);hydrate();return()=>listeners.delete(callback);},()=>state,()=>initial);}
export async function addRecord(record:MedicalRecord){
 const response=await fetch('/api/patient/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record)});
 const {record:saved}=await readJson<{record:MedicalRecord}>(response);
 state={...state,records:[saved,...state.records]};emit();return saved;
}
export async function addMedicine(medicine:Medication){
 const response=await fetch('/api/patient/medicines',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:medicine.name,dose:medicine.dose,frequency:medicine.frequency})});
 const {medicine:saved}=await readJson<{medicine:Medication}>(response);
 state={...state,medicines:[saved,...state.medicines]};emit();return saved;
}
export async function stopMedicine(id:string){
 const response=await fetch('/api/patient/medicines',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,status:'stopped'})});
 await readJson<{ok:boolean}>(response);
 state={...state,medicines:state.medicines.map(medicine=>medicine.id===id?{...medicine,status:'stopped'}:medicine)};emit();
}
