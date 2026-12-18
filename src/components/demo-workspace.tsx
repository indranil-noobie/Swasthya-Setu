'use client';
import Link from 'next/link';
import {useMemo,useState} from 'react';
import {Activity,Brain,CircleAlert,CheckCircle2,ClipboardList,FileText,HeartPulse,Home,Pill,QrCode,Search,ShieldCheck,Trash2,Users} from 'lucide-react';
import '@/app/demo/demo.css';
import {DEMO_DATE_LABEL,checkOptions,demoActiveMedicines,demoAllergies,demoDoctor,demoMemory,demoPatient,demoReports,demoStoppedMedicines,demoTimeline,runCheck} from '@/lib/demo-data';

type Tab={id:string;label:string;icon:any};

function Frame({role,other,tabs,tab,setTab,children}:{role:'patient'|'doctor';other:{href:string;label:string};tabs:Tab[];tab:string;setTab:(id:string)=>void;children:React.ReactNode}){
 return <div className="dm">
  <header className="dm-top">
   <div className="dm-brand"><span className="logo"><HeartPulse size={17}/></span>Swasthya Setu <span className="dm-pill">Demo {role}</span></div>
   <nav className="dm-links"><Link href="/">Back to home</Link><Link href={other.href}>{other.label}</Link></nav>
  </header>
  <div className="dm-wrap">
   <div className="dm-banner"><ShieldCheck size={17} style={{flex:'0 0 auto',marginTop:2}}/><span>This is a demo with made-up data. No real person is shown, nothing is saved, and no sign-in is needed. The demo date is {DEMO_DATE_LABEL}.</span></div>
   <div className="dm-tabs" role="tablist">{tabs.map(item=><button key={item.id} role="tab" aria-selected={tab===item.id} className="dm-tab" onClick={()=>setTab(item.id)}><item.icon size={15}/>{item.label}</button>)}</div>
   {children}
  </div>
 </div>;
}

const flagTone=(flag:string)=>flag==='normal'?'green':'warn';

function Timeline(){
 return <div className="dm-card"><h2>Medical history</h2><div className="dm-tl">{demoTimeline.map(item=><div key={item.date+item.title}><b>{item.title}</b><div className="dm-muted">{item.date} · {item.place}</div><div style={{fontSize:14,marginTop:3}}>{item.note}</div></div>)}</div></div>;
}
function Medicines(){
 return <div className="dm-grid">
  <div className="dm-card"><h2>Active medicines</h2>{demoActiveMedicines.map(item=><div className="dm-row" key={item.name}><div><b>{item.name}</b><div className="dm-muted">{item.frequency} · since {item.since}</div><div className="dm-muted">{item.place}</div></div><span className="dm-tag green">Active</span></div>)}</div>
  <div className="dm-card"><h2>Stopped medicines</h2>{demoStoppedMedicines.map(item=><div className="dm-row" key={item.name}><div><b>{item.name}</b><div className="dm-muted">Stopped {item.stopped}</div><div className="dm-muted">Reason: {item.reason}</div></div><span className="dm-tag warn">{item.category}</span></div>)}</div>
 </div>;
}
function Reports(){
 const [query,setQuery]=useState('');
 const [openId,setOpenId]=useState(demoReports[0].id);
 const list=useMemo(()=>demoReports.filter(item=>`${item.title} ${item.date} ${item.place}`.toLowerCase().includes(query.trim().toLowerCase())),[query]);
 const current=list.find(item=>item.id===openId)??list[0];
 return <div className="dm-card"><h2>Reports</h2>
  <div style={{position:'relative',marginBottom:12}}><Search size={15} style={{position:'absolute',left:12,top:13,opacity:.5}}/><input className="dm-input" style={{paddingLeft:36}} type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search reports by name, date or hospital" aria-label="Search reports"/></div>
  {list.length===0&&<p className="dm-muted">No report matches “{query}”.</p>}
  {list.length>0&&<div style={{display:'flex',gap:16,flexWrap:'wrap'}}>
   <div style={{flex:'1 1 220px',display:'grid',gap:8,alignContent:'start'}}>{list.map(item=><button key={item.id} className="dm-tab" style={{borderRadius:12,textAlign:'left',justifyContent:'flex-start'}} aria-selected={current?.id===item.id} onClick={()=>setOpenId(item.id)}><FileText size={15}/><span><b style={{display:'block',fontWeight:600}}>{item.title}</b><span style={{fontSize:12,opacity:.8}}>{item.date}</span></span></button>)}</div>
   {current&&<div style={{flex:'3 1 340px'}}><b>{current.title}</b><div className="dm-muted">{current.date} · {current.place}</div>
    <table className="dm-table"><thead><tr><th>Test</th><th>Value</th><th>Printed range</th><th>Flag</th></tr></thead><tbody>{current.rows.map(row=><tr key={row.test}><td>{row.test}</td><td>{row.value}</td><td>{row.range}</td><td><span className={`dm-tag ${flagTone(row.flag)}`}>{row.flag}</span></td></tr>)}</tbody></table>
    <p className="dm-muted">In the real app this area shows the uploaded PDF or photo. Here it is a made-up result.</p></div>}
  </div>}
 </div>;
}

