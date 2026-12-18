'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, FileText, Pill } from 'lucide-react';
import { Card, CardHeading, PageHeading, Status } from '@/components/ui';
import { formatResult } from '@/lib/format-result';

type VisitDetail = { visit: { id: string; patient_id: string; institution: string; reason: string | null; occurred_at: string; source_status: string; follow_up: string | null }; patient: { profiles?: { full_name?: string } | { full_name?: string }[] }; diagnoses: any[]; medicines: any[]; investigations: any[]; canEdit: boolean };
export default function ConsultationDetailPage() {
 const { id } = useParams<{ id: string }>(); const [data, setData] = useState<VisitDetail | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
 async function load() { setLoading(true); setError(''); try { const response = await fetch(`/api/doctor/consultations/${id}`, { cache: 'no-store' }); const body = await response.json(); if (!response.ok) throw new Error(body.error || 'Could not load visit.'); setData(body); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load visit.'); } finally { setLoading(false); } }
 useEffect(() => { if (id) void load(); }, [id]);
 const name = Array.isArray(data?.patient.profiles) ? data?.patient.profiles[0]?.full_name : data?.patient.profiles?.full_name;
 return <div className="page"><PageHeading eyebrow="Clinical record" title="Consultation details" subtitle="View the visit and its linked clinical records." action={data && <Link className="btn btn-secondary" href={`/doctor/patients/${data.visit.patient_id}`}><ArrowLeft size={15}/> Patient record</Link>} />
  {error && <div className="alert" role="alert"><span>{error}</span><button className="btn btn-secondary" onClick={() => void load()}>Retry</button></div>}
  {loading ? <Card className="section-card" role="status">Loading visit details…</Card> : data && <>
   <Card className="section-card"><CardHeading title={name || 'Authorized patient'} action={<Status tone={data.visit.source_status === 'clinician_confirmed' ? 'green' : 'warn'}>{data.visit.source_status === 'clinician_confirmed' ? 'Clinician confirmed' : 'Patient reported'}</Status>} /><div className="record-preview"><h3>{data.visit.reason || 'Care visit'}</h3><p><CalendarDays size={14}/> {new Date(data.visit.occurred_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · {data.visit.institution}</p>{data.visit.follow_up && <p><strong>Follow-up:</strong> {data.visit.follow_up}</p>}</div></Card>
   <div style={{ height: 15 }}/><div className="grid grid-3"><Card className="section-card"><CardHeading title="Diagnoses" action={<FileText size={16}/>} />{data.diagnoses.length ? data.diagnoses.map(item => <div className="record-preview" key={item.id} style={{ marginTop: 9 }}><strong>{item.name}</strong><p>{item.diagnosed_at ? new Date(item.diagnosed_at).toLocaleDateString() : 'Date not recorded'}</p></div>) : <p className="small muted">No diagnosis linked to this visit.</p>}</Card>
    <Card className="section-card"><CardHeading title="Medicines" action={<Pill size={16}/>} />{data.medicines.length ? data.medicines.map(item => <div className="record-preview" key={item.id} style={{ marginTop: 9 }}><strong>{item.name}</strong><p>{[item.dosage, item.frequency, item.duration, item.status].filter(Boolean).join(' · ')}</p><p>Verified ingredients: {item.ingredients?.length ? item.ingredients.join(', ') : 'Not recorded'}</p></div>) : <p className="small muted">No medicine linked to this visit.</p>}</Card>
    <Card className="section-card"><CardHeading title="Investigations" action={<FileText size={16}/>} />{data.investigations.length ? data.investigations.map(item => <div className="record-preview" key={item.id} style={{ marginTop: 9 }}><strong>{item.test_name}</strong><p>{formatResult(item.result)}</p></div>) : <p className="small muted">No investigation linked to this visit.</p>}</Card>
   </div>
  </>}
 </div>;
}
