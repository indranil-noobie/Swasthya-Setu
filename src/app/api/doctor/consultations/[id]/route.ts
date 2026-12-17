import {NextResponse} from 'next/server';
import {createClient,getAuthUser} from '@/lib/supabase/server';

const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=await createClient();const {data:{user}}=await getAuthUser(supabase);if(!user)return fail('Sign in with a doctor account.',401);
 const {data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();if(profileError||profile?.role!=='doctor')return fail('Only doctors can view consultation records.',403);
 const {data:visit,error}=await supabase.from('visits').select('id,patient_id,institution,reason,occurred_at,source_status,follow_up').eq('id',id).maybeSingle();
 if(error)return fail('Could not load this visit.',500);if(!visit)return fail('Visit not found or not authorized.',404);
 const [patient,diagnoses,medicines,investigations]=await Promise.all([
  supabase.from('patients').select('id,profile_id,profiles!patients_profile_id_fkey(full_name)').eq('id',visit.patient_id).maybeSingle(),
  supabase.from('diagnoses').select('*').eq('visit_id',id),
  supabase.from('medications').select('*').eq('visit_id',id),
  supabase.from('investigations').select('*').eq('visit_id',id),
 ]);
 const queryError=[patient.error,diagnoses.error,medicines.error,investigations.error].find(Boolean);if(queryError)return fail('Could not load visit details.',500);
 const {data:doctor}=await supabase.from('doctors').select('profile_id').eq('profile_id',user.id).maybeSingle();
 const canEdit=Boolean(doctor&&visit.source_status==='clinician_confirmed'&&((await supabase.from('consents').select('id').eq('patient_id',visit.patient_id).eq('grantee_profile_id',user.id).is('revoked_at',null).gt('expires_at',new Date().toISOString()).contains('permissions',{write:true})).data?.length));
 return NextResponse.json({visit,patient:patient.data,diagnoses:diagnoses.data??[],medicines:medicines.data??[],investigations:investigations.data??[],canEdit});
}
