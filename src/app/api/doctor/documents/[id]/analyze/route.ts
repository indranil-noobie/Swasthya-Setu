import {NextResponse} from 'next/server';
import {createClient,getAuthUser} from '@/lib/supabase/server';
import {AiError,analyzeReport} from '@/lib/report-ai';

export const maxDuration=60;
const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});

export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const supabase=await createClient();
 const {data:{user}}=await getAuthUser(supabase);
 if(!user)return fail('Sign in with an authorized doctor account.',401);
 const {data:profile,error:roleError}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();
 if(roleError||profile?.role!=='doctor')return fail('Only doctors can analyse patient reports.',403);
 let body:any={};try{body=await request.json();}catch{}
 if(body.confirm!==true)return fail('Please confirm that this report may be sent to the AI service.');
 const language=body.language==='bn'?'bn':'en';
 // Row-level security only returns documents this doctor is currently allowed to read.
 const {data:doc,error:docError}=await supabase.from('medical_documents').select('id,patient_id,display_name,media_type,bucket_name,object_path').eq('id',id).maybeSingle();
 if(docError)return fail('Could not load this report.',500);
 if(!doc)return fail('Report not found or the patient has not authorized access.',404);
 const {data:blob,error:downloadError}=await supabase.storage.from(doc.bucket_name).download(doc.object_path);
 if(downloadError||!blob)return fail('The report file could not be opened. Please retry.',502);
 try{
  const analysis=await analyzeReport({bytes:Buffer.from(await blob.arrayBuffer()),mimeType:doc.media_type,title:doc.display_name,audience:'doctor',language});
  // Best effort access log so the patient can see that an AI summary was requested.
  try{await supabase.from('audit_logs').insert({actor_profile_id:user.id,patient_id:doc.patient_id,action:'ai_report_analysis',resource_type:'medical_document',details:{document_id:doc.id}});}catch{}
  return NextResponse.json({analysis,disclaimer:'AI-generated summary of an unverified, patient-uploaded document. It can contain mistakes. Check the original report before any clinical decision.'});
 }catch(cause){
  if(cause instanceof AiError)return fail(cause.message,cause.status);
  return fail('The report could not be analysed. Please retry.',500);
 }
}
