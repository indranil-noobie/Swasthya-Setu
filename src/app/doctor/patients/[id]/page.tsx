'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Activity, ArrowUpRight, FileText, Pill, Plus, Stethoscope } from 'lucide-react';
import { AllergyAlert, Card, CardHeading, PageHeading, Status } from '@/components/ui';
import { VisitMemory } from '@/components/visit-memory';
import { ReportAi } from '@/components/report-ai';
import { formatResult } from '@/lib/format-result';

type Detail = { patient: { id: string; name: string; dateOfBirth: string | null; bloodGroup: string | null; canWrite: boolean }; visits: any[]; diagnoses: any[]; allergies: any[]; medications: any[]; investigations: any[]; documents: any[] };
const date = (value: string | null) => value ? new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Date not recorded';
export default function PatientProfile() {
 const { id } = useParams<{ id: string }>(); const [data, setData] = useState<Detail | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
 async function load() { setLoading(true); setError(''); try { const response = await fetch(`/api/doctor/patients/${id}`, { cache: 'no-store' }); const body = await response.json(); if (!response.ok) throw new Error(body.error || 'Could not load patient records.'); setData(body); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load patient records.'); } finally { setLoading(false); } }
 useEffect(() => { if (id) void load(); }, [id]);
 const confirmedAllergies = data?.allergies.filter(item => item.source_status === 'clinician_confirmed') ?? [];
 const timeline = data ? [
  ...data.visits.map(item => ({ id: item.id, date: item.occurred_at, title: item.reason || 'Care visit', type: 'Visit', source: item.source_status, detail: [item.institution, item.follow_up && `Follow-up: ${item.follow_up}`].filter(Boolean).join(' · ') })),
  ...data.diagnoses.map(item => ({ id: item.id, date: item.diagnosed_at, title: item.name, type: 'Diagnosis', source: item.source_status, detail: 'Diagnosis record' })),
  ...data.medications.map(item => ({ id: item.id, date: item.started_at ?? item.created_at, title: item.name, type: 'Medicine', source: item.source_status, detail: [item.dosage ?? item.strength, item.frequency, item.status].filter(Boolean).join(' · ') })),
  ...data.investigations.map(item => ({ id: item.id, date: item.performed_at, title: item.test_name, type: 'Investigation', source: item.source_status, detail: formatResult(item.result) })),
  ...data.documents.map(item => ({ id: item.id, date: item.date, title: item.title, type: 'Document', source: item.sourceStatus, detail: item.mimeType })),
 ].sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? ''))) : [];
 return <div className="page"><PageHeading eyebrow="Authorized patient record" title={loading ? 'Patient record' : data?.patient.name ?? 'Patient record'} subtitle="Clinical information visible under the patient’s current sharing permission." action={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><Link className="btn btn-secondary" href="/doctor/patients">Back to patients</Link>{data && <Link className="btn btn-primary" href={`/doctor/consultation/new?patientId=${data.patient.id}`}><Plus size={15}/> New consultation</Link>}</div>} />
  {error && <div className="alert" role="alert"><span>{error}</span><button className="btn btn-secondary" onClick={() => void load()}>Retry</button></div>}
  {loading ? <Card className="section-card" role="status">Loading authorized patient records…</Card> : data ? <>
   <div className="grid grid-4"><Card className="metric"><div className="metric-top">Patient ID</div><div className="metric-number" style={{ fontSize: 18 }}>{data.patient.id.slice(0, 8)}</div><div className="metric-foot">Swasthya Setu record</div></Card><Card className="metric"><div className="metric-top">Date of birth</div><div className="metric-number" style={{ fontSize: 18 }}>{data.patient.dateOfBirth ? date(data.patient.dateOfBirth) : 'Not recorded'}</div><div className="metric-foot">From patient profile</div></Card><Card className="metric"><div className="metric-top">Blood group</div><div className="metric-number" style={{ fontSize: 18 }}>{data.patient.bloodGroup || 'Not recorded'}</div><div className="metric-foot">From patient profile</div></Card><Card className="metric"><div className="metric-top">Current medicines <span className="metric-icon"><Pill size={16}/></span></div><div className="metric-number" style={{ fontSize: 18 }}>{data.medications.filter(item => item.status === 'active').length}</div><div className="metric-foot">Available in shared records</div></Card></div>
   <div style={{ height: 16 }}/><div className="grid grid-2"><Card className="section-card"><CardHeading title="Medical timeline" action={<Status tone="blue">Source linked</Status>}/>{timeline.length ? <div className="timeline">{timeline.map(item => <div key={`${item.type}-${item.id}`} className="timeline-item"><div className="timeline-dot"/><div className="timeline-date">{date(item.date)} · {item.type}</div><div className="timeline-title">{item.title}</div><div className="timeline-desc">{item.detail || 'No additional details recorded.'}</div><div style={{ marginTop: 7 }}><Status tone={item.source === 'clinician_confirmed' ? 'green' : 'warn'}>{item.source === 'clinician_confirmed' ? 'Clinician confirmed' : 'Patient reported'}</Status></div></div>)}</div> : <div className="record-preview"><p>No timeline records have been shared yet.</p></div>}</Card>
    <div className="grid" style={{ alignContent: 'start', gap: 14 }}><Card className="section-card"><CardHeading title="Allergy review" action={<Stethoscope size={16} color="#6290a9"/>}/>{confirmedAllergies.length ? confirmedAllergies.map(item => <div key={item.id} style={{ marginTop: 10 }}><AllergyAlert>{item.substance}{item.reaction ? ` · reaction: ${item.reaction}` : ''}. Confirmed record; check verified ingredients when reviewing treatment.</AllergyAlert></div>) : <p className="small muted">No clinician-confirmed allergy is present in the accessible record.</p>}</Card>
     <Card className="section-card"><CardHeading title="Consultation tools"/><div className="list"><Link className="list-row" href={`/doctor/briefing?patientId=${data.patient.id}`}><div className="row-icon"><Activity size={16}/></div><div className="row-main"><div className="row-title">Prepare a consultation briefing</div><div className="row-sub">Source-linked history summary</div></div><ArrowUpRight size={15}/></Link><Link className="list-row" href={`/doctor/consultation/new?patientId=${data.patient.id}`}><div className="row-icon"><Plus size={16}/></div><div className="row-main"><div className="row-title">Add a visit record</div><div className="row-sub">{data.patient.canWrite ? 'Patient has allowed clinical record updates' : 'Read only · patient write permission required'}</div></div><ArrowUpRight size={15}/></Link>{data.documents.filter(item => item.url).map(item => <a className="list-row" href={item.url} target="_blank" rel="noreferrer" key={item.id}><div className="row-icon"><FileText size={16}/></div><div className="row-main"><div className="row-title">{item.title}</div><div className="row-sub">Private document · temporary link</div></div><ArrowUpRight size={15}/></a>)}</div></Card>
    </div></div>
    <ReportAi documents={data.documents} />
    <VisitMemory patientId={id} />
  </> : null}
 </div>;
}
