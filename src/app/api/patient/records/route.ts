import {NextResponse} from 'next/server';
import {remember} from '@/lib/memory';
import {resolveIngredients} from '@/lib/drugs';
import {createClient,getAuthUser} from '@/lib/supabase/server';

type RecordRow={id:string;kind:string;title:string;hospital:string;date:string;diagnosis:string;details:string;status:'confirmed'|'reported'|'extracted';};
const failure=(message:string,status=400)=>NextResponse.json({error:message},{status});
function mapRecord(kind:string,row:any):RecordRow{
 const date=String(row.occurred_at??row.performed_at??row.diagnosed_at??row.created_at??'').slice(0,10);
 if(kind==='Visit')return{id:row.id,kind,title:row.reason||'Care visit',hospital:row.institution,date,diagnosis:row.reason||'Visit',details:row.follow_up?`Follow-up: ${row.follow_up}`:'',status:row.source_status==='clinician_confirmed'?'confirmed':'reported'};
 if(kind==='Diagnosis')return{id:row.id,kind,title:row.name,hospital:'Clinical record',date,diagnosis:row.name,details:'Diagnosis',status:row.source_status==='clinician_confirmed'?'confirmed':'reported'};
 if(kind==='Allergy')return{id:row.id,kind,title:`${row.substance} allergy`,hospital:row.source_document_id?'Medical record':'Patient record',date,diagnosis:row.substance,details:row.reaction||'',status:row.source_status==='clinician_confirmed'?'confirmed':'reported'};
 if(kind==='Investigation')return{id:row.id,kind,title:row.test_name,hospital:'Medical record',date,diagnosis:'Investigation',details:JSON.stringify(row.result??{}),status:row.source_status==='clinician_confirmed'?'confirmed':'reported'};
 return{id:row.id,kind,title:row.name,hospital:'Medication record',date,diagnosis:row.name,details:[row.dosage,row.frequency,row.duration].filter(Boolean).join(' · '),status:row.source_status==='clinician_confirmed'?'confirmed':'reported'};
}

export async function GET(){
 const supabase=await createClient();
 const {data:{user},error:authError}=await getAuthUser(supabase);
 if(authError||!user)return failure('Sign in to view medical records.',401);
 const {data:patient,error:patientError}=await supabase.from('patients').select('id').eq('profile_id',user.id).maybeSingle();
 if(patientError)return failure('Could not load your patient profile.',500);
 if(!patient)return NextResponse.json({records:[]});
 const [visits,diagnoses,allergies,investigations,medications,documents]=await Promise.all([
  supabase.from('visits').select('*').eq('patient_id',patient.id).order('occurred_at',{ascending:false}),
  supabase.from('diagnoses').select('*').eq('patient_id',patient.id).order('diagnosed_at',{ascending:false}),
  supabase.from('allergies').select('*').eq('patient_id',patient.id).order('created_at',{ascending:false}),
  supabase.from('investigations').select('*').eq('patient_id',patient.id).order('performed_at',{ascending:false}),
  supabase.from('medications').select('*').eq('patient_id',patient.id).order('created_at',{ascending:false}),
  supabase.from('medical_documents').select('*').eq('patient_id',patient.id).order('created_at',{ascending:false}),
 ]);
 const queryError=[visits.error,diagnoses.error,allergies.error,investigations.error,medications.error,documents.error].find(Boolean);
 if(queryError)return failure('Could not load records. Please retry.',500);
 const records=[...(visits.data??[]).map(r=>mapRecord('Visit',r)),...(diagnoses.data??[]).map(r=>mapRecord('Diagnosis',r)),...(allergies.data??[]).map(r=>mapRecord('Allergy',r)),...(investigations.data??[]).map(r=>mapRecord('Investigation',r)),...(medications.data??[]).map(r=>mapRecord('Prescription',r)),...(documents.data??[]).map(r=>({id:r.id,kind:'Report',title:r.display_name,hospital:'Uploaded document',date:r.document_date??r.created_at.slice(0,10),diagnosis:'Medical document',details:r.media_type,status:r.source_status==='clinician_confirmed'?'confirmed' as const:'reported' as const}))].sort((a,b)=>b.date.localeCompare(a.date));
 return NextResponse.json({records});
}

export async function POST(request:Request){
 const supabase=await createClient();
 const {data:{user},error:authError}=await getAuthUser(supabase);
 if(authError||!user)return failure('Sign in before adding a medical record.',401);
 const {data:patient,error:patientError}=await supabase.from('patients').select('id').eq('profile_id',user.id).maybeSingle();
 if(patientError||!patient)return failure('Patient profile is not available for this account.',403);
 let body:any;
 try{body=await request.json();}catch{return failure('Enter valid record details.');}
 const kind=typeof body.kind==='string'?body.kind:'';
 const title=typeof body.title==='string'?body.title.trim().slice(0,160):'';
 const hospital=typeof body.hospital==='string'?body.hospital.trim().slice(0,200):'';
 const date=typeof body.date==='string'?body.date:'';
 const details=typeof body.details==='string'?body.details.trim().slice(0,5000):'';
 if(!['Visit','Prescription','Investigation','Allergy'].includes(kind)||!title||!/^\d{4}-\d{2}-\d{2}$/.test(date))return failure('Choose a record type, enter a title, and provide a valid date.');
 const source_status='patient_reported';
 let result:any;
 if(kind==='Visit')result=await supabase.from('visits').insert({patient_id:patient.id,institution:hospital||'Patient reported',reason:title,occurred_at:`${date}T12:00:00.000Z`,source_status}).select('*').single();
 else if(kind==='Allergy')result=await supabase.from('allergies').insert({patient_id:patient.id,substance:title,ingredients:await resolveIngredients(supabase,title),reaction:details||null,source_status}).select('*').single();
 else if(kind==='Investigation')result=await supabase.from('investigations').insert({patient_id:patient.id,test_name:title,result:{notes:details},performed_at:`${date}T12:00:00.000Z`,source_status}).select('*').single();
 else result=await supabase.from('medications').insert({patient_id:patient.id,name:title,ingredients:await resolveIngredients(supabase,title),dosage:details||null,status:'active',source_status,started_at:date}).select('*').single();
 if(result.error)return failure('The record was not saved. Check your connection and try again.',500);
 await remember(user.id,`${kind} recorded on ${date}: ${title}.${hospital?` Hospital: ${hospital}.`:''}${details?` Notes: ${details}`:''}`);
 return NextResponse.json({record:mapRecord(kind,result.data)}, {status:201});
}
