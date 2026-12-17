import {NextResponse} from 'next/server';
import {createClient,getAuthUser} from '@/lib/supabase/server';

const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
export async function GET(){
 const supabase=await createClient();const {data:{user}}=await getAuthUser(supabase);if(!user)return fail('Sign in with a doctor account.',401);
 const {data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();if(profileError||profile?.role!=='doctor')return fail('Only doctors can search authorized patients.',403);
 const {data,error}=await supabase.from('patients').select('id,date_of_birth,blood_group,profile_id,profiles!patients_profile_id_fkey(full_name)').order('created_at',{ascending:false});
 if(error)return fail('Could not load authorized patients.',500);
 const patients=data??[];
 const ids=patients.map(patient=>patient.id);
 const {data:consents,error:consentError}=await supabase.from('consents').select('patient_id,permissions').eq('grantee_profile_id',user.id).is('revoked_at',null).gt('expires_at',new Date().toISOString());
 if(consentError)return fail('Could not verify patient permissions.',500);
 const permissionByPatient=new Map((consents??[]).map(consent=>[consent.patient_id,consent.permissions]));
 const {data:visits, error:visitError}=ids.length?await supabase.from('visits').select('patient_id,institution,occurred_at,reason').in('patient_id',ids).order('occurred_at',{ascending:false}):{data:[],error:null};
 if(visitError)return fail('Could not load patient visit dates.',500);
 const latestByPatient=new Map<string,any>();for(const visit of visits??[])if(!latestByPatient.has(visit.patient_id))latestByPatient.set(visit.patient_id,visit);
 return NextResponse.json({patients:patients.map((patient:any)=>({id:patient.id,name:patient.profiles?.full_name??'Authorized patient',dateOfBirth:patient.date_of_birth,bloodGroup:patient.blood_group,canWrite:Boolean((permissionByPatient.get(patient.id) as any)?.write),latestVisit:latestByPatient.get(patient.id)??null}))});
}
