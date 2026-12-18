'use client';

import Link from 'next/link';
import { Activity, Plus } from 'lucide-react';
import { usePatientStore, refreshPatientStore } from '@/lib/store';
import { formatDate } from '@/lib/data';
import { Card, PageHeading, Status } from '@/components/ui';

export default function HistoryPage() {
 const { records, loading, error } = usePatientStore();
 return <div className="page"><PageHeading eyebrow="Your health journey" title="Medical history" subtitle="A timeline of your visits, diagnoses and care." action={<Link className="btn btn-primary" href="/patient/upload"><Plus size={15}/> Add a record</Link>} />
  {error && <div className="alert" role="alert"><span>{error}</span><button className="btn btn-secondary" onClick={() => void refreshPatientStore()}>Retry</button></div>}
  <Card className="section-card"><div className="card-heading"><h2 className="card-title">All records <span className="muted" style={{ fontWeight: 400 }}>({records.length})</span></h2><Status tone={loading ? 'gray' : 'blue'}>{loading ? 'Loading records…' : 'Source status shown'}</Status></div>
   {loading ? <div className="record-preview" role="status">Loading your health history…</div> : records.length ? <div className="timeline" style={{ margin: '8px 0 0 6px' }}>{records.map(record => <div className="timeline-item" key={record.id}><div className="timeline-dot"/><div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}><div style={{ flex: '1 1 240px', minWidth: 0 }}><div className="timeline-date">{formatDate(record.date)} · {record.hospital}</div><div className="timeline-title">{record.title}</div><div className="timeline-desc">{record.diagnosis}{record.details && <><br/>{record.details}</>}</div></div><Status tone={record.status === 'confirmed' ? 'green' : 'warn'}>{record.status === 'confirmed' ? 'Clinician confirmed' : record.status === 'reported' ? 'Patient reported' : 'AI extracted'}</Status></div></div>)}</div> : <div className="record-preview"><p>No records yet. Add a visit, report or prescription to begin your history.</p><Link className="text-link" href="/patient/upload">Add a health record →</Link></div>}
  </Card><p className="small muted" style={{ marginTop: 13 }}><Activity size={13} style={{ verticalAlign: 'middle', marginRight: 5 }}/>Each record shows its recorded source and date.</p>
 </div>;
}
