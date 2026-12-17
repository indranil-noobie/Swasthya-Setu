import {Geniffy} from 'geniffy';

// Server only. Each patient gets a separate memory space.
export const patientMemory=(userId:string)=>new Geniffy().space(`patient_${userId}`);

// Best effort: the record stays saved even if Geniffy is unreachable.
export async function remember(userId:string,text:string){
 try{await patientMemory(userId).memories.add(text);}catch(error){console.error('Geniffy save failed',error);}
}
