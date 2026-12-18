import {createServerClient} from '@supabase/ssr';
import {NextResponse,type NextRequest} from 'next/server';

// The user's role is remembered in a short-lived cookie so that every page view and
// prefetch does not need its own database lookup. It is tied to the user id, expires
// after 5 minutes, and only decides which dashboard to show. Data access is still
// enforced by Supabase row-level security.
const ROLE_COOKIE='cb_role';
const ROLE_TTL_SECONDS=300;

export async function proxy(request:NextRequest){
 const pathname=request.nextUrl.pathname;
 const isProtected=pathname.startsWith('/patient')||pathname.startsWith('/doctor');
 // Demo mode: the ss_demo cookie lets the page shells open without sign-in. The pages then run on
 // built-in synthetic data in the browser. No server data is exposed, and every real API still requires a real session.
 const demo=request.cookies.get('ss_demo')?.value;
 const inDemo=demo==='patient'||demo==='doctor';
 // Public pages (home, login, register) need no session work at all.
 if(!isProtected){
  const open=NextResponse.next({request});
  // A real visit to the home or sign-in page ends the demo, so a real login never shows demo data.
  if(inDemo&&(pathname==='/'||pathname.startsWith('/auth'))&&request.headers.get('sec-fetch-dest')==='document')open.cookies.delete('ss_demo');
  return open;
 }
 if(inDemo){
  const expectedDemo=pathname.startsWith('/doctor')?'doctor':'patient';
  if(demo===expectedDemo)return NextResponse.next({request});
  return NextResponse.redirect(new URL(demo==='doctor'?'/doctor/dashboard':'/patient/dashboard',request.url));
 }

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
 const userId=claimsData?.claims?.sub as string|undefined;
 if(!userId){
  const loginUrl=new URL('/auth/login',request.url);
  loginUrl.searchParams.set('next',pathname+request.nextUrl.search);
  loginUrl.searchParams.set('role',pathname.startsWith('/doctor')?'doctor':'patient');
  const redirect=NextResponse.redirect(loginUrl);
  redirect.cookies.delete(ROLE_COOKIE);
  return redirect;
 }

 const expected=pathname.startsWith('/doctor')?'doctor':'patient';
 let role:string|undefined;
 const cached=request.cookies.get(ROLE_COOKIE)?.value;
 if(cached){const [uid,cachedRole]=cached.split(':');if(uid===userId&&cachedRole)role=cachedRole;}

 if(!role){
  const {data:profile}=await supabase.from('profiles').select('role').eq('id',userId).maybeSingle();
  if(!profile){
   await supabase.auth.signOut();
   const redirect=NextResponse.redirect(new URL('/auth/login?setup=profile',request.url));
   redirect.cookies.delete(ROLE_COOKIE);
   return redirect;
  }
  role=profile.role as string;
  response.cookies.set(ROLE_COOKIE,`${userId}:${role}`,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge:ROLE_TTL_SECONDS});
 }

 if(role!==expected)return NextResponse.redirect(new URL(role==='doctor'?'/doctor/dashboard':'/patient/dashboard',request.url));
 return response;
}

export const config={matcher:['/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)']};
