'use client';

import {useState} from 'react';
import {FileText,LoaderCircle,Sparkles} from 'lucide-react';
import type {ReportAnalysis} from '@/lib/report-ai';
import {Card,CardHeading,Status} from '@/components/ui';

type Doc={id:string;title:string;date:string|null;mimeType:string;url:string|null};
type Result={analysis:ReportAnalysis;disclaimer:string};
const tone=(status:string)=>status==='normal'?'green':status==='unclear'?'gray':'warn';

export function ReportAi({documents}:{documents:Doc[]}){
 const [language,setLanguage]=useState<'en'|'bn'>('en');
 const [busyId,setBusyId]=useState('');
 const [results,setResults]=useState<Record<string,Result>>({});
 const [errors,setErrors]=useState<Record<string,string>>({});

 async function analyse(doc:Doc){
  const agreed=window.confirm(`Send "${doc.title}" to the AI service (Google Gemini) to create a short summary?\n\nThe file leaves CareBridge for this one request. Only continue if the patient has agreed to this and the report is allowed to be shared.`);
  if(!agreed)return;
  setBusyId(doc.id);setErrors(value=>({...value,[doc.id]:''}));
  try{
   const response=await fetch(`/api/doctor/documents/${doc.id}/analyze`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({confirm:true,language})});
   const body=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(body.error||'The report could not be analysed. Please retry.');
   setResults(value=>({...value,[doc.id]:body as Result}));
  }catch(cause){
   setErrors(value=>({...value,[doc.id]:cause instanceof Error?cause.message:'The report could not be analysed. Please retry.'}));
  }finally{setBusyId('');}
 }

 return <Card className="section-card" style={{marginTop:16}}>
  <CardHeading title="AI report gist" action={<Status tone="warn">AI · unverified</Status>}/>
  <div style={{display:'flex',gap:10,alignItems:'end',flexWrap:'wrap',marginBottom:6}}>
   <p className="small muted" style={{margin:0,flex:'1 1 260px',lineHeight:1.6}}>Scans an uploaded report and gives a short gist with values flagged against the ranges printed on the report. It is a reading aid, not a diagnosis. Always check the original.</p>
   <div className="field" style={{minWidth:150}}><label htmlFor="ai-language">Summary language</label><select id="ai-language" value={language} onChange={event=>setLanguage(event.target.value as 'en'|'bn')}><option value="en">English</option><option value="bn">Bengali</option></select></div>
  </div>
  {documents.length===0&&<div className="record-preview"><p>No uploaded reports are available in the shared record.</p></div>}
  {documents.map(doc=>{
   const result=results[doc.id];const error=errors[doc.id];const analysis=result?.analysis;
   return <div key={doc.id} style={{borderTop:'1px solid rgba(128,128,128,.2)',paddingTop:12,marginTop:12}}>
    <div className="list-row" style={{border:0,padding:0}}>
     <div className="row-icon"><FileText size={16}/></div>
     <div className="row-main"><div className="row-title">{doc.title}</div><div className="row-sub">{doc.date||'Date not provided'} · {doc.mimeType}</div></div>
     <button className="btn btn-secondary" disabled={busyId!==''} onClick={()=>void analyse(doc)}>{busyId===doc.id?<LoaderCircle size={14} className="spin"/>:<Sparkles size={14}/>} {busyId===doc.id?'Reading report…':analysis?'Analyse again':'Analyse report'}</button>
    </div>
    {error&&<p className="login-error" role="alert" style={{marginTop:10}}>{error}</p>}
    {analysis&&<div className="record-preview" style={{marginTop:12}}>
     <h4 style={{marginTop:0}}>{analysis.reportType||'Report'}{analysis.reportDate?` · ${analysis.reportDate}`:''}</h4>
     <p style={{lineHeight:1.65}}>{analysis.summary}</p>
     {analysis.readable&&analysis.keyFindings.length>0&&<table style={{width:'100%',borderCollapse:'collapse',fontSize:13,marginTop:8}}><thead><tr style={{textAlign:'left'}}><th style={{padding:'6px 4px'}}>Test</th><th style={{padding:'6px 4px'}}>Value</th><th style={{padding:'6px 4px'}}>Printed range</th><th style={{padding:'6px 4px'}}>Flag</th></tr></thead><tbody>{analysis.keyFindings.map((item,index)=><tr key={`${item.name}-${index}`} style={{borderTop:'1px solid rgba(128,128,128,.2)'}}><td style={{padding:'6px 4px'}}>{item.name}</td><td style={{padding:'6px 4px'}}>{item.value}</td><td style={{padding:'6px 4px'}}>{item.referenceRange||'-'}</td><td style={{padding:'6px 4px'}}><Status tone={tone(item.status)}>{item.status}</Status></td></tr>)}</tbody></table>}
     {analysis.needsAttention.length>0&&<div style={{marginTop:12}}><strong>Outside the printed range</strong><ul style={{margin:'6px 0 0',paddingLeft:18,lineHeight:1.6}}>{analysis.needsAttention.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}
     {analysis.followUp.length>0&&<div style={{marginTop:12}}><strong>Worth checking in the original</strong><ul style={{margin:'6px 0 0',paddingLeft:18,lineHeight:1.6}}>{analysis.followUp.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}
     <p className="small muted" style={{marginBottom:0,marginTop:12,lineHeight:1.6}}>{result.disclaimer}</p>
     {doc.url&&<a className="text-link" href={doc.url} target="_blank" rel="noreferrer">Open the original report →</a>}
    </div>}
   </div>;
  })}
 </Card>;
}
