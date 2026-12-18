'use client';

import Link from 'next/link';
import {useCallback,useEffect,useState} from 'react';
import {Plus} from 'lucide-react';
import {Card,PageHeading} from '@/components/ui';
import {ReportAi} from '@/components/report-ai';

type DocumentRow={id:string;title:string;date:string|null;mimeType:string;status:string;url:string|null};
export default function ReportsPage(){
 const [documents,setDocuments]=useState<DocumentRow[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);setError('');try{const response=await fetch('/api/patient/documents',{cache:'no-store'});const body=await response.json();if(!response.ok)throw new Error(body.error||'Could not load documents.');setDocuments(body.documents as DocumentRow[]);}catch(cause){setError(cause instanceof Error?cause.message:'Could not load documents.');}finally{setLoading(false);}},[]);
 useEffect(()=>{void load();},[load]);
 return <div className="page"><PageHeading eyebrow="Your documents" title="Reports" subtitle="Open private documents attached to your health history." action={<Link className="btn btn-primary" href="/patient/upload"><Plus size={15}/> Add a report</Link>}/>
  {error&&<div className="alert" role="alert"><span>{error}</span><button className="btn btn-secondary" onClick={()=>void load()}>Retry</button></div>}
  {loading?<Card className="section-card"><div className="record-preview" role="status">Loading your documents…</div></Card>:documents.length?<ReportAi documents={documents} title="Uploaded documents"/>:!error&&<Card className="section-card"><div className="record-preview"><p>No documents uploaded yet. Add a record and attach a report or prescription.</p><Link className="text-link" href="/patient/upload">Upload a document →</Link></div></Card>}
 </div>;
}
