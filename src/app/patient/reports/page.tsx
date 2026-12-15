'use client';

import Link from 'next/link';
import {useCallback,useEffect,useState} from 'react';
import {Download,Eye,FileText,Plus} from 'lucide-react';
import {Card,CardHeading,PageHeading,Status} from '@/components/ui';

type DocumentRow={id:string;title:string;date:string|null;mimeType:string;status:string;url:string|null};
export default function ReportsPage(){
 const [documents,setDocuments]=useState<DocumentRow[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);setError('');try{const response=await fetch('/api/patient/documents',{cache:'no-store'});const body=await response.json();if(!response.ok)throw new Error(body.error||'Could not load documents.');setDocuments(body.documents as DocumentRow[]);}catch(cause){setError(cause instanceof Error?cause.message:'Could not load documents.');}finally{setLoading(false);}},[]);
 useEffect(()=>{void load();},[load]);
 return <div className="page"><PageHeading eyebrow="Your documents" title="Reports" subtitle="Open private documents attached to your health history." action={<Link className="btn btn-primary" href="/patient/upload"><Plus size={15}/> Add a report</Link>}/>
  {error&&<div className="alert" role="alert"><span>{error}</span><button className="btn btn-secondary" onClick={()=>void load()}>Retry</button></div>}
  <Card className="section-card"><div className="card-heading"><h2 className="card-title">Uploaded documents</h2><Status tone="gray">{loading?'Loading…':`${documents.length} documents`}</Status></div>
   {loading?<div className="record-preview" role="status">Loading your documents…</div>:documents.map(document=><div className="report-card" key={document.id}><div className="report-file"><FileText size={23}/></div><div className="row-main"><div className="row-title">{document.title}</div><div className="row-sub">{document.date||'Date not provided'} · {document.mimeType}</div><div className="row-sub" style={{marginTop:6}}>{document.status==='clinician_confirmed'?'Clinician confirmed':'Patient reported'}</div></div>{document.url?<><a className="icon-btn" aria-label={`Preview ${document.title}`} href={document.url} target="_blank" rel="noreferrer"><Eye size={15}/></a><a className="icon-btn" aria-label={`Download ${document.title}`} href={document.url} download={document.title}><Download size={15}/></a></>:<span className="row-sub">Preview unavailable</span>}</div>)}
   {!loading&&!documents.length&&!error&&<div className="record-preview"><p>No documents uploaded yet. Add a record and attach a report or prescription.</p><Link className="text-link" href="/patient/upload">Upload a document →</Link></div>}
  </Card>
 </div>;
}