export function DemoPatient(){
 const [tab,setTab]=useState('home');
 const tabs:Tab[]=[{id:'home',label:'Home',icon:Home},{id:'history',label:'Medical history',icon:Activity},{id:'medicines',label:'Medicines',icon:Pill},{id:'reports',label:'Reports',icon:FileText},{id:'share',label:'Share pass',icon:QrCode},{id:'memory',label:'Care memory',icon:Brain}];
 return <Frame role="patient" other={{href:'/demo/doctor',label:'Open the demo doctor'}} tabs={tabs} tab={tab} setTab={setTab}>
  {tab==='home'&&<>
   <div className="dm-card"><h2>Welcome, {demoPatient.name}</h2><p className="dm-muted">{demoPatient.age} years · {demoPatient.city} · Blood group {demoPatient.blood} · Patient ID {demoPatient.id}</p>
    {demoAllergies.map(item=><div className="dm-alert red" key={item.substance}><CircleAlert size={18} style={{flex:'0 0 auto'}}/><div><b>Allergy: {item.substance}</b><div>{item.reaction}, noted {item.noted} at {item.source}.</div></div></div>)}</div>
   <div className="dm-grid">
    <div className="dm-card"><h2>{demoActiveMedicines.length} active medicines</h2><p className="dm-muted">{demoActiveMedicines.map(item=>item.name).join(', ')}</p><button className="dm-btn sec" onClick={()=>setTab('medicines')}>See medicines</button></div>
    <div className="dm-card"><h2>{demoReports.length} reports</h2><p className="dm-muted">Latest: {demoReports[0].title}, {demoReports[0].date}.</p><button className="dm-btn sec" onClick={()=>setTab('reports')}>See reports</button></div>
    <div className="dm-card"><h2>Share with a doctor</h2><p className="dm-muted">Create a short-lived pass. The demo doctor can only see Rina.</p><button className="dm-btn" onClick={()=>setTab('share')}>Open share pass</button></div>
   </div></>}
  {tab==='history'&&<Timeline/>}
  {tab==='medicines'&&<Medicines/>}
  {tab==='reports'&&<Reports/>}
  {tab==='share'&&<div className="dm-card"><h2>Sharing pass</h2><p className="dm-muted">Give this code to your doctor. It expires on its own, and you can revoke an unused one at any time.</p><div className="dm-code">DEMO-4821</div><p className="dm-muted">Valid for 24 hours in this demo. This code is not real.</p><Link className="dm-btn" style={{display:'inline-block',textDecoration:'none',color:'#fff'}} href="/demo/doctor">Open the demo doctor</Link></div>}
  {tab==='memory'&&<div className="dm-card"><h2>Care memory</h2><p className="dm-muted">What Swasthya Setu remembers about Rina, in plain words. In the real app it is stored with Geniffy and she can correct or delete any line.</p>{demoMemory.map(line=><div className="dm-row" key={line}><span>{line}</span></div>)}<button className="dm-btn sec" disabled title="Not available in the demo" style={{marginTop:12}}><Trash2 size={14} style={{verticalAlign:'-2px'}}/> Forget me (disabled in the demo)</button></div>}
 </Frame>;
}

