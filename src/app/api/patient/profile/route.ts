import {NextResponse} from 'next/server';
import {createClient,getAuthUser} from '@/lib/supabase/server';

const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
export async function GET(){
 const supabase=await createClient();
 const {data:{user}}=await getAuthUser(supabase);
 if(!user)return fail('Sign in to view your profile.',401);
 const [{data:profile,error:profileError},{data:patient,error:patientError}]=await Promise.all([
  supabase.from('profiles').select('full_name,role,preferences').eq('id',user.id).maybeSingle(),
  supabase.from('patients').select('id,date_of_birth,blood_group').eq('profile_id',user.id).maybeSingle(),
 ]);
 if(profileError||patientError)return fail('Could not load your profile.',500);
 if(!profile)return fail('Your account profile is not ready.',404);
 return NextResponse.json({profile:{id:user.id,name:profile.full_name,email:user.email??'',role:profile.role,preferences:profile.preferences??{},patientId:patient?.id??null,dateOfBirth:patient?.date_of_birth??null,bloodGroup:patient?.blood_group??''}});
}

export async function PATCH(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await getAuthUser(supabase);
 if(!user)return fail('Sign in before updating your profile.',401);
 let body:any;try{body=await request.json();}catch{return fail('Enter valid profile details.');}
 const name=typeof body.name==='string'?body.name.trim():'';
 const bloodGroup=typeof body.bloodGroup==='string'?body.bloodGroup.trim().toUpperCase():'';
 const dateOfBirth=typeof body.dateOfBirth==='string'&&body.dateOfBirth?body.dateOfBirth:null;
 const phone=typeof body.phone==='string'?body.phone.trim().slice(0,32):'';
 const location=typeof body.location==='string'?body.location.trim().slice(0,120):'';
 const language=body.language==='bn'?'bn':'en';
 if(name.length<2||name.length>100)return fail('Name must be between 2 and 100 characters.');
 if(bloodGroup&&!/^(A|B|AB|O)[+-]$/.test(bloodGroup))return fail('Enter a valid blood group or leave it blank.');
 if(dateOfBirth&&(!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)||dateOfBirth>new Date().toISOString().slice(0,10)))return fail('Enter a valid date of birth that is not in the future.');
 const [{error:profileError},{error:patientError}]=await Promise.all([
  supabase.from('profiles').update({full_name:name,preferences:{phone,location,language}}).eq('id',user.id),
  supabase.from('patients').update({blood_group:bloodGroup||null,date_of_birth:dateOfBirth}).eq('profile_id',user.id),
 ]);
 if(profileError||patientError)return fail('Profile changes were not saved. Please retry.',500);
 return NextResponse.json({ok:true});
}
