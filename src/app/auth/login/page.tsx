'use client';
import {useEffect, useState} from 'react';
import {AppBackground} from '@/components/app-background';
import {AuthCard} from '@/components/auth/auth-card';
import {createClient} from '@/lib/supabase/client';

export default function LoginPage() {
 const [banner, setBanner] = useState<string>();
 useEffect(() => {
  if (new URLSearchParams(window.location.search).get('setup') === 'profile') setBanner('We couldn’t find a profile for that account. Sign in again, or contact support if this keeps happening.');
 }, []);
 return <>
  <AppBackground/>
  <AuthCard
   mode="login"
   alternateHref="/auth/register"
   banner={banner}
   onSubmit={async ({email, password}) => {
    const supabase = createClient();
    const {error} = await supabase.auth.signInWithPassword({email, password});
    if (error) return 'Email or password is incorrect. Check both and try again.';
    return null;
   }}
   onSuccess={async () => {
    // Send people to the right area for their role, same rule the proxy enforces.
    const supabase = createClient();
    const {data: {user}} = await supabase.auth.getUser();
    const {data: profile} = user ? await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle() : {data: null};
    const role = profile?.role === 'doctor' ? 'doctor' : 'patient';
    localStorage.setItem('carebridge.role', role);
    const next = new URLSearchParams(window.location.search).get('next');
    const allowed = next && next.startsWith(`/${role}`) && !next.startsWith('//');
    window.location.assign(allowed ? next : `/${role}/dashboard`);
   }}
  />
 </>;
}
