'use client';
import {AppBackground} from '@/components/app-background';
import {AuthCard} from '@/components/auth/auth-card';
import {createClient} from '@/lib/supabase/client';

export default function RegisterPage() {
 return <>
  <AppBackground/>
  <AuthCard
   mode="register"
   alternateHref="/auth/login"
   onSubmit={async ({name, email, password}) => {
    const {data, error} = await createClient().auth.signUp({
     email,
     password,
     options: {data: {full_name: name}, emailRedirectTo: `${window.location.origin}/auth/login`},
    });
    if (error) return error.message;
    if (!data.session) return {notice: `We sent a confirmation link to ${email}. Open it, then sign in.`};
    localStorage.setItem('carebridge.role', 'patient');
    return null;
   }}
   onSuccess={() => window.location.assign('/patient/dashboard')}
  />
 </>;
}
