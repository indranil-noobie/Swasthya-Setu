'use client';
import {useEffect} from 'react';
import {startDemo} from '@/lib/demo-mode';

// Opens the real patient pages with demo data. No sign-in and no database.
export default function DemoPatientEntry(){
 useEffect(()=>{startDemo('patient');},[]);
 return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',fontFamily:'Arial,sans-serif',color:'#172f45'}}>Opening the demo patient workspace…</main>;
}
