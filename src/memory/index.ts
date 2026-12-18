import {Geniffy} from 'geniffy';

// The only module that talks to Geniffy. Server only: GENIFFY_API_KEY never reaches the browser.
// One memory space per patient, so one patient's memory is never mixed with another's.
const client=()=>new Geniffy();
export const spaceName=(userId:string)=>`patient_${userId}`;
export const patientMemory=(userId:string)=>client().space(spaceName(userId));

// SAVE: best effort, the record stays saved in the database even if Geniffy is unreachable.
export async function remember(userId:string,text:string){
 try{await patientMemory(userId).memories.add(text);}catch(error){console.error('Geniffy save failed',error);}
}

// RETRIEVE: a fast read with no model call. Always pass a cue so the relevant memories come first.
export async function recallBriefing(userId:string,cue:string):Promise<string>{
 const result:any=await patientMemory(userId).briefing({cue:cue.slice(0,4000)});
 return typeof result==='string'?result:String(result?.text??result?.briefing??'');
}

// FORGET ME: erases everything held for this patient.
export async function forgetPatient(userId:string){
 await client().forgetSpace(spaceName(userId));
}