export function DemoDoctor(){
 const [tab,setTab]=useState('patients');
 const [check,setCheck]=useState('');
 const results=check?runCheck(check):[];
 const tabs:Tab[]=[{id:'patients',label:'Patients',icon:Users},{id:'briefing',label:'Briefing',icon:Brain},{id:'timeline',label:'Timeline',icon:ClipboardList},{id:'medicines',label:'Medicines',icon:Pill},{id:'reports',label:'Reports',icon:FileText},{id:'check',label:'Check a prescription',icon:ShieldCheck}];
 return <Frame role="doctor" other={{href:'/demo/patient',label:'Open the demo patient'}} tabs={tabs} tab={tab} setTab={setTab}>
  {tab==='patients'&&<div className="dm-card"><h2>{demoDoctor.name} · {demoDoctor.speciality}</h2><p className="dm-muted">You can see only patients who have shared their record with you. In this demo that is exactly one patient.</p>
   <div className="dm-row"><div><b>{demoPatient.name}</b><div className="dm-muted">{demoPatient.age} years · {demoPatient.city} · {demoPatient.id}</div></div><div style={{display:'flex',gap:10,alignItems:'center'}}><span className="dm-tag green"><CheckCircle2 size={11} style={{verticalAlign:'-1px'}}/> Access shared</span><button className="dm-btn" onClick={()=>setTab('briefing')}>Open record</button></div></div></div>}
  {tab==='briefing'&&<>
   <div className="dm-card"><h2>Since the last visit</h2><p className="dm-muted">A short briefing from {demoPatient.name}’s own memory. The last visit was 29 Jul 2026.</p>{demoMemory.map(line=><div className="dm-row" key={line}><span>{line}</span></div>)}</div>
   <div className="dm-card"><h2>Alerts to know before prescribing</h2>
    {demoAllergies.map(item=><div className="dm-alert red" key={item.substance}><CircleAlert size={18} style={{flex:'0 0 auto'}}/><div><b>Allergy: {item.substance}</b><div>{item.reaction}, noted {item.noted}.</div></div></div>)}
    {demoStoppedMedicines.map(item=><div className="dm-alert warn" key={item.name}><CircleAlert size={18} style={{flex:'0 0 auto'}}/><div><b>Stopped: {item.name}</b><div>{item.reason}, on {item.stopped}.</div></div></div>)}</div></>}
  {tab==='timeline'&&<Timeline/>}
  {tab==='medicines'&&<Medicines/>}
  {tab==='reports'&&<Reports/>}
  {tab==='check'&&<div className="dm-card"><h2>Check a prescription or test</h2><p className="dm-muted">Pick something you are about to order. The demo checks it against Rina’s shared record.</p>
   <label htmlFor="dm-check" className="dm-muted">Medicine or test</label>
   <select id="dm-check" className="dm-input" value={check} onChange={event=>setCheck(event.target.value)}><option value="">Choose one</option>{['Medicine','Test'].map(group=><optgroup key={group} label={group}>{checkOptions.filter(item=>item.group===group).map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</optgroup>)}</select>
   {results.map(item=><div key={item.title} className={`dm-alert ${item.tone}`}>{item.tone==='green'?<CheckCircle2 size={18} style={{flex:'0 0 auto'}}/>:<CircleAlert size={18} style={{flex:'0 0 auto'}}/>}<div><b>{item.title}</b><div>{item.detail}</div></div></div>)}</div>}
 </Frame>;
}
