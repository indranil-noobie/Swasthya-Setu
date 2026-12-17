'use client';
import './auth-card.css';
import Link from 'next/link';
import {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {ArrowLeft, ArrowRight, Check, CircleAlert, Eye, EyeOff, Lock, Mail, UserRound} from 'lucide-react';

export type AuthValues = {name: string; email: string; password: string};
type Props = {
 mode: 'login' | 'register';
 /** Return an error message, null when it worked, or {notice} to show a message instead of continuing (e.g. confirm your email). */
 onSubmit: (values: AuthValues) => Promise<string | null | {notice: string}>;
 /** Optional info message shown under the heading. */
 banner?: string;
 /** Called shortly after the success animation. */
 onSuccess: () => void;
 alternateHref: string;
};

type Step = 'details' | 'password' | 'confirm';
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export function AuthCard({mode, onSubmit, onSuccess, alternateHref, banner}: Props) {
 const register = mode === 'register';
 const steps: Step[] = register ? ['details', 'password', 'confirm'] : ['details', 'password'];
 const reduce = useReducedMotion();
 const [index, setIndex] = useState(0);
 const [name, setName] = useState('');
 const [email, setEmail] = useState('');
 const [password, setPassword] = useState('');
 const [confirm, setConfirm] = useState('');
 const [show, setShow] = useState(false);
 const [error, setError] = useState('');
 const [loading, setLoading] = useState(false);
 const [done, setDone] = useState(false);
 const [notice, setNotice] = useState('');
 const firstField = useRef<HTMLInputElement>(null);
 const step = steps[index];
 const last = index === steps.length - 1;

 useEffect(() => { firstField.current?.focus(); }, [index]);
 useEffect(() => {
  if (!done) return;
  const t = setTimeout(onSuccess, 1500);
  return () => clearTimeout(t);
 }, [done, onSuccess]);

 function check(): string {
  if (step === 'details') {
   if (register && name.trim().length < 2) return 'Enter your full name.';
   if (!emailOk(email)) return 'Enter a valid email address, like name@example.com.';
  }
  if (step === 'password') {
   if (!password) return 'Enter your password.';
   if (register && password.length < 8) return 'Use at least 8 characters for your password.';
  }
  if (step === 'confirm' && confirm !== password) return 'The two passwords don’t match.';
  return '';
 }

 async function next(event: React.FormEvent) {
  event.preventDefault();
  if (loading) return;
  const problem = check();
  setError(problem);
  if (problem) return;
  if (!last) { setIndex(index + 1); return; }
  setLoading(true);
  const result = await onSubmit({name: name.trim(), email: email.trim(), password});
  setLoading(false);
  if (typeof result === 'string') setError(result);
  else if (result) setNotice(result.notice);
  else setDone(true);
 }

 const slide = reduce ? {} : {initial: {opacity: 0, x: 24}, animate: {opacity: 1, x: 0}, exit: {opacity: 0, x: -24}};
 const title = notice ? 'Check your email' : done ? (register ? 'Your account is ready' : 'Welcome back')
  : step === 'details' ? (register ? 'Create your account' : 'Sign in to Swasthya Setu')
  : step === 'password' ? (register ? 'Choose a password' : 'Enter your password')
  : 'Confirm your password';
 const hint = notice ? notice : done ? 'Taking you to your records…'
  : step === 'details' ? (register ? 'Keep your health history, medicines and reports in one place.' : 'Pick up your health records where you left off.')
  : step === 'password' ? (register ? 'At least 8 characters.' : email)
  : 'Type it once more so we know it’s right.';

 return (
  <div className="cb-auth-stage">
   <motion.div className="cb-auth" initial={reduce ? false : {opacity: 0, y: 16, scale: .98}} animate={{opacity: 1, y: 0, scale: 1}} transition={{duration: .5, ease: [.22, 1, .36, 1]}}>
    <div className="cb-auth-brand"><span className="cb-auth-logo" style={{background: 'transparent', padding: 0, boxShadow: 'none', overflow: 'hidden', borderRadius: '50%'}}><img src="/icon.svg" alt="Swasthya Setu logo" width={34} height={34} style={{display: 'block', width: '100%', height: '100%'}}/></span>Swasthya Setu</div>

    {!done && !notice && <div className="cb-auth-progress" role="img" aria-label={`Step ${index + 1} of ${steps.length}`}>
     {steps.map((s, i) => <span key={s} data-state={i < index ? 'done' : i === index ? 'current' : 'todo'}/>)}
    </div>}

    <h1 className="cb-auth-title">{title}</h1>
    <p className="cb-auth-hint">{hint}</p>

    {banner && !done && !notice && <p className="cb-auth-banner" role="status">{banner}</p>}

    {notice ? (
     <div className="cb-auth-success"><span className="cb-auth-check cb-auth-mail"><Mail size={28}/></span></div>
    ) : done ? (
     <motion.div className="cb-auth-success" initial={reduce ? false : {scale: .6, opacity: 0}} animate={{scale: 1, opacity: 1}} transition={{type: 'spring', stiffness: 260, damping: 18}}>
      <span className="cb-auth-ring"/><span className="cb-auth-check"><Check size={30} strokeWidth={2.5}/></span>
     </motion.div>
    ) : (
     <form onSubmit={next} noValidate>
      <AnimatePresence mode="wait" initial={false}>
       <motion.div key={step} {...slide} transition={{duration: .22}} className="cb-auth-fields">
        {step === 'details' && <>
         {register && <label className="cb-field"><span>Full name</span>
          <div><UserRound size={16}/><input ref={firstField} value={name} onChange={e => setName(e.target.value)} autoComplete="name" placeholder="Your full name"/></div></label>}
         <label className="cb-field"><span>Email</span>
          <div><Mail size={16}/><input ref={register ? undefined : firstField} type="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="name@example.com"/></div></label>
        </>}
        {step === 'password' && <label className="cb-field"><span>Password</span>
         <div><Lock size={16}/><input ref={firstField} type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} autoComplete={register ? 'new-password' : 'current-password'} placeholder="Password"/>
          <button type="button" className="cb-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></label>}
        {step === 'confirm' && <label className="cb-field"><span>Confirm password</span>
         <div><Lock size={16}/><input ref={firstField} type={show ? 'text' : 'password'} value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" placeholder="Repeat password"/>
          <button type="button" className="cb-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></label>}
       </motion.div>
      </AnimatePresence>

      <div aria-live="polite">{error && <p className="cb-auth-error" role="alert"><CircleAlert size={15}/>{error}</p>}</div>

      <div className="cb-auth-actions">
       {index > 0 && <button type="button" className="cb-back" onClick={() => {setError(''); setIndex(index - 1);}} aria-label="Go back"><ArrowLeft size={17}/></button>}
       <button type="submit" className="cb-primary" disabled={loading}>
        {loading ? <span className="cb-spin" aria-hidden="true"/> : null}
        {loading ? (register ? 'Creating account…' : 'Signing in…') : last ? (register ? 'Create account' : 'Sign in') : 'Continue'}
        {!loading && !last && <ArrowRight size={16}/>}
       </button>
      </div>
     </form>
    )}

    {!done && <p className="cb-auth-switch">{register ? 'Already have an account?' : 'New to Swasthya Setu?'} <Link href={alternateHref}>{register ? 'Sign in' : 'Create an account'}</Link></p>}
   </motion.div>
  </div>
 );
}
