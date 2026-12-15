'use client';

import {useCallback,useEffect,useState} from 'react';

export type PatientProfile={id:string;name:string;email:string;role:string;preferences:{phone?:string;location?:string;language?:string};patientId:string|null;dateOfBirth:string|null;bloodGroup:string;};
export function usePatientProfile(){
 const [profile,setProfile]=useState<PatientProfile|null>(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const refresh=useCallback(async()=>{
  setLoading(true);setError('');
  try{const response=await fetch('/api/patient/profile',{cache:'no-store'});const body=await response.json();if(!response.ok)throw new Error(body.error||'Could not load your profile.');setProfile(body.profile as PatientProfile);}
  catch(cause){setError(cause instanceof Error?cause.message:'Could not load your profile.');}
  finally{setLoading(false);}
 },[]);
 useEffect(()=>{void refresh();},[refresh]);
 return{profile,loading,error,refresh};
}
