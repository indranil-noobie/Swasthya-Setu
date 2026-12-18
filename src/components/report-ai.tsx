'use client';

import {useMemo,useState} from 'react';
import {ChevronLeft,ChevronRight,ExternalLink,FileText,Search,X} from 'lucide-react';
import {Card,CardHeading} from '@/components/ui';

type Doc={id:string;title:string;date:string|null;mimeType:string;url:string|null};

const pad=(value:number)=>String(value).padStart(2,'0');
const keyOf=(year:number,month:number,day:number)=>`${year}-${pad(month+1)}-${pad(day)}`;
const dayOf=(value:string|null)=>value?value.slice(0,10):'';
const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
const weekdays=['Su','Mo','Tu','We','Th','Fr','Sa'];
const nice=(key:string)=>new Date(`${key}T12:00:00`).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});

// Report viewer used by both portals: text search, a calendar of report dates, a date range, and an in-page preview. No AI is used.
export function ReportAi({documents,title='Reports'}:{documents:Doc[];title?:string}){
 const today=new Date();
 const todayKey=keyOf(today.getFullYear(),today.getMonth(),today.getDate());
 const counts=useMemo(()=>{const map:Record<string,number>={};documents.forEach(doc=>{const key=dayOf(doc.date);if(key)map[key]=(map[key]||0)+1;});return map;},[documents]);
 const latest=Object.keys(counts).sort().pop();
 const [view,setView]=useState(()=>{const base=latest?new Date(`${latest}T12:00:00`):today;return{year:base.getFullYear(),month:base.getMonth()};});
 const [query,setQuery]=useState('');
 const [day,setDay]=useState('');
 const [from,setFrom]=useState('');
 const [to,setTo]=useState('');
 const [openId,setOpenId]=useState('');

 const matches=useMemo(()=>{
  const q=query.trim().toLowerCase();
  return documents.filter(doc=>{
   if(q&&!`${doc.title} ${doc.date??''} ${doc.mimeType}`.toLowerCase().includes(q))return false;
   const key=dayOf(doc.date);
   if(day)return key===day;
   if(from&&(!key||key<from))return false;
   if(to&&(!key||key>to))return false;
   return true;
  });
 },[documents,query,day,from,to]);
 const current=matches.find(doc=>doc.id===openId)??matches[0];
 const isPdf=current?.mimeType==='application/pdf';
 const isImage=Boolean(current?.mimeType?.startsWith('image/'));
 const filtered=Boolean(query||day||from||to);

 const first=new Date(view.year,view.month,1).getDay();
 const total=new Date(view.year,view.month+1,0).getDate();
 const cells:(number|null)[]=[...Array(first).fill(null),...Array.from({length:total},(_,i)=>i+1)];
 const inMonth=Object.entries(counts).filter(([key])=>key.startsWith(`${view.year}-${pad(view.month+1)}`)).reduce((sum,[,n])=>sum+n,0);

 function shift(step:number){const next=new Date(view.year,view.month+step,1);setView({year:next.getFullYear(),month:next.getMonth()});}
 function pick(key:string){setFrom('');setTo('');setDay(current=>current===key?'':key);}
 function range(startDate:Date){setDay('');setFrom(keyOf(startDate.getFullYear(),startDate.getMonth(),startDate.getDate()));setTo(todayKey);}
 function clear(){setQuery('');setDay('');setFrom('');setTo('');}
 const chip:React.CSSProperties={padding:'6px 12px',borderRadius:999,border:'1px solid rgba(20,23,27,.18)',background:'rgba(255,255,255,.8)',cursor:'pointer',font:'inherit',fontSize:13};

 return <Card className="section-card" style={{marginTop:16}}>
  <CardHeading title={title}/>
  <div className="field" style={{marginBottom:14}}>
   <label htmlFor="report-search">Search reports</label>
   <div style={{position:'relative'}}>
    <Search size={15} style={{position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',opacity:.55}}/>
    <input id="report-search" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search by report name, date or file type" style={{paddingLeft:36,width:'100%',boxSizing:'border-box'}}/>
   </div>
  </div>

  <div style={{display:'flex',gap:18,flexWrap:'wrap',alignItems:'flex-start',marginBottom:16}}>
   <div style={{flex:'0 0 auto',width:'min(100%,310px)',padding:14,borderRadius:18,background:'rgba(255,255,255,.7)'}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
     <button type="button" onClick={()=>shift(-1)} aria-label="Previous month" style={{...chip,padding:'6px 8px'}}><ChevronLeft size={15}/></button>
     <strong>{monthNames[view.month]} {view.year}</strong>
     <button type="button" onClick={()=>shift(1)} aria-label="Next month" style={{...chip,padding:'6px 8px'}}><ChevronRight size={15}/></button>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:4,textAlign:'center'}}>
     {weekdays.map(label=><span key={label} className="small muted" style={{fontSize:12}}>{label}</span>)}
     {cells.map((value,index)=>{
      if(value===null)return <span key={`blank-${index}`}/>;
      const key=keyOf(view.year,view.month,value);
      const count=counts[key]||0;
      const selected=day===key;
      const inRange=!day&&Boolean(from||to)&&(!from||key>=from)&&(!to||key<=to)&&count>0;
      return <button type="button" key={key} onClick={()=>pick(key)} aria-pressed={selected} aria-label={`${nice(key)}${count?`, ${count} report${count===1?'':'s'}`:', no reports'}`} title={count?`${count} report${count===1?'':'s'}`:undefined}
       style={{position:'relative',aspectRatio:'1',border:key===todayKey?'1.5px solid #3877aa':'1px solid transparent',borderRadius:10,cursor:'pointer',font:'inherit',fontSize:13,fontWeight:count?700:400,color:selected?'#fff':count?'#14171B':'#8a96a0',background:selected?'#3877aa':inRange?'rgba(56,119,170,.18)':count?'rgba(56,119,170,.1)':'transparent',padding:0}}>
       {value}
       {count>0&&!selected&&<span aria-hidden="true" style={{position:'absolute',left:'50%',bottom:3,width:5,height:5,marginLeft:-2.5,borderRadius:'50%',background:'#3877aa'}}/>}
      </button>;
     })}
    </div>
    <p className="small muted" style={{margin:'10px 0 0'}}>{inMonth?`${inMonth} report${inMonth===1?'':'s'} in ${monthNames[view.month]}. Days with a dot have reports.`:`No reports in ${monthNames[view.month]}.`}</p>
   </div>

   <div style={{flex:'1 1 240px',display:'grid',gap:12,minWidth:0}}>
    <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
     <button type="button" style={chip} onClick={()=>range(new Date(today.getFullYear(),today.getMonth(),today.getDate()-30))}>Last 30 days</button>
     <button type="button" style={chip} onClick={()=>range(new Date(today.getFullYear(),today.getMonth()-6,today.getDate()))}>Last 6 months</button>
     <button type="button" style={chip} onClick={()=>range(new Date(today.getFullYear(),0,1))}>This year</button>
    </div>
    <div className="form-grid">
     <div className="field"><label htmlFor="report-from">From date</label><input id="report-from" type="date" value={from} max={to||undefined} onChange={event=>{setDay('');setFrom(event.target.value);}}/></div>
     <div className="field"><label htmlFor="report-to">To date</label><input id="report-to" type="date" value={to} min={from||undefined} onChange={event=>{setDay('');setTo(event.target.value);}}/></div>
    </div>
    <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}>
     <span className="small muted">{filtered?`Showing ${matches.length} of ${documents.length} reports${day?` from ${nice(day)}`:from||to?` ${from?`from ${nice(from)} `:''}${to?`to ${nice(to)}`:''}`:''}.`:`${documents.length} report${documents.length===1?'':'s'} in total.`}</span>
     {filtered&&<button type="button" style={chip} onClick={clear}><X size={12} style={{verticalAlign:'middle'}}/> Clear filters</button>}
    </div>
   </div>
  </div>

  {documents.length===0&&<div className="record-preview"><p>No uploaded reports are available in the shared record.</p></div>}
  {documents.length>0&&matches.length===0&&<div className="record-preview"><p>No report matches these filters.</p></div>}
  {matches.length>0&&<div style={{display:'flex',gap:16,flexWrap:'wrap',alignItems:'flex-start'}}>
   <div style={{flex:'1 1 240px',maxWidth:340,display:'grid',gap:8}}>
    {matches.map(doc=><button type="button" key={doc.id} onClick={()=>setOpenId(doc.id)} aria-pressed={current?.id===doc.id} className="list-row" style={{textAlign:'left',cursor:'pointer',width:'100%',border:current?.id===doc.id?'1px solid #3877aa':'1px solid rgba(128,128,128,.2)',borderRadius:12,padding:10,background:current?.id===doc.id?'rgba(56,119,170,.08)':'transparent'}}>
     <div className="row-icon"><FileText size={16}/></div>
     <div className="row-main"><div className="row-title" style={{overflowWrap:'anywhere'}}>{doc.title}</div><div className="row-sub">{doc.date?nice(dayOf(doc.date)):'Date not provided'} · {doc.mimeType}</div></div>
    </button>)}
   </div>
   <div style={{flex:'3 1 360px',minWidth:0}}>
    {current&&<>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,marginBottom:8,flexWrap:'wrap'}}>
      <strong style={{overflowWrap:'anywhere'}}>{current.title}</strong>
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
