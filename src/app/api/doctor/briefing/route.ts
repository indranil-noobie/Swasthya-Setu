import {NextResponse} from 'next/server';
import {createClient,getAuthUser} from '@/lib/supabase/server';

const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
export async function POST(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await getAuthUser(supabase);
 if(!user)return fail('Sign in with an authorized doctor account.',401);
 const {data:profile,error:roleError}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();
 if(roleError||profile?.role!=='doctor')return fail('Only an authorized doctor can prepare a clinical briefing.',403);
 let body:any;try{body=await request.json();}catch{return fail('Enter a consultation reason.');}
 const reason=typeof body.reason==='string'?body.reason.trim().slice(0,1000):'';
 if(reason.length<3)return fail('Enter a consultation reason (at least 3 characters).');
 const patientId=typeof body.patientId==='string'?body.patientId:'';
 if(!patientId)return fail('Choose a patient who has authorized access.');
 const patientQuery=supabase.from('patients').select('id,profile_id');
 const {data:patient,error:patientError}=await patientQuery.eq('id',patientId).maybeSingle();
 if(patientError)return fail('Could not load authorized patient records.',500);
 if(!patient)return fail('No patient has authorized this doctor account.',403);
 const [person,allergies,medicines,investigations,diagnoses,visits]=await Promise.all([
  supabase.from('profiles').select('full_name').eq('id',patient.profile_id).maybeSingle(),
  supabase.from('allergies').select('substance,reaction,ingredients,source_status,created_at').eq('patient_id',patient.id).order('created_at',{ascending:false}),
  supabase.from('medications').select('name,strength,dosage,frequency,status,ingredients,source_status,started_at,created_at').eq('patient_id',patient.id).order('created_at',{ascending:false}),
  supabase.from('investigations').select('test_name,result,performed_at,source_status').eq('patient_id',patient.id).order('performed_at',{ascending:false}).limit(5),
  supabase.from('diagnoses').select('name,source_status,diagnosed_at').eq('patient_id',patient.id).order('diagnosed_at',{ascending:false}).limit(8),
  supabase.from('visits').select('institution,reason,occurred_at,source_status').eq('patient_id',patient.id).order('occurred_at',{ascending:false}).limit(5),
 ]);
 const queryError=[person.error,allergies.error,medicines.error,investigations.error,diagnoses.error,visits.error].find(Boolean);
 if(queryError)return fail('Could not retrieve source records. Please retry.',500);
 const lines=[`Consultation reason: ${reason}`,`Patient: ${person.data?.full_name??'Authorized patient'}`,''];
 const verifiedAllergies=(allergies.data??[]).filter(a=>a.source_status==='clinician_confirmed');
 lines.push('VERIFIED ALLERGIES');
 lines.push(...(verifiedAllergies.length?verifiedAllergies.map(a=>`• ${a.substance}${a.reaction?` — reaction: ${a.reaction}`:''} (source date ${a.created_at.slice(0,10)})`):['• No clinician-confirmed allergies found in accessible records.']));
 lines.push('','CURRENT MEDICINES');
 const activeMedicines=(medicines.data??[]).filter(m=>m.status==='active');
 lines.push(...(activeMedicines.length?activeMedicines.map(m=>`• ${m.name} ${m.strength??m.dosage??''}${m.frequency?`, ${m.frequency}`:''} (source ${m.source_status}, ${m.started_at??m.created_at.slice(0,10)})`):['• No active medicines recorded.']));
 lines.push('','RECENT INVESTIGATIONS');
 lines.push(...((investigations.data??[]).length?(investigations.data??[]).map(i=>`• ${i.test_name} — ${JSON.stringify(i.result)} (${i.performed_at.slice(0,10)}, ${i.source_status})`):['• No investigations recorded.']));
 lines.push('','PREVIOUS DIAGNOSES');
 lines.push(...((diagnoses.data??[]).length?(diagnoses.data??[]).map(d=>`• ${d.name} (${d.source_status}, ${d.diagnosed_at?.slice(0,10)??'date not recorded'})`):['• No diagnoses recorded.']));
 lines.push('','This is a source-linked record summary, not an AI-generated recommendation. Verify the original records and review clinical decisions independently.');
 const candidateIngredients=Array.isArray(body.candidateIngredients)?body.candidateIngredients.filter((value:any)=>typeof value==='string').map((value:string)=>value.trim().toLowerCase()):[];
 const knownAllergyIngredients=verifiedAllergies.flatMap(a=>a.ingredients??[]).map(value=>value.trim().toLowerCase());
 const allergyConflict=candidateIngredients.some((ingredient:string)=>knownAllergyIngredients.includes(ingredient));
 return NextResponse.json({briefing:lines.join('\n'),allergyConflict,patientId:patient.id,patientName:person.data?.full_name??null});
}
