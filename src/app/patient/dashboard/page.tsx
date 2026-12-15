'use client';

import Link from 'next/link';
import {Activity,CalendarDays,ChevronRight,FileText,HeartPulse,Pill,Plus,ShieldCheck,Stethoscope} from 'lucide-react';
import {usePatientStore} from '@/lib/store';
import {usePatientProfile} from '@/lib/use-patient-profile';
import {AllergyAlert,Card,CardHeading,Metric,PageHeading,Status} from '@/components/ui';

export default function PatientDashboard(){
 const {records,medicines,loading,error}=usePatientStore();
 const {profile,loading:profileLoading,error:profileError}=usePatientProfile();
 const active=medicines.filter(medicine=>medicine.status==='active');
 const allergies=records.filter(record=>record.kind==='Allergy');
 const visits=records.filter(record=>record.kind==='Visit');
 const latest=visits[0];
 const greeting=profile?.name?.trim().split(/\s+/)[0]||'there';
 const retry=()=>window.location.reload();
 return <div className="page">
  <PageHeading eyebrow="Your health overview" title={`Hello, ${greeting}`} subtitle="Your health history and care information, all in one place." action={<Link className="btn btn-primary hide-mobile" href="/patient/upload"><Plus size={16}/> Add a record</Link>}/>
  {profileLoading&&!profile?<div className="record-preview" role="status">Loading your profile…</div>:profileError?<div className="alert" role="alert">{profileError}<button className="btn btn-secondary" onClick={retry}>Retry</button></div>:<Card className="patient-welcome"><div className="welcome-left"><div className="large-avatar">{profile?.name?.split(/\s+/).map(part=>part[0]).slice(0,2).join('').toUpperCase()||'P'}</div><div><h2 className="welcome-name">{profile?.name}</h2><div className="welcome-meta">{profile?.bloodGroup?`Blood group ${profile.bloodGroup} · `:''}Patient ID {profile?.patientId?.slice(0,8)||'—'}</div></div></div><Status tone="blue">Patient account</Status></Card>}
  {loading?<div className="record-preview" role="status" style={{marginTop:14}}>Loading your health records…</div>:error?<div className="alert" role="alert" style={{marginTop:14}}><span>{error}</span><button className="btn btn-secondary" onClick={retry}>Retry</button></div>:<>
   <div style={{height:16}}/><div className="grid grid-4">
    <Metric label="Health records" value={records.length} foot="Across your care history" icon={FileText}/>
    <Metric label="Active medicines" value={active.length} foot="Current medicine list" icon={Pill}/>
    <Metric label="Known allergies" value={allergies.length} foot="In your health history" icon={HeartPulse}/>
    <Metric label="Care visits" value={visits.length} foot="Recorded appointments" icon={CalendarDays}/>
   </div>
   <div style={{height:17}}/><div className="grid grid-2">
    <Card className="section-card"><CardHeading title="Recent health activity" action={<Link className="text-link" href="/patient/history">View history <ChevronRight size={13} style={{verticalAlign:'middle'}}/></Link>}/>{records.slice(0,3).map(record=><div className="timeline-item" key={record.id}><div className="timeline-date">{record.date} · {record.hospital}</div><div className="timeline-title">{record.title}</div><div className="timeline-desc">{record.diagnosis}</div></div>)}{!records.length&&<p className="small muted">Your health history is empty. Add a record when you’re ready.</p>}</Card>
    <div className="grid" style={{gap:14}}><Card className="section-card"><CardHeading title="Allergy information" action={<HeartPulse size={16} color="#b8793e"/>}/>{allergies.length?allergies.map(record=><AllergyAlert key={record.id}>{record.title} · {record.status==='confirmed'?'Clinician confirmed':'Patient reported'}. Review this with your care team.</AllergyAlert>):<p className="small muted">No allergies have been added to your records.</p>}</Card><Card className="section-card"><CardHeading title="Current medicines" action={<Link className="text-link" href="/patient/medicines">View all</Link>}/>{active.map(medicine=><div className="list-row" key={medicine.id}><div className="row-icon"><Pill size={16}/></div><div className="row-main"><div className="row-title">{medicine.name} {medicine.dose}</div><div className="row-sub">{medicine.frequency}</div></div><Status tone="green">Active</Status></div>)}{!active.length&&<p className="small muted">No active medicines recorded.</p>}</Card></div>
   </div>
   <div style={{height:14}}/><div className="grid grid-2"><Card className="section-card"><CardHeading title="Latest visit" action={<Status tone="gray">{latest?.date||'—'}</Status>}/><div style={{display:'flex',gap:12,alignItems:'center'}}><div className="row-icon" style={{width:40,height:40}}><Stethoscope size={18}/></div><div><div className="row-title">{latest?.title||'No visits yet'}</div><div className="row-sub">{latest?.hospital||'Your visits will appear here'}</div></div></div></Card><Card className="section-card"><CardHeading title="Your sharing choices"/><div className="row-sub" style={{fontSize:12,lineHeight:1.7}}>Review or create temporary access for a care provider when you choose.</div><Link className="text-link" style={{display:'inline-block',marginTop:11}} href="/patient/share"><ShieldCheck size={14} style={{verticalAlign:'middle',marginRight:5}}/>Manage sharing access</Link></Card></div>
   <div className="patient-quick-actions"><Link href="/patient/upload"><Plus size={17}/>Add a record</Link><Link href="/patient/share"><ShieldCheck size={17}/>Share records</Link><Link href="/patient/history"><Activity size={17}/>Medical history</Link></div>
  </>}
 </div>;
}
