import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';

import {remember} from '@/lib/memory';
import {resolveIngredients} from '@/lib/drugs';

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
 return NextResponse.json({medicines:(data??[]).map(m=>({id:m.id,name:m.name,dose:m.dosage||m.strength||'Dose not recorded',frequency:m.frequency||'Directions not recorded',duration:m.duration??'',prescribedBy:'Your care record',date:m.started_at||m.created_at.slice(0,10),status:m.status,ingredients:m.ingredients??[],stopReason:m.stop_reason??null,stopCategory:m.stop_category??null,stoppedAt:m.stopped_at??null}))});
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
 // Safety check runs before saving so the new medicine does not match itself. It never blocks saving.
 let alerts:any[]=[];
 try{const check=await supabase.rpc('check_prescription',{target_patient:patient.id,drug_names:[name]});if(!check.error&&Array.isArray(check.data))alerts=check.data;}catch{}
 const ingredients=await resolveIngredients(supabase,name);
 const {data,error}=await supabase.from('medications').insert({patient_id:patient.id,name,ingredients,dosage,frequency,duration:duration||null,status:'active',source_status:'patient_reported'}).select('*').single();
 if(error)return failure('Medicine was not saved. Please retry.',500);
 // Best effort: the medicine stays saved even if Geniffy is unreachable.
 await remember(user.id,`On ${new Date().toISOString().slice(0,10)} I started ${name}, ${dosage}, ${frequency}.`);
 return NextResponse.json({medicine:{id:data.id,name:data.name,dose:data.dosage,frequency:data.frequency,prescribedBy:'Patient reported',date:new Date().toISOString().slice(0,10),status:data.status},alerts}, {status:201});
}

// Stop a medicine (optionally with a reason) or change its dose/frequency.
// Body: {id, status:'stopped', stopReason?, stopCategory?} or {id, dose?, frequency?, stopReason?}
export async function PATCH(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return failure('Sign in before updating medicines.',401);
 let body:any;try{body=await request.json();}catch{return failure('Invalid medicine update.');}
 if(typeof body.id!=='string')return failure('Choose an active medicine to update.');
 const reason=typeof body.stopReason==='string'?body.stopReason.trim().slice(0,300):'';
 const allowedCategories=['side_effect','no_response','allergy','completed','other'];
 const category=typeof body.stopCategory==='string'&&allowedCategories.includes(body.stopCategory)?body.stopCategory:'other';
 const newDose=typeof body.dose==='string'&&body.dose.trim()?body.dose.trim().slice(0,120):null;
 const newFrequency=typeof body.frequency==='string'&&body.frequency.trim()?body.frequency.trim().slice(0,120):null;
 const stopping=body.status==='stopped';
 if(!stopping&&!newDose&&!newFrequency)return failure('Choose an active medicine to stop.');
 const {data:patient,error:patientError}=await supabase.from('patients').select('id').eq('profile_id',user.id).maybeSingle();
 if(patientError||!patient)return failure('Patient profile is not available for this account.',403);
 const {data:current,error:currentError}=await supabase.from('medications').select('name,dosage,frequency').eq('id',body.id).eq('patient_id',patient.id).eq('status','active').maybeSingle();
 if(currentError)return failure('Medicine status was not updated. Please retry.',500);
 if(!current)return failure('This medicine is no longer active or could not be found.',404);
 const today=new Date().toISOString().slice(0,10);
 if(!stopping){
  const {data:newId,error:changeError}=await supabase.rpc('correct_medication',{med_id:body.id,new_dosage:newDose,new_frequency:newFrequency,stop_now:false,reason:reason||null,category:null});
  if(changeError)return failure('Dose change was not saved. Please retry.',500);
  await remember(user.id,`On ${today} my ${current.name} changed to ${newDose??current.dosage}, ${newFrequency??current.frequency}.`);
  return NextResponse.json({ok:true,medicineId:newId});
 }
 // Preferred: the database function records the reason. Falls back to the plain update if it is not installed yet.
 const stopped=await supabase.rpc('correct_medication',{med_id:body.id,new_dosage:null,new_frequency:null,stop_now:true,reason:reason||null,category});
 if(stopped.error){
  const {data,error}=await supabase.from('medications').update({status:'stopped',stopped_at:today}).eq('id',body.id).eq('patient_id',patient.id).eq('status','active').select('id').maybeSingle();
  if(error)return failure('Medicine status was not updated. Please retry.',500);
  if(!data)return failure('This medicine is no longer active or could not be found.',404);
 }
 await remember(user.id,`On ${today} I stopped ${current.name}${reason?` because ${reason}`:''}${category==='side_effect'||category==='no_response'||category==='allergy'?` (${category.replace('_',' ')})`:''}.`);
 return NextResponse.json({ok:true});
}
