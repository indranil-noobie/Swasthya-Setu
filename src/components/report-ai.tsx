'use client';

import {useMemo,useState} from 'react';
import {ExternalLink,FileText,Search} from 'lucide-react';
import {Card,CardHeading} from '@/components/ui';

type Doc={id:string;title:string;date:string|null;mimeType:string;url:string|null};

// Doctor's report viewer: search the shared reports and preview the selected one in the page. No AI is used.
export function ReportAi({documents}:{documents:Doc[]}){
 const [query,setQuery]=useState('');
 const [openId,setOpenId]=useState('');
 const matches=useMemo(()=>{
  const q=query.trim().toLowerCase();
  if(!q)return documents;
  return documents.filter(doc=>`${doc.title} ${doc.date??''} ${doc.mimeType}`.toLowerCase().includes(q));
 },[documents,query]);
 const current=matches.find(doc=>doc.id===openId)??matches[0];
 const isPdf=current?.mimeType==='application/pdf';
 const isImage=Boolean(current?.mimeType?.startsWith('image/'));

 return <Card className="section-card" style={{marginTop:16}}>
  <CardHeading title="Reports"/>
  <div className="field" style={{marginBottom:12}}>
   <label htmlFor="report-search">Search reports</label>
   <div style={{position:'relative'}}>
    <Search size={15} style={{position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',opacity:.55}}/>
    <input id="report-search" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search by report name, date or file type" style={{paddingLeft:36,width:'100%'}}/>
   </div>
  </div>
  {documents.length===0&&<div className="record-preview"><p>No uploaded reports are available in the shared record.</p></div>}
  {documents.length>0&&matches.length===0&&<div className="record-preview"><p>No report matches “{query}”.</p></div>}
  {matches.length>0&&<div style={{display:'flex',gap:16,flexWrap:'wrap',alignItems:'flex-start'}}>
   <div style={{flex:'1 1 240px',maxWidth:340,display:'grid',gap:8}}>
    {matches.map(doc=><button type="button" key={doc.id} onClick={()=>setOpenId(doc.id)} aria-pressed={current?.id===doc.id} className="list-row" style={{textAlign:'left',cursor:'pointer',width:'100%',border:current?.id===doc.id?'1px solid #3877aa':'1px solid rgba(128,128,128,.2)',borderRadius:12,padding:10,background:current?.id===doc.id?'rgba(56,119,170,.08)':'transparent'}}>
     <div className="row-icon"><FileText size={16}/></div>
     <div className="row-main"><div className="row-title">{doc.title}</div><div className="row-sub">{doc.date||'Date not provided'} · {doc.mimeType}</div></div>
    </button>)}
   </div>
   <div style={{flex:'3 1 360px',minWidth:0}}>
    {current&&<>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,marginBottom:8,flexWrap:'wrap'}}>
      <strong>{current.title}</strong>
      {current.url&&<a className="text-link" href={current.url} target="_blank" rel="noreferrer"><ExternalLink size={13}/> Open in new tab</a>}
     </div>
     {!current.url&&<div className="record-preview"><p>This file cannot be previewed right now. Please retry in a moment.</p></div>}
     {current.url&&isPdf&&<iframe key={current.id} title={`Preview of ${current.title}`} src={current.url} style={{width:'100%',height:640,border:'1px solid rgba(128,128,128,.25)',borderRadius:12,background:'#fff'}}/>}
     {current.url&&isImage&&<img key={current.id} src={current.url} alt={`Preview of ${current.title}`} style={{maxWidth:'100%',maxHeight:700,borderRadius:12,border:'1px solid rgba(128,128,128,.25)',display:'block'}}/>}
     {current.url&&!isPdf&&!isImage&&<div className="record-preview"><p>This file type cannot be previewed here. Use Open in new tab.</p></div>}
    </>}
   </div>
  </div>}
 </Card>;
}
