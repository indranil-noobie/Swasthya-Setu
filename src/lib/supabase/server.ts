import {createServerClient} from '@supabase/ssr';
import {cookies} from 'next/headers';
import type {SupabaseClient} from '@supabase/supabase-js';

export async function createClient(){
 const cookieStore=await cookies();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)throw new Error('Supabase server environment is not configured.');
 return createServerClient(url,key,{
  cookies:{
   getAll(){return cookieStore.getAll();},
   setAll(cookiesToSet){
    try{cookiesToSet.forEach(({name,value,options})=>cookieStore.set(name,value,options));}catch{}
   },
  },
 });
}

/**
 * Drop-in replacement for `supabase.auth.getUser()` in API routes.
 * getUser() makes a network round trip to Supabase Auth on every call; getClaims()
 * verifies the signed session token locally (the database still re-checks the token
 * on every query, so row-level security is unchanged).
 */
export async function getAuthUser(supabase:SupabaseClient){
 const {data,error}=await supabase.auth.getClaims();
 const claims=data?.claims;
 if(error||!claims?.sub)return {data:{user:null as null|{id:string;email?:string}},error:error??null};
 return {data:{user:{id:claims.sub as string,email:claims.email as string|undefined}},error:null};
}
