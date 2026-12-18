import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {recallBriefing} from '@/memory';

const failure=(error:string,status=400)=>NextResponse.json({error},{status});
const defaultCue='Prepare for this patient visit: symptoms, medicines, recent changes, allergies and open follow-ups.';

export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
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
 const requestedCue=new URL(request.url).searchParams.get('cue')?.trim().slice(0,500);
 try{
  const summary=await recallBriefing(patient.profile_id,requestedCue||defaultCue);
  return NextResponse.json({summary:summary.trim()||'Nothing has been saved to this patient\u2019s memory yet.'});
 }catch(cause){console.error('Geniffy read failed',cause);return failure('Could not reach Geniffy. Please retry.',502);}
}
