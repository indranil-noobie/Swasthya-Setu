'use client';

import {Suspense,useState} from 'react';
import {useRouter,useSearchParams} from 'next/navigation';
import {Check,KeyRound,LoaderCircle,ScanLine} from 'lucide-react';
import {createClient} from '@/lib/supabase/client';
import {Card,CardHeading,PageHeading} from '@/components/ui';
import {QrScanner,extractToken} from '@/components/qr-scanner';

function RedeemShare(){
 const search=useSearchParams();const router=useRouter();const [token,setToken]=useState(search.get('token')??'');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [done,setDone]=useState(false);
 async function redeemWith(value:string){
  const code=value.trim();
  if(code.length<32){setError('Enter the complete sharing code from the patient.');return}
  setBusy(true);setError('');
  try{
   const {data,error:rpcError}=await createClient().rpc('redeem_patient_share_token',{raw_token:code});
   if(rpcError)throw rpcError;
   const patientId=typeof data==='string'?data:'';
   if(!patientId)throw new Error('The sharing pass was not accepted.');
   setDone(true);window.setTimeout(()=>router.replace(`/doctor/patients/${patientId}`),650);
  }catch(cause){setError(cause instanceof Error?cause.message:'Could not redeem this pass. Ask the patient to create a new one.');}
  finally{setBusy(false);}
 }
 async function redeem(event:React.FormEvent){event.preventDefault();await redeemWith(token);}
 function scanned(raw:string){const code=extractToken(raw);setToken(code);void redeemWith(code);}
 return <div className="page"><PageHeading eyebrow="Patient-authorized access" title="Open a sharing pass" subtitle="Scan the patient’s QR code, or enter their one-time code, to view their records."/>
  <div className="grid grid-2">
   <Card className="section-card"><CardHeading title="Scan the QR code" action={<ScanLine size={17}/>}/><p className="small muted" style={{lineHeight:1.6,marginTop:0}}>Ask the patient to open Share records and create a pass, then scan the QR code on their phone screen with this device’s camera. The pass opens by itself once the code is read.</p><QrScanner onScan={scanned} autoStart={search.get('scan')==='1'}/></Card>
   <Card className="section-card share-redeem-card"><CardHeading title="Or enter the code" action={<KeyRound size={17}/>}/><form onSubmit={redeem} style={{display:'grid',gap:14}}><div className="field"><label htmlFor="share-token">Sharing code</label><input id="share-token" autoComplete="off" spellCheck={false} value={token} onChange={event=>setToken(event.target.value)} required minLength={32} maxLength={128} placeholder="Paste the patient’s sharing code"/></div>{error&&<p className="login-error" role="alert">{error}</p>}{done&&<p className="login-notice" role="status">Access granted. Opening the authorized patient record…</p>}<button className="btn btn-primary" disabled={busy||done}>{busy?<LoaderCircle size={15} className="spin"/>:done?<Check size={15}/>:<KeyRound size={15}/>} {busy?'Checking pass…':done?'Opening record':'Redeem sharing pass'}</button></form><p className="small muted" style={{lineHeight:1.6,marginBottom:0,marginTop:14}}>The pass is single-use and expires automatically. Your access is logged for the patient.</p></Card>
  </div></div>;
}
export default function RedeemSharePage(){return <Suspense fallback={<div className="page"><div className="record-preview" role="status">Loading sharing pass…</div></div>}><RedeemShare/></Suspense>}
