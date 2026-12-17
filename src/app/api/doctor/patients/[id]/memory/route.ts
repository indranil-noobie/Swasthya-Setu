import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {patientMemory} from '@/lib/memory';

const failure=(error:string,status=400)=>NextResponse.json({error},{status});

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return failure('Sign in with a doctor account.',401);
 const {data:profile}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();
 if(profile?.role!=='doctor')return failure('Only doctors can view this.',403);
 // The patient must have an active, unrevoked share with this doctor.
 const {data:consents,error}=await supabase.from('consents').select('patient_id').eq('patient_id',id).eq('grantee_profile_id',user.id).is('revoked_at',null).gt('expires_at',new Date().toISOString()).limit(1);
 if(error||!consents?.length)return failure('The patient has not shared access.',403);
 const {data:patient}=await supabase.from('patients').select('profile_id').eq('id',id).maybeSingle();
 if(!patient?.profile_id)return failure('Patient not found.',404);
 try{
  const {answer,message}=await patientMemory(patient.profile_id).ask('Summarise what a doctor should know before this visit: symptoms, medicines, changes and open follow-ups.');
  return NextResponse.json({summary:answer??message});
 }catch(cause){console.error('Geniffy read failed',cause);return failure('Could not reach Geniffy. Please retry.',502);}
}
