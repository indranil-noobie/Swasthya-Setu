import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';

const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
const clean=(value:any,max:number)=>Array.isArray(value)?value.filter((v:any)=>typeof v==='string').map((v:string)=>v.trim().slice(0,120)).filter((v:string)=>v.length>0).slice(0,max):[];

// Doctor-only safety checks before prescribing or ordering tests.
// Body: {patientId, drugs?: string[] (brands or ingredients), tests?: string[]}
// Returns: {alerts: [...], repeats: [...]}
export async function POST(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return fail('Sign in with an authorized doctor account.',401);
 const {data:profile,error:roleError}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();
 if(roleError||profile?.role!=='doctor')return fail('Only an authorized doctor can run these checks.',403);
 let body:any;try{body=await request.json();}catch{return fail('Send the patient and the medicines or tests to check.');}
 const patientId=typeof body.patientId==='string'?body.patientId:'';
 if(!patientId)return fail('Choose a patient who has authorized access.');
 const drugs=clean(body.drugs,20);
 const tests=clean(body.tests,20);
 if(!drugs.length&&!tests.length)return fail('Enter at least one medicine or test to check.');
 const {data:patient,error:patientError}=await supabase.from('patients').select('id').eq('id',patientId).maybeSingle();
 if(patientError)return fail('Could not load authorized patient records.',500);
 if(!patient)return fail('No patient has authorized this doctor account.',403);

 let alerts:any[]=[];
 let checksAvailable=true;
 if(drugs.length){
  const r=await supabase.rpc('check_prescription',{target_patient:patient.id,drug_names:drugs});
  if(r.error)checksAvailable=false;else if(Array.isArray(r.data))alerts=r.data;
 }
 const repeats:any[]=[];
 await Promise.all(tests.map(async(test)=>{
  const r=await supabase.rpc('check_repeat_test',{target_patient:patient.id,test});
  if(r.error){checksAvailable=false;return;}
  const row:any=Array.isArray(r.data)?r.data[0]:null;
  if(row&&row.is_recent)repeats.push({test,lastPerformed:row.last_performed,daysSince:row.days_since,windowDays:row.window_days,hospital:row.hospital??null});
 }));
 return NextResponse.json({alerts,repeats,checksAvailable,disclaimer:'Rule-based checks on recorded data. A clinician must review every alert.'});
}
