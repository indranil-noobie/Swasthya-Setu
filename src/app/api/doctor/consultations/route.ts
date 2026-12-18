import {NextResponse} from 'next/server';
import {createClient,getAuthUser} from '@/lib/supabase/server';
import {remember} from '@/memory';

const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await getAuthUser(supabase);if(!user)return fail('Sign in with an authorized doctor account.',401);
 const {data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();if(profileError||profile?.role!=='doctor')return fail('Only doctors can create visit records.',403);
 let body:any;try{body=await request.json();}catch{return fail('Enter valid visit details.');}
 const patientId=typeof body.patientId==='string'?body.patientId:'';
 const reason=typeof body.reason==='string'?body.reason.trim().slice(0,1000):'';
 const diagnosis=typeof body.diagnosis==='string'?body.diagnosis.trim().slice(0,300):null;
 const medicine=typeof body.medicine==='string'?body.medicine.trim().slice(0,160):null;
 const dosage=typeof body.dosage==='string'?body.dosage.trim().slice(0,120):null;
 const frequency=typeof body.frequency==='string'?body.frequency.trim().slice(0,120):null;
 const duration=typeof body.duration==='string'?body.duration.trim().slice(0,80):null;
 const investigation=typeof body.investigation==='string'?body.investigation.trim().slice(0,200):null;
 const followUp=typeof body.followUp==='string'?body.followUp.trim().slice(0,1000):null;
 const ingredients=Array.isArray(body.ingredients)?body.ingredients.filter((item:any)=>typeof item==='string').map((item:string)=>item.trim().slice(0,120)).filter(Boolean).slice(0,30):[];
 if(!patientId||reason.length<3)return fail('Choose an authorized patient and enter the consultation reason.');
 if(medicine&&(!dosage||!frequency))return fail('Enter the dose and frequency for the medicine.');
 const {data,error}=await supabase.rpc('create_doctor_consultation',{target_patient:patientId,visit_reason:reason,diagnosis_name:diagnosis,medicine_name:medicine,medicine_dosage:dosage,medicine_frequency:frequency,medicine_duration:duration,medicine_ingredients:ingredients,investigation_name:investigation,follow_up_instructions:followUp,allergy_reviewed:body.allergyReviewed===true});
 if(error){
  const message=error.message.includes('authorized')?'Patient has not authorized adding clinical records.':error.message.includes('allergy conflict')?'Potential allergy conflict. Verify ingredients and confirm review before saving.':error.message;
  return fail(message,error.message.includes('authorized')||error.message.includes('allergy conflict')?403:400);
 }
 const saved=Array.isArray(data)?data[0]:data;
 if(!saved?.visit_id)return fail('Visit was not saved. Please retry.',500);

 // Remember the visit in the patient's own Geniffy space, so the next doctor's briefing includes it. Best effort: the visit is already saved.
 try{
  const {data:patient}=await supabase.from('patients').select('profile_id').eq('id',patientId).maybeSingle();
  if(patient?.profile_id){
   const parts=[`A doctor saw me on ${new Date().toISOString().slice(0,10)} for: ${reason}.`];
   if(diagnosis)parts.push(`Diagnosis: ${diagnosis}.`);
   if(medicine)parts.push(`Prescribed ${medicine}${dosage?` ${dosage}`:''}${frequency?`, ${frequency}`:''}${duration?`, for ${duration}`:''}.`);
   if(investigation)parts.push(`Test advised: ${investigation}.`);
   if(followUp)parts.push(`Follow-up: ${followUp}`);
   await remember(patient.profile_id,parts.join(' '));
  }
 }catch(cause){console.error('Geniffy save after consultation failed',cause);}

 return NextResponse.json({visitId:saved.visit_id,allergyConflict:Boolean(saved.allergy_conflict)},{status:201});
}
