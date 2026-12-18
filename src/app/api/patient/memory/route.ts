import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {patientMemory} from '@/lib/memory';

const failure=(error:string,status=400)=>NextResponse.json({error},{status});
async function userId(){
 const {data:{user}}=await (await createClient()).auth.getUser();
 return user?.id;
}

export async function GET(request:Request){
 const id=await userId();
 if(!id)return failure('Sign in to view your care memory.',401);
 const question=new URL(request.url).searchParams.get('q')?.trim().slice(0,500);
 try{
  const mem=patientMemory(id);
  if(question){
   const {answer,message,memories}=await mem.ask(question);
   return NextResponse.json({answer:answer??message,memories});
  }
  const page=await mem.memories.list({limit:30});
  return NextResponse.json({memories:page.memories});
 }catch(error){console.error('Geniffy read failed',error);return failure('Could not reach Geniffy. Please retry.',502);}
}

export async function POST(request:Request){
 const id=await userId();
 if(!id)return failure('Sign in to save to your care memory.',401);
 const body=await request.json().catch(()=>null);
 const text=typeof body?.text==='string'?body.text.trim().slice(0,2000):'';
 if(!text)return failure('Write something to save.');
 try{
  const mem=patientMemory(id);
  const source=await mem.memories.add(text);
  await mem.sources.wait(source.id,{timeoutMs:20000});
  return NextResponse.json({ok:true},{status:201});
 }catch(error){console.error('Geniffy save failed',error);return failure('Could not confirm the save. Check your list before retrying.',502);}
}

export async function PATCH(request:Request){
 const id=await userId();
 if(!id)return failure('Sign in to change your care memory.',401);
 const body=await request.json().catch(()=>null);
 const text=typeof body?.text==='string'?body.text.trim().slice(0,2000):'';
 if(!Number.isInteger(body?.id)||!text)return failure('Enter the corrected note.');
 try{await patientMemory(id).memories.correct(body.id,text);return NextResponse.json({ok:true});}
 catch(error){console.error('Geniffy correct failed',error);return failure('Could not correct this memory.',502);}
}

export async function DELETE(request:Request){
 const id=await userId();
 if(!id)return failure('Sign in to change your care memory.',401);
 const memoryId=Number(new URL(request.url).searchParams.get('id'));
 if(!Number.isInteger(memoryId)||memoryId<1)return failure('Choose a memory to remove.');
 try{await patientMemory(id).memories.delete(memoryId);return NextResponse.json({ok:true});}
 catch(error){console.error('Geniffy delete failed',error);return failure('Could not remove this memory.',502);}
}
