import {NextResponse} from 'next/server';
import {createClient,getAuthUser} from '@/lib/supabase/server';

const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
export async function GET(){
 const supabase=await createClient();const {data:{user}}=await getAuthUser(supabase);if(!user)return fail('Sign in to manage sharing passes.',401);
 const {data:patient,error:patientError}=await supabase.from('patients').select('id').eq('profile_id',user.id).maybeSingle();if(patientError)return fail('Could not load your patient profile.',500);if(!patient)return NextResponse.json({passes:[]});
 const {data,error}=await supabase.from('temporary_share_tokens').select('id,consent_id,expires_at,created_at').eq('patient_id',patient.id).is('revoked_at',null).gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false});
 if(error)return fail('Could not load sharing passes.',500);
 const consentIds=(data??[]).map(pass=>pass.consent_id);
 const {data:consents,error:consentError}=consentIds.length?await supabase.from('consents').select('id,permissions').in('id',consentIds):{data:[],error:null};
 if(consentError)return fail('Could not load sharing permissions.',500);
 const permissionMap=new Map((consents??[]).map(consent=>[consent.id,consent.permissions]));
 return NextResponse.json({passes:(data??[]).map(pass=>({id:pass.id,expires_at:pass.expires_at,allow_write:Boolean((permissionMap.get(pass.consent_id) as any)?.write)}))});
}

export async function DELETE(request:Request){
 const supabase=await createClient();const {data:{user}}=await getAuthUser(supabase);if(!user)return fail('Sign in to revoke sharing access.',401);
 let body:any;try{body=await request.json();}catch{return fail('Invalid sharing pass.');}
 if(typeof body.id!=='string')return fail('Select an active sharing pass.');
 const {data,error}=await supabase.rpc('revoke_patient_share_token',{token_identifier:body.id});
 if(error)return fail('Sharing access could not be revoked. Please retry.',500);
 if(data!==true)return fail('This pass is no longer active.',404);
 return NextResponse.json({ok:true});
}
