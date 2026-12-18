'use client';

import {useEffect,useState} from 'react';
import {Languages,Save,UserRound} from 'lucide-react';
import {usePatientProfile} from '@/lib/use-patient-profile';
import {Card,CardHeading,PageHeading,PrivacyNote,Toast} from '@/components/ui';

const STORAGE_KEY='carebridge.language';
const storedLanguage=()=>{try{return localStorage.getItem(STORAGE_KEY);}catch{return null;}};
// Switches every page to the chosen language straight away (the language button in the top corner follows it).
function applyLanguage(value:string){
 try{localStorage.setItem(STORAGE_KEY,value==='bn'?'bn':'en');window.dispatchEvent(new Event('swasthya-language'));}catch{}
}

export default function ProfilePage(){
 const {profile,loading,error,refresh}=usePatientProfile();
 const [name,setName]=useState('');const [bloodGroup,setBloodGroup]=useState('');const [dateOfBirth,setDateOfBirth]=useState('');const [phone,setPhone]=useState('');const [location,setLocation]=useState('');const [language,setLanguage]=useState('en');
 const [saving,setSaving]=useState(false);const [formError,setFormError]=useState('');const [toast,setToast]=useState('');
 useEffect(()=>{
  if(!profile)return;
  setName(profile.name);setBloodGroup(profile.bloodGroup);setDateOfBirth(profile.dateOfBirth??'');setPhone(profile.preferences.phone??'');setLocation(profile.preferences.location??'');
  const saved=profile.preferences.language==='bn'?'bn':'en';
  const local=storedLanguage();
  // Show what the pages are using right now. If nothing was chosen on this device yet, use the saved preference.
  const current=local==='bn'||local==='en'?local:saved;
  setLanguage(current);
  if(local===null)applyLanguage(saved);
 },[profile]);
 function chooseLanguage(value:string){setLanguage(value);applyLanguage(value);}
 async function saveProfile(message='Profile saved to your account.'){
  setSaving(true);setFormError('');
  try{
   const response=await fetch('/api/patient/profile',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,bloodGroup,dateOfBirth,phone,location,language})});
   const body=await response.json();
   if(!response.ok)throw new Error(body.error||'Profile changes were not saved.');
   applyLanguage(language);
   await refresh();
   setToast(message);
  }catch(cause){setFormError(cause instanceof Error?cause.message:'Profile changes were not saved. Please retry.');}
  finally{setSaving(false);}
 }
 async function save(event:React.FormEvent){event.preventDefault();await saveProfile();}
 return <div className="page"><PageHeading eyebrow="Your account" title="My profile" subtitle="Manage the details connected to your Swasthya Setu account."/>
  {loading&&!profile?<div className="record-preview" role="status">Loading your profile…</div>:error?<div className="alert" role="alert"><span>{error}</span><button className="btn btn-secondary" onClick={()=>void refresh()}>Retry</button></div>:<div className="grid grid-2">
   <Card className="section-card"><form onSubmit={save}><CardHeading title="Personal details" action={<UserRound size={17} color="#6290a9"/>}/><div className="form-grid">
    <div className="field"><label htmlFor="profile-name">Full name</label><input id="profile-name" required minLength={2} maxLength={100} value={name} onChange={event=>setName(event.target.value)}/></div>
    <div className="field"><label htmlFor="profile-id">Patient ID</label><input id="profile-id" value={profile?.patientId??'Not assigned'} readOnly/></div>
    <div className="field"><label htmlFor="profile-email">Email address</label><input id="profile-email" type="email" value={profile?.email??''} readOnly/><span className="row-sub">Change email through account verification.</span></div>
    <div className="field"><label htmlFor="profile-phone">Phone number</label><input id="profile-phone" autoComplete="tel" maxLength={32} value={phone} onChange={event=>setPhone(event.target.value)}/></div>
    <div className="field"><label htmlFor="profile-dob">Date of birth</label><input id="profile-dob" type="date" max={new Date().toISOString().slice(0,10)} value={dateOfBirth} onChange={event=>setDateOfBirth(event.target.value)}/></div>
    <div className="field"><label htmlFor="profile-blood">Blood group (optional)</label><select id="profile-blood" value={bloodGroup} onChange={event=>setBloodGroup(event.target.value)}><option value="">Not provided</option>{['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(value=><option key={value}>{value}</option>)}</select></div>
    <div className="field form-full"><label htmlFor="profile-location">City or region</label><input id="profile-location" maxLength={120} value={location} onChange={event=>setLocation(event.target.value)}/></div>
   </div>{formError&&<p className="login-error" role="alert" style={{marginTop:12}}>{formError}</p>}<button className="btn btn-primary" style={{marginTop:15}} disabled={saving}><Save size={14}/>{saving?'Saving…':'Save changes'}</button></form></Card>
   <div className="grid" style={{gap:14,alignContent:'start'}}><Card className="section-card"><CardHeading title="Language preference" action={<Languages size={16} color="#6290a9"/>}/><p className="small muted">Your preference is saved to your profile and changes the language of every page straight away. You can also use the language button in the top corner.</p><label className="field" htmlFor="profile-language"><span>Preferred language</span><select id="profile-language" value={language} onChange={event=>chooseLanguage(event.target.value)}><option value="en">English</option><option value="bn">বাংলা</option></select></label><button type="button" className="btn btn-secondary" style={{marginTop:12}} disabled={saving} onClick={()=>void saveProfile('Language saved. The pages now use your chosen language.')}><Save size={14}/>Save language preference</button></Card>
    <Card className="section-card"><CardHeading title="Privacy and account"/><PrivacyNote>Profile changes are saved to your authenticated Supabase account.</PrivacyNote><p className="small muted" style={{lineHeight:1.6,marginBottom:0}}>Account deletion is not available yet. Contact your Swasthya Setu administrator to request help.</p></Card>
    <Card className="section-card"><CardHeading title="Caregiver access"/><p className="small muted" style={{lineHeight:1.6,margin:0}}>No caregiver has been granted access. Caregiver invitations are not available yet.</p><div style={{marginTop:12}}><StatusPlaceholder/></div></Card></div>
  </div>}
  {toast&&<Toast message={toast} onDone={()=>setToast('')}/>}
 </div>;
}
function StatusPlaceholder(){return <span className="tag tag-gray">No active permissions</span>}
