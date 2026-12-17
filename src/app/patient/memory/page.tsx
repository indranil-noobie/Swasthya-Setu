'use client';
import {useCallback,useEffect,useState} from 'react';

type Item={id:number;text:string;said_at?:string|null;learned_at?:string|null};
const question='What should I tell my doctor at my next visit? Include symptoms, medicines, changes and open follow-ups.';

async function call(url:string,init?:RequestInit){
 const response=await fetch(url,{cache:'no-store',...init});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||'Something went wrong.');
 return data;
}

const listStyle:React.CSSProperties={listStyle:'none',margin:0,padding:0,display:'grid',gap:10};
const rowStyle:React.CSSProperties={display:'flex',gap:12,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',padding:'12px 14px',borderRadius:14,background:'rgba(255,255,255,.7)'};
const textStyle:React.CSSProperties={flex:'1 1 240px',minWidth:0,overflowWrap:'anywhere',lineHeight:1.55};
const buttonsStyle:React.CSSProperties={display:'flex',gap:8,flexWrap:'wrap',flex:'0 0 auto'};

export default function CareMemory(){
 const [items,setItems]=useState<Item[]>([]);
 const [text,setText]=useState('');
 const [brief,setBrief]=useState<{answer:string;memories:Item[]}|null>(null);
 const [busy,setBusy]=useState('');
 const [error,setError]=useState('');

 const load=useCallback(()=>call('/api/patient/memory').then(d=>setItems(d.memories)).catch(e=>setError(e.message)),[]);
 useEffect(()=>{load();},[load]);

 async function run(label:string,task:()=>Promise<void>){
  setBusy(label);setError('');
  try{await task();}catch(e){setError((e as Error).message);}
  setBusy('');
 }
 const save=()=>run('save',async()=>{
  await call('/api/patient/memory',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})});
  setText('');setBrief(null);await load();
 });
 const change=(url:string,init:RequestInit)=>run('change',async()=>{await call(url,init);setBrief(null);await load();});
 const correct=(m:Item)=>{const next=window.prompt('Correct this memory',m.text)?.trim();if(next&&next!==m.text)change('/api/patient/memory',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:m.id,text:next})});};
 const remove=(m:Item)=>{if(window.confirm('Remove this memory?'))change(`/api/patient/memory?id=${m.id}`,{method:'DELETE'});};
 const prepare=()=>run('brief',async()=>setBrief(await call(`/api/patient/memory?q=${encodeURIComponent(question)}`)));
 const dateOf=(m:Item)=>(m.said_at||m.learned_at||'').slice(0,10);

 return <div className="page memory-page">
  <h1>Care memory</h1>
  <p>Note things as they happen. Before your next visit, get them back in one place.</p>
  {error&&<p role="alert" className="memory-error">{error}</p>}
  <section className="record-preview" style={{display:'grid',gap:10,marginBottom:14}}>
   <h2 style={{margin:0}}>{items.length?'Add an update':'Save your first note'}</h2>
   <textarea rows={3} style={{width:'100%',boxSizing:'border-box'}} value={text} onChange={e=>setText(e.target.value)} placeholder="Example: I feel dizzy in the mornings since starting the new tablet."/>
   <div><button onClick={save} disabled={!!busy||!text.trim()}>{busy==='save'?'Saving…':'Save to memory'}</button></div>
  </section>
  <section className="record-preview" style={{display:'grid',gap:10,marginBottom:14}}>
   <h2 style={{margin:0}}>Prepare for my visit</h2>
   <div><button onClick={prepare} disabled={!!busy}>{busy==='brief'?'Retrieving…':'Retrieve my visit summary'}</button></div>
   {brief&&<><p style={{margin:0,lineHeight:1.6}}>{brief.answer}</p>{brief.memories.length>0&&<><h3 style={{margin:'6px 0 0'}}>Based on</h3><ul style={listStyle}>{brief.memories.map(m=><li key={m.id} style={rowStyle}><span style={textStyle}>{m.text}<small style={{marginLeft:6,opacity:.75}}>· {dateOf(m)}</small></span></li>)}</ul></>}</>}
  </section>
  <section className="record-preview" style={{display:'grid',gap:10}}>
   <h2 style={{margin:0}}>Remembered so far</h2>
   {items.length?<ul style={listStyle}>{items.map(m=><li key={m.id} style={rowStyle}>
    <span style={textStyle}>{m.text}<small style={{marginLeft:6,opacity:.75}}>· {dateOf(m)}</small></span>
    <span style={buttonsStyle}><button onClick={()=>correct(m)} disabled={!!busy}>Correct</button><button onClick={()=>remove(m)} disabled={!!busy}>Remove</button></span>
   </li>)}</ul>:<p style={{margin:0}}>Nothing saved yet.</p>}
  </section>
 </div>;
}
