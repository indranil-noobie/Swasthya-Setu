// Demo mode. When the ss_demo cookie is set, the real pages run on built-in synthetic data:
// browser calls to /api/* (and the one share-pass database call) are answered here and never reach the server.
// Nothing is saved anywhere except in this tab's memory. Reloading resets it.
export type DemoRole='patient'|'doctor';
const COOKIE='ss_demo';

export function demoRole():DemoRole|null{
 if(typeof document==='undefined')return null;
 const match=document.cookie.match(/(?:^|; )ss_demo=(patient|doctor)(?:;|$)/);
 return match?(match[1] as DemoRole):null;
}
export function startDemo(role:DemoRole){
 document.cookie=`${COOKIE}=${role}; path=/; SameSite=Lax`;
 window.location.replace(role==='doctor'?'/doctor/dashboard':'/patient/dashboard');
}
export function exitDemo(){
 document.cookie=`${COOKIE}=; path=/; max-age=0`;
 window.location.assign('/');
}

const PID='demo0001-0000-4000-8000-000000000001';
const today=()=>new Date().toISOString().slice(0,10);
const json=(data:any,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
const notAvailable=()=>json({error:'This part is not available in the demo.'},403);

type Med={id:string;name:string;dose:string;frequency:string;duration:string;date:string;status:'active'|'stopped';stopReason:string|null;stopCategory:string|null;stoppedAt:string|null;ingredients:string[]};
let meds:Med[]=[
 {id:'m1',name:'Metformin',dose:'500 mg',frequency:'Twice daily',duration:'Ongoing',date:'2025-11-02',status:'active',stopReason:null,stopCategory:null,stoppedAt:null,ingredients:['metformin']},
 {id:'m2',name:'Amlodipine',dose:'5 mg',frequency:'Once daily',duration:'Ongoing',date:'2026-02-10',status:'active',stopReason:null,stopCategory:null,stoppedAt:null,ingredients:['amlodipine']},
 {id:'m3',name:'Atorvastatin',dose:'10 mg',frequency:'At night',duration:'Ongoing',date:'2026-02-10',status:'active',stopReason:null,stopCategory:null,stoppedAt:null,ingredients:['atorvastatin']},
 {id:'m4',name:'Diclofenac',dose:'50 mg',frequency:'Twice daily',duration:'5 days',date:'2026-04-30',status:'stopped',stopReason:'Stomach pain after taking it',stopCategory:'side_effect',stoppedAt:'2026-05-04',ingredients:['diclofenac']},
];
let extraRecords:any[]=[];
// Visits the demo doctor saves from the consultation page (kept only in this tab).
type SavedVisit={visit:{id:string;occurred_at:string;reason:string;institution:string;follow_up:string|null;source_status:string};diagnosis:string|null;medicine:Med|null;investigation:string|null};
let saved:SavedVisit[]=[];
type Doc={id:string;title:string;date:string;mimeType:string;status:string;url?:string;place?:string;rows?:string[][]};
let docs:Doc[]=[
 {id:'d1',title:'Blood test (CBC, creatinine)',date:'2026-07-29',mimeType:'image/svg+xml',status:'clinician_confirmed',place:'Apollo Gleneagles Hospitals, Kolkata',rows:[['Haemoglobin','11.8 g/dL','12.0 to 15.5','LOW'],['White cell count','7,200 /uL','4,000 to 11,000','normal'],['Creatinine','1.1 mg/dL','0.6 to 1.1','normal']]},
 {id:'d2',title:'HbA1c',date:'2026-05-19',mimeType:'image/svg+xml',status:'clinician_confirmed',place:'SSKM Hospital (IPGMER), Kolkata',rows:[['HbA1c','7.9 %','4.0 to 5.6','HIGH']]},
];
let memories:{id:number;text:string;said_at:string}[]=[
 {id:1,text:'Allergic to penicillin. Skin rash, noted March 2024.',said_at:'2024-03-12'},
 {id:2,text:'Stopped Diclofenac on 4 May 2026 because of stomach pain.',said_at:'2026-05-04'},
 {id:3,text:'HbA1c was 7.9 % on 19 May 2026.',said_at:'2026-05-19'},
 {id:4,text:'Haemoglobin was slightly low on 29 Jul 2026.',said_at:'2026-07-29'},
 {id:5,text:'Takes Metformin, Amlodipine and Atorvastatin. No new medicines since 10 Feb 2026.',said_at:'2026-07-29'},
];
let prefs:any={phone:'',location:'Chinsurah, Hooghly',language:'en'};
let profile:any={name:'Rina Das',bloodGroup:'B+',dateOfBirth:'1968-04-14'};
let counter=100;

const esc=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;');
function docUrl(doc:Doc){
 if(doc.url)return doc.url;
 const rows=doc.rows??[];
 const lines=rows.map((row,i)=>`<text x="30" y="${170+i*36}" font-size="16" fill="#172f45">${esc(row[0])}</text><text x="290" y="${170+i*36}" font-size="16" fill="#172f45">${esc(row[1])}</text><text x="450" y="${170+i*36}" font-size="16" fill="#6b8196">${esc(row[2])}</text><text x="640" y="${170+i*36}" font-size="16" font-weight="700" fill="${row[3]==='normal'?'#1f7a45':'#b4541d'}">${esc(row[3])}</text>`).join('');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="760" height="${230+rows.length*36}" font-family="Arial,sans-serif"><rect width="100%" height="100%" fill="#ffffff"/><text x="30" y="46" font-size="22" font-weight="700" fill="#2b6290">${esc(doc.place??'Hospital')}</text><text x="30" y="78" font-size="17" fill="#172f45">${esc(doc.title)} · ${esc(doc.date)}</text><text x="30" y="104" font-size="14" fill="#b4541d">SAMPLE REPORT · made-up data for the demo</text><text x="30" y="145" font-size="14" fill="#6b8196">Test</text><text x="290" y="145" font-size="14" fill="#6b8196">Result</text><text x="450" y="145" font-size="14" fill="#6b8196">Printed range</text><text x="640" y="145" font-size="14" fill="#6b8196">Flag</text>${lines}</svg>`;
 doc.url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 return doc.url;
}

function recordList(){
 const out:any[]=[
  ...meds.map(m=>({id:m.id,kind:'Prescription',title:m.name,hospital:'Medication record',date:m.date,diagnosis:m.name,details:`${m.dose} · ${m.frequency}`,status:'confirmed'})),
  {id:'a1',kind:'Allergy',title:'Penicillin allergy',hospital:'Patient record',date:'2024-03-12',diagnosis:'Penicillin',details:'Skin rash',status:'confirmed'},
  {id:'i1',kind:'Investigation',title:'HbA1c',hospital:'Medical record',date:'2026-05-19',diagnosis:'Investigation',details:'{"notes":"7.9 %"}',status:'confirmed'},
  {id:'i2',kind:'Investigation',title:'Blood test (CBC, creatinine)',hospital:'Medical record',date:'2026-07-29',diagnosis:'Investigation',details:'{"notes":"Haemoglobin 11.8 g/dL"}',status:'confirmed'},
  {id:'v1',kind:'Visit',title:'Blood test review',hospital:'Apollo Gleneagles Hospitals',date:'2026-07-29',diagnosis:'Visit',details:'',status:'confirmed'},
  {id:'v2',kind:'Visit',title:'Stomach pain, Diclofenac stopped',hospital:'SSKM Hospital (IPGMER)',date:'2026-05-04',diagnosis:'Visit',details:'',status:'confirmed'},
  {id:'v3',kind:'Visit',title:'Blood pressure review',hospital:'Burdwan Medical College and Hospital',date:'2026-02-10',diagnosis:'Visit',details:'',status:'confirmed'},
  {id:'g1',kind:'Diagnosis',title:'Type 2 diabetes',hospital:'Clinical record',date:'2025-11-02',diagnosis:'Type 2 diabetes',details:'Diagnosis',status:'confirmed'},
  ...docs.map(d=>({id:d.id,kind:'Report',title:d.title,hospital:'Uploaded document',date:d.date,diagnosis:'Medical document',details:d.mimeType,status:d.status==='clinician_confirmed'?'confirmed':'reported'})),
  ...saved.map(s=>({id:s.visit.id,kind:'Visit',title:s.visit.reason,hospital:s.visit.institution,date:s.visit.occurred_at.slice(0,10),diagnosis:'Visit',details:s.visit.follow_up||'',status:'confirmed'})),
  ...saved.filter(s=>s.diagnosis).map(s=>({id:`${s.visit.id}-g`,kind:'Diagnosis',title:s.diagnosis,hospital:s.visit.institution,date:s.visit.occurred_at.slice(0,10),diagnosis:s.diagnosis,details:'Diagnosis',status:'confirmed'})),
  ...saved.filter(s=>s.investigation).map(s=>({id:`${s.visit.id}-i`,kind:'Investigation',title:s.investigation,hospital:s.visit.institution,date:s.visit.occurred_at.slice(0,10),diagnosis:'Investigation',details:'',status:'confirmed'})),
  ...extraRecords,
 ];
 return out.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}
const medList=()=>meds.map(m=>({id:m.id,name:m.name,dose:m.dose,frequency:m.frequency,duration:m.duration,prescribedBy:'Your care record',date:m.date,status:m.status,ingredients:m.ingredients,stopReason:m.stopReason,stopCategory:m.stopCategory,stoppedAt:m.stoppedAt}));

function safetyAlerts(name:string){
 const n=name.toLowerCase();const out:any[]=[];
 if(/amox|augmentin|penicillin|ampicillin|mox|novamox/.test(n))out.push({alert_type:'allergy_class',severity:'high',drug:name,detail:'This is in the penicillin family. Rina had a skin rash with penicillin in March 2024.'});
 if(/diclofenac|voveran/.test(n))out.push({alert_type:'failed_before',severity:'medium',drug:name,detail:'Diclofenac was stopped on 4 May 2026 because of stomach pain.'});
 if(/metformin|glycomet/.test(n))out.push({alert_type:'duplicate_therapy',severity:'low',drug:name,detail:'Metformin 500 mg twice daily is already active.'});
 return out;
}

function doctorDetail(){
 return{
  patient:{id:PID,name:profile.name,dateOfBirth:profile.dateOfBirth,bloodGroup:profile.bloodGroup,canWrite:true},
  visits:[
   ...saved.map(s=>s.visit),
   {id:'v1',occurred_at:'2026-07-29T12:00:00Z',reason:'Blood test review',institution:'Apollo Gleneagles Hospitals',follow_up:'Repeat haemoglobin in 3 months',source_status:'clinician_confirmed'},
   {id:'v2',occurred_at:'2026-05-04T12:00:00Z',reason:'Stomach pain, Diclofenac stopped',institution:'SSKM Hospital (IPGMER)',follow_up:null,source_status:'clinician_confirmed'},
   {id:'v3',occurred_at:'2026-02-10T12:00:00Z',reason:'Blood pressure review',institution:'Burdwan Medical College and Hospital',follow_up:null,source_status:'clinician_confirmed'},
  ],
  diagnoses:[
   ...saved.filter(s=>s.diagnosis).map(s=>({id:`${s.visit.id}-g`,diagnosed_at:s.visit.occurred_at,name:s.diagnosis,source_status:'clinician_confirmed'})),
   {id:'g1',diagnosed_at:'2025-11-02T12:00:00Z',name:'Type 2 diabetes',source_status:'clinician_confirmed'},
  ],
  allergies:[{id:'a1',substance:'Penicillin',reaction:'Skin rash',source_status:'clinician_confirmed',created_at:'2024-03-12T12:00:00Z'}],
  medications:meds.map(m=>({id:m.id,name:m.name,dosage:m.dose,strength:null,frequency:m.frequency,status:m.status,started_at:m.date,created_at:`${m.date}T12:00:00Z`,source_status:'clinician_confirmed'})),
  investigations:[
   ...saved.filter(s=>s.investigation).map(s=>({id:`${s.visit.id}-i`,test_name:s.investigation,performed_at:s.visit.occurred_at,result:{},source_status:'clinician_confirmed'})),
   {id:'i1',test_name:'HbA1c',performed_at:'2026-05-19T12:00:00Z',result:{notes:'7.9 %'},source_status:'clinician_confirmed'},
   {id:'i2',test_name:'Blood test (CBC, creatinine)',performed_at:'2026-07-29T12:00:00Z',result:{notes:'Haemoglobin 11.8 g/dL'},source_status:'clinician_confirmed'},
  ],
  documents:docs.map(d=>({id:d.id,title:d.title,date:d.date,mimeType:d.mimeType,sourceStatus:d.status,url:docUrl(d)})),
 };
}

async function readBody(body:any):Promise<any>{
 if(!body)return {};
 if(typeof body==='string'){try{return JSON.parse(body);}catch{return {};}}
 return body;
}

async function respond(role:DemoRole,url:URL,method:string,rawBody:any):Promise<Response>{
 const path=url.pathname;
 const body=await readBody(rawBody);
 if(path==='/api/account/profile')return json({name:role==='doctor'?'Dr. Demo':profile.name});

 // Patient side
 if(path==='/api/patient/profile'){
  if(method==='GET')return json({profile:{id:'demo-patient',name:profile.name,email:'rina.demo@example.com',role:'patient',preferences:prefs,patientId:PID,dateOfBirth:profile.dateOfBirth,bloodGroup:profile.bloodGroup}});
  if(method==='PATCH'){profile={name:body.name||profile.name,bloodGroup:body.bloodGroup??profile.bloodGroup,dateOfBirth:body.dateOfBirth||profile.dateOfBirth};prefs={phone:body.phone??'',location:body.location??'',language:body.language==='bn'?'bn':'en'};return json({ok:true});}
 }
 if(path==='/api/patient/records'){
  if(method==='GET')return json({records:recordList()});
  if(method==='POST'){const record={id:`x${++counter}`,kind:body.kind,title:body.title,hospital:body.hospital||'Patient reported',date:body.date||today(),diagnosis:body.title,details:body.details||'',status:'reported'};extraRecords=[record,...extraRecords];return json({record},201);}
 }
 if(path==='/api/patient/medicines'){
  if(method==='GET')return json({medicines:medList()});
  if(method==='POST'){
   const name=String(body.name||'').trim();
   if(name.length<2||!body.dose||!body.frequency)return json({error:'Medicine name, dose, and frequency are required.'},400);
   const med:Med={id:`m${++counter}`,name,dose:String(body.dose),frequency:String(body.frequency),duration:String(body.duration||''),date:today(),status:'active',stopReason:null,stopCategory:null,stoppedAt:null,ingredients:[name.toLowerCase()]};
   const alerts=safetyAlerts(name);meds=[med,...meds];
   return json({medicine:{id:med.id,name:med.name,dose:med.dose,frequency:med.frequency,prescribedBy:'Patient reported',date:med.date,status:'active'},alerts},201);
  }
  if(method==='PATCH'){
   const med=meds.find(item=>item.id===body.id&&item.status==='active');
   if(!med)return json({error:'This medicine is no longer active or could not be found.'},404);
   if(body.status==='stopped'){med.status='stopped';med.stopReason=body.stopReason||null;med.stopCategory=body.stopCategory||'other';med.stoppedAt=today();}
   else{if(body.dose)med.dose=String(body.dose);if(body.frequency)med.frequency=String(body.frequency);}
   return json({ok:true,medicineId:med.id});
  }
 }
 if(path==='/api/patient/documents'){
  if(method==='GET')return json({documents:docs.map(d=>({id:d.id,title:d.title,date:d.date,mimeType:d.mimeType,status:d.status,url:docUrl(d)}))});
  if(method==='POST'&&body instanceof FormData){
   const file=body.get('file');const title=String(body.get('title')||'Report');const date=String(body.get('date')||today());
   if(!(file instanceof File))return json({error:'Choose a non-empty document to upload.'},400);
   const doc:Doc={id:`d${++counter}`,title,date,mimeType:file.type,status:'patient_reported',url:URL.createObjectURL(file)};docs=[doc,...docs];
   return json({document:{id:doc.id,title,date,mimeType:file.type}},201);
  }
 }
 if(path==='/api/patient/share'){
  if(method==='GET')return json({passes:[]});
  if(method==='DELETE')return json({ok:true});
 }
 if(path==='/api/patient/memory'){
  if(method==='GET'){
   if(url.searchParams.get('q'))return json({answer:'Tell your doctor about: the penicillin allergy, that Diclofenac was stopped for stomach pain, the HbA1c of 7.9 %, and the slightly low haemoglobin from 29 Jul 2026. You take Metformin, Amlodipine and Atorvastatin.',memories:memories.slice(0,4)});
   return json({memories});
  }
  if(method==='POST'){memories=[{id:++counter,text:String(body.text||''),said_at:today()},...memories];return json({ok:true},201);}
  if(method==='PATCH'){memories=memories.map(item=>item.id===body.id?{...item,text:String(body.text||item.text)}:item);return json({ok:true});}
  if(method==='DELETE'){const id=Number(url.searchParams.get('id'));memories=memories.filter(item=>item.id!==id);return json({ok:true});}
 }

 // Doctor side: exactly one patient
 if(path==='/api/doctor/patients'&&method==='GET')return json({patients:[{id:PID,name:profile.name,dateOfBirth:profile.dateOfBirth,bloodGroup:profile.bloodGroup,canWrite:true,latestVisit:saved.length?{occurred_at:saved[0].visit.occurred_at,institution:saved[0].visit.institution,reason:saved[0].visit.reason}:{occurred_at:'2026-07-29T12:00:00Z',institution:'Apollo Gleneagles Hospitals',reason:'Blood test review'}}]});
 const memoryMatch=path.match(/^\/api\/doctor\/patients\/([^/]+)\/memory$/);
 if(memoryMatch&&method==='GET')return json({summary:memories.map(item=>item.text).join('\n')});
 const detailMatch=path.match(/^\/api\/doctor\/patients\/([^/]+)$/);
 if(detailMatch&&method==='GET')return detailMatch[1]===PID?json(doctorDetail()):json({error:'Report not found or the patient has not authorized access.'},404);
 if(path==='/api/doctor/briefing'&&method==='POST'){
  const ingredients:string[]=Array.isArray(body.candidateIngredients)?body.candidateIngredients:[];
  const conflict=ingredients.some(item=>/penicillin|amoxicillin|ampicillin|clavulan/i.test(item));
  const active=meds.filter(item=>item.status==='active').map(item=>`${item.name} ${item.dose}, ${item.frequency}`).join('; ');
  const stopped=meds.filter(item=>item.status==='stopped').map(item=>`${item.name} (${item.stopReason||'stopped'}, ${item.stoppedAt})`).join('; ');
  const text=`Consultation briefing for ${profile.name}\nReason: ${body.reason}\n\nAllergies: Penicillin, skin rash (noted 12 Mar 2024, Howrah District Hospital)\nCurrent medicines: ${active||'none'}\nStopped before: ${stopped||'none'}\nRecent investigations: HbA1c 7.9 % (19 May 2026, SSKM Hospital); Blood test, haemoglobin 11.8 g/dL (29 Jul 2026, Apollo Gleneagles Hospitals)\n\nSynthetic demo data.`;
  return json({briefing:text,allergyConflict:conflict});
 }

 // Safety checks used by the voice-to-prescription card
 if(path==='/api/doctor/checks'&&method==='POST'){
  const drugs:string[]=Array.isArray(body.drugs)?body.drugs.map(String):[];
  const tests:string[]=Array.isArray(body.tests)?body.tests.map(String):[];
  const alerts=drugs.flatMap(name=>safetyAlerts(name));
  const repeats=tests.filter(test=>/hba1c|cbc|blood/i.test(test)).map(test=>{
   const last=/hba1c/i.test(test)?'2026-05-19':'2026-07-29';
   const days=Math.floor((Date.now()-new Date(`${last}T12:00:00`).getTime())/86400000);
   return{test,lastPerformed:last,daysSince:days,windowDays:30,hospital:last==='2026-05-19'?'SSKM Hospital (IPGMER)':'Apollo Gleneagles Hospitals'};
  }).filter(item=>item.daysSince<=item.windowDays);
  return json({alerts,repeats,checksAvailable:true,disclaimer:'Rule-based checks on recorded data. A clinician must review every alert.'});
 }

 // Save a consultation (kept only in this tab)
 if(path==='/api/doctor/consultations'&&method==='POST'){
  const reason=String(body.reason||'').trim();
  if(body.patientId!==PID||reason.length<3)return json({error:'Choose an authorized patient and enter the consultation reason.'},400);
  const medicine=String(body.medicine||'').trim();
  if(medicine&&(!body.dosage||!body.frequency))return json({error:'Enter the dose and frequency for the medicine.'},400);
  const ingredients:string[]=Array.isArray(body.ingredients)?body.ingredients.map(String):[];
  if(ingredients.some(item=>/penicillin|amoxicillin|ampicillin|clavulan/i.test(item))&&body.allergyReviewed!==true)return json({error:'Potential allergy conflict. Verify ingredients and confirm review before saving.'},403);
  const id=`dv${++counter}`;
  const entry:SavedVisit={visit:{id,occurred_at:new Date().toISOString(),reason,institution:'Demo clinic',follow_up:String(body.followUp||'').trim()||null,source_status:'clinician_confirmed'},diagnosis:String(body.diagnosis||'').trim()||null,medicine:null,investigation:String(body.investigation||'').trim()||null};
  if(medicine){
   const med:Med={id:`m${++counter}`,name:medicine,dose:String(body.dosage),frequency:String(body.frequency),duration:String(body.duration||''),date:today(),status:'active',stopReason:null,stopCategory:null,stoppedAt:null,ingredients};
   meds=[med,...meds];entry.medicine=med;
  }
  saved=[entry,...saved];
  return json({visitId:id,allergyConflict:false},201);
 }
 const visitMatch=path.match(/^\/api\/doctor\/consultations\/([^/]+)$/);
 if(visitMatch&&method==='GET'){
  const entry=saved.find(item=>item.visit.id===visitMatch[1]);
  if(!entry)return json({error:'Visit not found or access was not granted.'},404);
  return json({
   visit:{...entry.visit,patient_id:PID},
   patient:{profiles:{full_name:profile.name}},
   diagnoses:entry.diagnosis?[{id:`${entry.visit.id}-g`,name:entry.diagnosis,diagnosed_at:entry.visit.occurred_at}]:[],
   medicines:entry.medicine?[{id:entry.medicine.id,name:entry.medicine.name,dosage:entry.medicine.dose,frequency:entry.medicine.frequency,duration:entry.medicine.duration,status:'active',ingredients:entry.medicine.ingredients}]:[],
   investigations:entry.investigation?[{id:`${entry.visit.id}-i`,test_name:entry.investigation,result:{}}]:[],
   canEdit:false,
  });
 }
 return notAvailable();
}

if(typeof window!=='undefined'&&!(window as any).__ssDemoFetch){
 (window as any).__ssDemoFetch=true;
 const realFetch=window.fetch.bind(window);
 window.fetch=async(input:RequestInfo|URL,init?:RequestInit)=>{
  const role=demoRole();
  if(!role)return realFetch(input,init);
  const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,window.location.href);
  const method=(init?.method||(typeof input==='object'&&!(input instanceof URL)?(input as Request).method:'GET')||'GET').toUpperCase();
  if(url.origin===window.location.origin&&url.pathname.startsWith('/api/'))return respond(role,url,method,init?.body);
  if(url.pathname.includes('/rest/v1/rpc/create_patient_share_token')){
   const body=await readBody(init?.body);const hours=parseInt(String(body.valid_for||'24'),10)||24;
   return json([{share_token:'DEMO-4821-SWASTHYA',token_id:`demo-pass-${++counter}`,expires_at:new Date(Date.now()+hours*3600*1000).toISOString()}]);
  }
  if(url.pathname.includes('/rest/v1/'))return json({message:'This part is not available in the demo.'},400);
  return realFetch(input,init);
 };
}
