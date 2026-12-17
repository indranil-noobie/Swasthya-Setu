import {NextResponse} from 'next/server';
import {Geniffy} from 'geniffy';
import {createClient} from '@/lib/supabase/server';

// Patient-initiated deletion of their whole history.
// Body: {"confirm": true}. Removes database records, stored files and the Geniffy memory space.
export async function DELETE(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Sign in to delete your history.'},{status:401});
 let body:any=null;try{body=await request.json();}catch{}
 if(body?.confirm!==true)return NextResponse.json({error:'Confirm that you want to permanently delete your history.'},{status:400});

 const {data,error}=await supabase.rpc('delete_my_history');
 if(error)return NextResponse.json({error:'Your history could not be deleted. Please retry.'},{status:500});
 const paths:string[]=Array.isArray(data)?data.filter((p:any)=>typeof p==='string'&&p.length>0):[];

 let filesRemoved=true;
 if(paths.length){
  try{
   const removed=await supabase.storage.from('medical-records').remove(paths);
   if(removed.error)filesRemoved=false;
  }catch{filesRemoved=false;}
 }

 let memoryRemoved=true;
 try{await new Geniffy().forgetSpace(`patient_${user.id}`);}
 catch(cause){memoryRemoved=false;console.error('Geniffy forget failed',cause);}

 return NextResponse.json({ok:true,databaseRemoved:true,filesRemoved,memoryRemoved});
}
