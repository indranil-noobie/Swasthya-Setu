import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';

import {patientMemory} from '@/lib/memory';

const failure=(message:string,status=400)=>NextResponse.json({error:message},{status});
export async function GET(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return failure('Sign in to view medicines.',401);
 const {data:patient,error:patientError}=await supabase.from('patients').select('id').eq('profile_id',user.id).maybeSingle();
 if(patientError)return failure('Could not load your patient profile.',500);
 if(!patient)return NextResponse.json({medicines:[]});
 const {data,error}=await supabase.from('medications').select('*').eq('patient_id',patient.id).order('created_at',{ascending:false});
 if(error)return failure('Could not load medicines. Please retry.',500);
 return NextResponse.json({medicines:(data??[]).map(m=>({id:m.id,name:m.name,dose:m.dosage||m.strength||'Dose not recorded',frequency:m.frequency||'Directions not recorded',duration:m.duration??'',prescribedBy:'Your care record',date:m.started_at||m.created_at.slice(0,10),status:m.status,ingredients:m.ingredients??[]}))});
}

export async function POST(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return failure('Sign in before adding a medicine.',401);
 const {data:patient,error:patientError}=await supabase.from('patients').select('id').eq('profile_id',user.id).maybeSingle();
 if(patientError||!patient)return failure('Patient profile is not available for this account.',403);
 let body:any;try{body=await request.json();}catch{return failure('Enter valid medicine details.');}
 const name=typeof body.name==='string'?body.name.trim().slice(0,160):'';
 const dosage=typeof body.dose==='string'?body.dose.trim().slice(0,120):'';
 const frequency=typeof body.frequency==='string'?body.frequency.trim().slice(0,120):'';
 const duration=typeof body.duration==='string'?body.duration.trim().slice(0,80):'';
 if(name.length<2||!dosage||!frequency)return failure('Medicine name, dose, and frequency are required.');
 const {data,error}=await supabase.from('medications').insert({patient_id:patient.id,name,dosage,frequency,duration:duration||null,status:'active',source_status:'patient_reported'}).select('*').single();
 if(error)return failure('Medicine was not saved. Please retry.',500);
 // Best effort: the medicine stays saved even if Geniffy is unreachable.
 await patientMemory(user.id).memories.add(`I started ${name}, ${dosage}, ${frequency}.`).catch(e=>console.error('Geniffy save failed',e));
 return NextResponse.json({medicine:{id:data.id,name:data.name,dose:data.dosage,frequency:data.frequency,prescribedBy:'Patient reported',date:new Date().toISOString().slice(0,10),status:data.status}}, {status:201});
}

export async function PATCH(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return failure('Sign in before updating medicines.',401);
 let body:any;try{body=await request.json();}catch{return failure('Invalid medicine update.');}
 if(typeof body.id!=='string'||body.status!=='stopped')return failure('Choose an active medicine to stop.');
 const {data:patient,error:patientError}=await supabase.from('patients').select('id').eq('profile_id',user.id).maybeSingle();
 if(patientError||!patient)return failure('Patient profile is not available for this account.',403);
 const {data,error}=await supabase.from('medications').update({status:'stopped',stopped_at:new Date().toISOString().slice(0,10)}).eq('id',body.id).eq('patient_id',patient.id).eq('status','active').select('id').maybeSingle();
 if(error)return failure('Medicine status was not updated. Please retry.',500);
 if(!data)return failure('This medicine is no longer active or could not be found.',404);
 return NextResponse.json({ok:true});
}
