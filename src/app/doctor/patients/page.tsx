'use client';

import Link from 'next/link';
import {useEffect,useMemo,useState} from 'react';
import {Search,UserRound} from 'lucide-react';
import {Card,PageHeading,Status} from '@/components/ui';

type Patient={id:string;name:string;dateOfBirth:string|null;bloodGroup:string|null;latestVisit:{occurred_at:string;institution:string;reason:string}|null};
export default function PatientsPage(){
 const [query,setQuery]=useState('');const [patients,setPatients]=useState<Patient[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 async function load(){setLoading(true);setError('');try{const response=await fetch('/api/doctor/patients',{cache:'no-store'});const body=await response.json();if(!response.ok)throw new Error(body.error||'Could not load authorized patients.');setPatients(body.patients);}catch(cause){setError(cause instanceof Error?cause.message:'Could not load authorized patients.');}finally{setLoading(false);}}
 useEffect(()=>{void load();},[]);
 const filtered=useMemo(()=>patients.filter(patient=>`${patient.name} ${patient.id}`.toLowerCase().includes(query.trim().toLowerCase())),[patients,query]);
 return <div className="page"><PageHeading eyebrow="Care team" title="Patients" subtitle="Search patient records shared with your doctor account." action={<div className="doctor-search"><Search size={15} color="#8496a4"/><input className="search" aria-label="Search authorized patients" placeholder="Search by name or ID" value={query} onChange={event=>setQuery(event.target.value)}/></div>}/>
  {error&&<div className="alert" role="alert"><span>{error}</span><button className="btn btn-secondary" onClick={()=>void load()}>Retry</button></div>}
  <Card className="section-card"><div className="card-heading"><h2 className="card-title">Authorized patients</h2><Status tone={patients.length?'green':'gray'}>{loading?'Loading…':`${patients.length} available`}</Status></div>
   {loading?<div className="record-preview" role="status">Loading patient records…</div>:filtered.length?<><div className="table-wrap doctor-patient-table"><table className="table"><thead><tr><th>Patient</th><th>Patient ID</th><th>Last visit</th><th>Source</th><th/></tr></thead><tbody>{filtered.map(patient=><tr key={patient.id}><td className="table-name">{patient.name}</td><td>{patient.id.slice(0,8)}</td><td>{patient.latestVisit?new Date(patient.latestVisit.occurred_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'No visits recorded'}</td><td>{patient.latestVisit?.institution??'Swasthya Setu record'}</td><td><Link className="text-link" href={`/doctor/patients/${patient.id}`}>View record →</Link></td></tr>)}</tbody></table></div><div className="doctor-patient-cards">{filtered.map(patient=><Link className="doctor-patient-card" href={`/doctor/patients/${patient.id}`} key={patient.id}><span className="row-icon"><UserRound size={17}/></span><span className="row-main"><strong className="row-title">{patient.name}</strong><small className="row-sub">ID {patient.id.slice(0,8)} · {patient.latestVisit?`Last visit ${new Date(patient.latestVisit.occurred_at).toLocaleDateString('en-IN')}`:'No visits recorded'}</small></span><span aria-hidden="true">→</span></Link>)}</div></>:<div className="record-preview"><p>{patients.length?'No authorized patients match your search.':'No patient has authorized this doctor account yet.'}</p></div>}
  </Card>
 </div>;
}
