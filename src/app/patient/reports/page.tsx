'use client';

import Link from 'next/link';
import {useCallback,useEffect,useState} from 'react';
import {Download,Eye,FileText,Plus} from 'lucide-react';
import {Card,PageHeading,Status} from '@/components/ui';

type DocumentRow={id:string;title:string;date:string|null;mimeType:string;status:string;url:string|null};
export default function ReportsPage(){
 const [documents,setDocuments]=useState<DocumentRow[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);setError('');try{const response=await fetch('/api/patient/documents',{cache:'no-store'});const body=await response.json();if(!response.ok)throw new Error(body.error||'Could not load documents.');setDocuments(body.documents as DocumentRow[]);}catch(cause){setError(cause instanceof Error?cause.message:'Could not load documents.');}finally{setLoading(false);}},[]);
 useEffect(()=>{void load();},[load]);
 return <div className="page"><PageHeading eyebrow="Your documents" title="Reports" subtitle="Open private documents attached to your health history." action={<Link className="btn btn-primary" href="/patient/upload"><Plus size={15}/> Add a report</Link>}/>
  {error&&<div className="alert" role="alert"><span>{error}</span><button className="btn btn-secondary" onClick={()=>void load()}>Retry</button></div>}
  <Card className="section-card"><div className="card-heading"><h2 className="card-title">Uploaded documents</h2><Status tone="gray">{loading?'Loading…':`${documents.length} documents`}</Status></div>
   {loading?<div className="record-preview" role="status">Loading your documents…</div>:<div style={{display:'grid',gap:10}}>{documents.map(document=><div key={document.id} style={{display:'flex',alignItems:'center',gap:14,flexWrap:'wrap',padding:14,borderRadius:16,background:'rgba(255,255,255,.7)'}}>
    <div style={{width:46,height:46,flex:'0 0 46px',borderRadius:'50%',background:'#ffffff',display:'grid',placeItems:'center'}}><FileText size={22}/></div>
    <div style={{flex:'1 1 200px',minWidth:0}}><div className="row-title" style={{overflowWrap:'anywhere'}}>{document.title}</div><div className="row-sub">{document.date||'Date not provided'} · {document.mimeType}</div><div className="row-sub" style={{marginTop:4}}>{document.status==='clinician_confirmed'?'Clinician confirmed':'Patient reported'}</div></div>
    {document.url?<div style={{display:'flex',gap:8,flexWrap:'wrap'}}><a className="btn btn-secondary" href={document.url} target="_blank" rel="noreferrer"><Eye size={14}/> Preview</a><a className="btn btn-secondary" href={document.url} download={document.title}><Download size={14}/> Download</a></div>:<span className="row-sub">Preview unavailable</span>}
   </div>)}</div>}
   {!loading&&!documents.length&&!error&&<div className="record-preview"><p>No documents uploaded yet. Add a record and attach a report or prescription.</p><Link className="text-link" href="/patient/upload">Upload a document →</Link></div>}
  </Card>
 </div>;
}
