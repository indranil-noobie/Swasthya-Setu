import {NextResponse} from 'next/server';
import {createClient,getAuthUser} from '@/lib/supabase/server';

const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
// Links to private files are signed for one hour, long enough to browse and preview reports without them expiring.
const LINK_SECONDS=3600;
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=await createClient();const {data:{user}}=await getAuthUser(supabase);if(!user)return fail('Sign in with an authorized doctor account.',401);
 const {data:profile,error:roleError}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();if(roleError||profile?.role!=='doctor')return fail('Only doctors can access patient records.',403);
 const {data:patient,error}=await supabase.from('patients').select('id,date_of_birth,blood_group,profile_id,profiles!patients_profile_id_fkey(full_name)').eq('id',id).maybeSingle();
 if(error)return fail('Could not load patient record.',500);if(!patient)return fail('Patient not found or has not authorized access.',404);
 const [visits,diagnoses,allergies,medications,investigations,documents]=await Promise.all([
  supabase.from('visits').select('*').eq('patient_id',id).order('occurred_at',{ascending:false}),
  supabase.from('diagnoses').select('*').eq('patient_id',id).order('diagnosed_at',{ascending:false}),
  supabase.from('allergies').select('*').eq('patient_id',id).order('created_at',{ascending:false}),
  supabase.from('medications').select('*').eq('patient_id',id).order('created_at',{ascending:false}),
  supabase.from('investigations').select('*').eq('patient_id',id).order('performed_at',{ascending:false}),
  supabase.from('medical_documents').select('id,display_name,document_date,media_type,object_path,bucket_name,source_status').eq('patient_id',id).order('document_date',{ascending:false}),
 ]);
 const queryError=[visits.error,diagnoses.error,allergies.error,medications.error,investigations.error,documents.error].find(Boolean);if(queryError)return fail('Could not retrieve the authorized patient history.',500);
 const safeDocuments=await Promise.all((documents.data??[]).map(async document=>{const {data:signed}=await supabase.storage.from(document.bucket_name).createSignedUrl(document.object_path,LINK_SECONDS);return{id:document.id,title:document.display_name,date:document.document_date,mimeType:document.media_type,sourceStatus:document.source_status,url:signed?.signedUrl??null};}));
 const {data:consents, error:consentError}=await supabase.from('consents').select('permissions').eq('patient_id',id).eq('grantee_profile_id',user.id).is('revoked_at',null).gt('expires_at',new Date().toISOString());
 if(consentError)return fail('Could not verify patient permissions.',500);
 const canWrite=(consents??[]).some(consent=>Boolean((consent.permissions as any)?.write));
 return NextResponse.json({patient:{id:patient.id,name:(patient as any).profiles?.full_name??'Authorized patient',dateOfBirth:patient.date_of_birth,bloodGroup:patient.blood_group,canWrite},visits:visits.data??[],diagnoses:diagnoses.data??[],allergies:allergies.data??[],medications:medications.data??[],investigations:investigations.data??[],documents:safeDocuments});
}
