'use client';

import Link from 'next/link';
import {Plus} from 'lucide-react';
import {usePatientStore} from '@/lib/store';
import {usePatientProfile} from '@/lib/use-patient-profile';
import {PageHeading} from '@/components/ui';
import {SignalBoard} from '@/components/signal-board';

export default function PatientDashboard(){
 const {records,medicines,loading,error}=usePatientStore();
 const {profile,loading:profileLoading,error:profileError}=usePatientProfile();
 const greeting=profile?.name?.trim().split(/\s+/)[0]||'there';
 const retry=()=>window.location.reload();
 return <div className="page">
  <PageHeading eyebrow="Your health overview" title={`Hello, ${greeting}`} subtitle="Your health history and care information, all in one place." action={<Link className="btn btn-primary hide-mobile" href="/patient/upload"><Plus size={16}/> Add a record</Link>}/>
  {profileError&&<div className="alert" role="alert">{profileError}<button className="btn btn-secondary" onClick={retry}>Retry</button></div>}
  {loading||(profileLoading&&!profile)?<div className="record-preview" role="status">Loading your health records…</div>:error?<div className="alert" role="alert"><span>{error}</span><button className="btn btn-secondary" onClick={retry}>Retry</button></div>:
   <SignalBoard name={profile?.name||'Patient'} patientId={profile?.patientId?.slice(0,8)||'—'} bloodGroup={profile?.bloodGroup||''} records={records} medicines={medicines}/>}
 </div>;
}
