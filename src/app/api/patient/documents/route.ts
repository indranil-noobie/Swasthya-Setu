import {remember} from '@/lib/memory';
import {NextResponse} from 'next/server';
import {createClient,getAuthUser} from '@/lib/supabase/server';

const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
const allowedTypes=new Set(['application/pdf','image/jpeg','image/png','image/webp']);
// Links to private files are signed for one hour, long enough to browse and preview reports without them expiring.
const LINK_SECONDS=3600;
export async function POST(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await getAuthUser(supabase);
 if(!user)return fail('Sign in before uploading a document.',401);
 const {data:patient,error:patientError}=await supabase.from('patients').select('id').eq('profile_id',user.id).maybeSingle();
 if(patientError||!patient)return fail('Patient profile is not available for this account.',403);
 let form:FormData;try{form=await request.formData();}catch{return fail('The upload could not be read. Choose the file again.');}
 const file=form.get('file');
 const title=String(form.get('title')??'').trim().slice(0,160);
 const date=String(form.get('date')??'');
 if(!(file instanceof File)||file.size===0)return fail('Choose a non-empty document to upload.');
 if(!allowedTypes.has(file.type))return fail('Choose a PDF, JPG, PNG, or WebP file.');
 if(file.size>10*1024*1024)return fail('The file is larger than the 10 MB upload limit.');
 if(!title||!/^\d{4}-\d{2}-\d{2}$/.test(date))return fail('Document title and date are required.');
 const safeName=file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'-').slice(-100)||'medical-record';
 const path=`${patient.id}/${crypto.randomUUID()}-${safeName}`;
 const bucket='medical-records';
 const {error:uploadError}=await supabase.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false});
 if(uploadError)return fail('Document upload failed. Check your connection and retry.',502);
 const {data:document,error:documentError}=await supabase.from('medical_documents').insert({patient_id:patient.id,uploaded_by:user.id,bucket_name:bucket,object_path:path,media_type:file.type,display_name:title,document_date:date,source_status:'patient_reported'}).select('id,display_name,document_date,media_type').single();
 if(documentError){await supabase.storage.from(bucket).remove([path]);return fail('The file uploaded but its record could not be saved. Please retry.',500);}
 await remember(user.id,`I uploaded a medical report titled ${title}${date?` dated ${date}`:''}.`);
 return NextResponse.json({document:{id:document.id,title:document.display_name,date:document.document_date,mimeType:document.media_type}},{status:201});
}

export async function GET(){
 const supabase=await createClient();
 const {data:{user}}=await getAuthUser(supabase);
 if(!user)return fail('Sign in to view documents.',401);
 const {data:patient,error:patientError}=await supabase.from('patients').select('id').eq('profile_id',user.id).maybeSingle();
 if(patientError)return fail('Could not load your patient profile.',500);
 if(!patient)return NextResponse.json({documents:[]});
 const {data,error}=await supabase.from('medical_documents').select('id,display_name,document_date,media_type,bucket_name,object_path,source_status').eq('patient_id',patient.id).order('document_date',{ascending:false});
 if(error)return fail('Could not load documents. Please retry.',500);
 const documents=await Promise.all((data??[]).map(async doc=>{
  const {data:signed,error:signedError}=await supabase.storage.from(doc.bucket_name).createSignedUrl(doc.object_path,LINK_SECONDS);
  return{id:doc.id,title:doc.display_name,date:doc.document_date,mimeType:doc.media_type,status:doc.source_status,url:signedError?null:signed?.signedUrl??null};
 }));
 return NextResponse.json({documents});
}
