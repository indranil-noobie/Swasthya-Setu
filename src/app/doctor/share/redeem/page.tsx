'use client';

import {Suspense,useState} from 'react';
import {useRouter,useSearchParams} from 'next/navigation';
import {Check,KeyRound,LoaderCircle} from 'lucide-react';
import {createClient} from '@/lib/supabase/client';
import {Card,PageHeading} from '@/components/ui';

function RedeemShare(){
 const search=useSearchParams();const router=useRouter();const [token,setToken]=useState(search.get('token')??'');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [done,setDone]=useState(false);
 async function redeem(event:React.FormEvent){event.preventDefault();if(token.trim().length<32){setError('Enter the complete sharing code from the patient.');return}setBusy(true);setError('');try{const {data,error:rpcError}=await createClient().rpc('redeem_patient_share_token',{raw_token:token.trim()});if(rpcError)throw rpcError;const patientId=typeof data==='string'?data:'';if(!patientId)throw new Error('The sharing pass was not accepted.');setDone(true);window.setTimeout(()=>router.replace(`/doctor/patients/${patientId}`),650);}catch(cause){setError(cause instanceof Error?cause.message:'Could not redeem this pass. Ask the patient to create a new one.');}finally{setBusy(false);}}
 return <div className="page"><PageHeading eyebrow="Patient-authorized access" title="Open a sharing pass" subtitle="Redeem a patient’s one-time code to view their records."/><Card className="section-card share-redeem-card"><div className="row-icon"><KeyRound size={18}/></div><form onSubmit={redeem} style={{display:'grid',gap:14,marginTop:16}}><div className="field"><label htmlFor="share-token">Sharing code</label><input id="share-token" autoComplete="off" spellCheck={false} value={token} onChange={event=>setToken(event.target.value)} required minLength={32} maxLength={128} placeholder="Paste the patient’s sharing code"/></div>{error&&<p className="login-error" role="alert">{error}</p>}{done&&<p className="login-notice" role="status">Access granted. Opening the authorized patient record…</p>}<button className="btn btn-primary" disabled={busy||done}>{busy?<LoaderCircle size={15} className="spin"/>:done?<Check size={15}/>:<KeyRound size={15}/>} {busy?'Checking pass…':done?'Opening record':'Redeem sharing pass'}</button></form><p className="small muted" style={{lineHeight:1.6,marginBottom:0}}>The pass is single-use and expires automatically. Your access is logged for the patient.</p></Card></div>;
}
export default function RedeemSharePage(){return <Suspense fallback={<div className="page"><div className="record-preview" role="status">Loading sharing pass…</div></div>}><RedeemShare/></Suspense>}
