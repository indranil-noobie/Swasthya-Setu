'use client';

import {Suspense,useState} from 'react';
import {useRouter,useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {ArrowLeft,HeartPulse,LockKeyhole,Mail,ShieldCheck} from 'lucide-react';
import {ImageSlider} from '@/components/ui/image-slider';
import {Toast} from '@/components/ui';
import {createClient} from '@/lib/supabase/client';

const loginImages=[
 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=85',
 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=1200&q=85',
 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?auto=format&fit=crop&w=1200&q=85',
 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=1200&q=85',
];

function LoginForm(){
 const router=useRouter();
 const searchParams=useSearchParams();
 const initialRole=searchParams.get('role')==='doctor'?'doctor':'patient';
 const [role,setRole]=useState<'patient'|'doctor'>(initialRole);
 const [toast,setToast]=useState('');
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(false);
 async function enter(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  setError('');setLoading(true);
  try{
   const form=new FormData(event.currentTarget);
   const supabase=createClient();
   const {data,error:authError}=await supabase.auth.signInWithPassword({email:String(form.get('email')).trim(),password:String(form.get('password'))});
   if(authError)throw authError;
   const {data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',data.user.id).maybeSingle();
   if(profileError||!profile){await supabase.auth.signOut();throw new Error('Your account profile is not ready. Ask the project administrator to apply the latest CareBridge database migration.');}
   if(profile.role!==role){await supabase.auth.signOut();throw new Error(`This account is registered as ${profile.role}. Choose the matching workspace and try again.`);}
   localStorage.setItem('carebridge.role',role);
   setToast('Signed in. Opening your workspace…');
   const requested=searchParams.get('next');
   const safeNext=requested?.startsWith(role==='doctor'?'/doctor/':'/patient/')&&!requested.startsWith('//')?requested:null;
   router.replace(safeNext|| (role==='doctor'?'/doctor/dashboard':'/patient/dashboard'));
  }catch(cause){setError(cause instanceof Error?cause.message:'Unable to sign in. Check your connection and try again.');}
  finally{setLoading(false);}
 }
 return <main className="login-page">
  <Link href="/" className="login-back"><ArrowLeft size={16}/> Back to CareBridge</Link>
  <section className="login-panel" aria-label="Log in to CareBridge">
   <div className="login-visual"><ImageSlider images={loginImages} interval={4500}/></div>
   <div className="login-form-side">
    <div className="login-form-content">
     <Link href="/" className="login-brand"><span className="login-brand-mark"><HeartPulse size={19}/></span><span>carebridge<span>AI</span><small>CONTINUITY OF CARE</small></span></Link>
     <div className="login-heading"><p className="login-eyebrow">YOUR CARE, CONNECTED</p><h1>Welcome back</h1><p>Log in to continue to your CareBridge workspace.</p></div>
     <div className="login-role-switch" aria-label="Choose your workspace"><button type="button" onClick={()=>setRole('patient')} className={role==='patient'?'active':''} aria-pressed={role==='patient'}>Patient</button><button type="button" onClick={()=>setRole('doctor')} className={role==='doctor'?'active':''} aria-pressed={role==='doctor'}>Doctor</button></div>
     <form onSubmit={enter} className="login-form">
      <div className="login-field"><label htmlFor="login-email">Email address</label><div className="login-input-wrap"><Mail size={16}/><input id="login-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></div></div>
      <div className="login-field"><label htmlFor="login-password">Password</label><div className="login-input-wrap"><LockKeyhole size={16}/><input id="login-password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required/></div></div>
      {error&&<p className="login-error" role="alert">{error}</p>}
      <button className="login-submit" type="submit" disabled={loading}>{loading?'Signing in…':`Log in as ${role}`}<span>{loading?'…':'→'}</span></button>
     </form>
     <div className="login-privacy"><ShieldCheck size={16}/><span>Your records stay yours. Choose when to share them.</span></div>
     <p className="login-signup">New to CareBridge? <Link href="/auth/register">Create a patient account</Link></p>
    </div>
   </div>
  </section>
  {toast&&<Toast message={toast} onDone={()=>setToast('')}/>}
 </main>;
}

export default function Login(){
 return <Suspense fallback={null}><LoginForm/></Suspense>;
}
