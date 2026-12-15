'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {ArrowLeft,HeartPulse} from 'lucide-react';
import {Card,PrivacyNote} from '@/components/ui';
import {createClient} from '@/lib/supabase/client';

export default function Register(){
 const router=useRouter();
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [loading,setLoading]=useState(false);
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setError('');setNotice('');setLoading(true);
  const form=new FormData(event.currentTarget);
  try{
   const supabase=createClient();
   const {data,error:signUpError}=await supabase.auth.signUp({
    email:String(form.get('email')).trim(),
    password:String(form.get('password')),
    options:{data:{full_name:String(form.get('fullName')).trim()},emailRedirectTo:`${window.location.origin}/auth/login`},
   });
   if(signUpError)throw signUpError;
   if(!data.session){setNotice('Account request received. Check your email to confirm your address, then log in.');return;}
   localStorage.setItem('carebridge.role','patient');
   router.replace('/patient/dashboard');
  }catch(cause){setError(cause instanceof Error?cause.message:'Unable to create your account. Check your connection and try again.');}
  finally{setLoading(false);}
 }
 return <main className="page auth-page"><Card className="auth-card">
  <Link href="/" className="login-back" style={{marginBottom:22}}><ArrowLeft size={15}/> CareBridge home</Link>
  <div className="auth-logo"><div className="brand-icon"><HeartPulse size={18}/></div><div className="brand-name">carebridge<span>AI</span></div></div>
  <h1>Create your patient account</h1><p>Keep your health history together and decide when to share it.</p>
  <form onSubmit={submit} style={{display:'grid',gap:12}}>
   <div className="field"><label htmlFor="register-name">Full name</label><input id="register-name" name="fullName" autoComplete="name" required minLength={2} maxLength={100} placeholder="Your name"/></div>
   <div className="field"><label htmlFor="register-email">Email</label><input id="register-email" name="email" autoComplete="email" required type="email" maxLength={254} placeholder="you@example.com"/></div>
   <div className="field"><label htmlFor="register-password">Password</label><input id="register-password" name="password" autoComplete="new-password" required type="password" minLength={8} maxLength={128} placeholder="At least 8 characters"/></div>
   <label className="check-row"><input name="consent" required type="checkbox"/>I understand this account is for my own patient records.</label>
   {error&&<p className="login-error" role="alert">{error}</p>}{notice&&<p className="login-notice" role="status">{notice}</p>}
   <button className="btn btn-primary" disabled={loading} type="submit">{loading?'Creating account…':'Create patient account'}</button>
  </form>
  <div style={{marginTop:14}}><PrivacyNote>Your account is created with Supabase authentication. Patient records are only available after their database features are connected.</PrivacyNote></div>
  <p className="small muted" style={{textAlign:'center',marginTop:16}}>Already registered? <Link href="/auth/login" className="text-link">Log in</Link></p>
 </Card></main>;
}
