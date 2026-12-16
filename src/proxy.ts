import {createServerClient} from '@supabase/ssr';
import {NextResponse,type NextRequest} from 'next/server';

export async function proxy(request:NextRequest){
 let response=NextResponse.next({request});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)return response;

 const supabase=createServerClient(url,key,{
  cookies:{
   getAll(){return request.cookies.getAll();},
   setAll(cookiesToSet){
    cookiesToSet.forEach(({name,value})=>request.cookies.set(name,value));
    response=NextResponse.next({request});
    cookiesToSet.forEach(({name,value,options})=>response.cookies.set(name,value,options));
   },
  },
 });
 // getClaims checks the token locally when the project uses asymmetric signing keys.
 const {data:claimsData}=await supabase.auth.getClaims();
 const user=claimsData?.claims?{id:claimsData.claims.sub}:null;
 const pathname=request.nextUrl.pathname;
 const isProtected=pathname.startsWith('/patient')||pathname.startsWith('/doctor');
 if(isProtected&&!user){
  const loginUrl=new URL('/auth/login',request.url);
  loginUrl.searchParams.set('next',pathname+request.nextUrl.search);
  loginUrl.searchParams.set('role',pathname.startsWith('/doctor')?'doctor':'patient');
  return NextResponse.redirect(loginUrl);
 }
 if(isProtected&&user){
  const {data:profile}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();
  const expected=pathname.startsWith('/doctor')?'doctor':'patient';
  if(!profile){await supabase.auth.signOut();return NextResponse.redirect(new URL('/auth/login?setup=profile',request.url));}
  if(profile.role!==expected)return NextResponse.redirect(new URL(profile.role==='doctor'?'/doctor/dashboard':'/patient/dashboard',request.url));
 }
 return response;
}

export const config={matcher:['/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)']};
