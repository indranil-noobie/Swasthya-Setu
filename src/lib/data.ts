export type Role = 'patient' | 'doctor';
export type MedicalRecord = { id:string; kind:string; title:string; hospital:string; date:string; diagnosis:string; details:string; status:'confirmed'|'reported'|'extracted'; ingredients?:string[]; };
export type Medication = { id:string; name:string; dose:string; frequency:string; duration?:string; prescribedBy:string; date:string; status:'active'|'stopped'; allergyTags?:string[] };
export const formatDate=(date:string)=>new Date(`${date}T12:00:00`).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
