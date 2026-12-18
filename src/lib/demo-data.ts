// Synthetic demo data only. No real person, no database, no network calls.
export const DEMO_DATE='2026-08-10';
export const DEMO_DATE_LABEL='10 Aug 2026';

export const demoPatient={id:'DEMO-PT-0001',name:'Rina Das',age:58,city:'Chinsurah, Hooghly',blood:'B+',language:'Bengali'};
export const demoDoctor={name:'Dr. Demo',speciality:'General medicine',place:'Demo clinic'};

export const demoAllergies=[{substance:'Penicillin',reaction:'Skin rash',noted:'12 Mar 2024',source:'Howrah District Hospital'}];

export const demoActiveMedicines=[
 {name:'Metformin 500 mg',frequency:'Twice daily',since:'2 Nov 2025',place:'Prafulla Chandra Sen Government Medical College and Hospital, Arambagh'},
 {name:'Amlodipine 5 mg',frequency:'Once daily',since:'10 Feb 2026',place:'Burdwan Medical College and Hospital'},
 {name:'Atorvastatin 10 mg',frequency:'At night',since:'10 Feb 2026',place:'Burdwan Medical College and Hospital'},
];
export const demoStoppedMedicines=[
 {name:'Diclofenac 50 mg',stopped:'4 May 2026',reason:'Stomach pain after taking it',category:'Side effect'},
];

export const demoTimeline=[
 {date:'29 Jul 2026',place:'Apollo Gleneagles Hospitals, Kolkata',title:'Blood test (CBC, creatinine)',note:'Haemoglobin 11.8 g/dL is below the printed range. Creatinine is within range.'},
 {date:'19 May 2026',place:'SSKM Hospital (IPGMER), Kolkata',title:'HbA1c',note:'7.9 %, above the printed range of 4.0 to 5.6 %.'},
 {date:'4 May 2026',place:'SSKM Hospital (IPGMER), Kolkata',title:'Diclofenac stopped',note:'Patient reported stomach pain.'},
 {date:'10 Feb 2026',place:'Burdwan Medical College and Hospital',title:'Blood pressure review',note:'Amlodipine and Atorvastatin started.'},
 {date:'2 Nov 2025',place:'Prafulla Chandra Sen Government Medical College and Hospital, Arambagh',title:'Type 2 diabetes diagnosed',note:'Metformin started.'},
 {date:'12 Mar 2024',place:'Howrah District Hospital',title:'Allergy noted',note:'Rash after penicillin.'},
];

export type DemoReport={id:string;title:string;date:string;place:string;rows:{test:string;value:string;range:string;flag:'normal'|'high'|'low'}[]};
export const demoReports:DemoReport[]=[
 {id:'r1',title:'Blood test (CBC, creatinine)',date:'29 Jul 2026',place:'Apollo Gleneagles Hospitals, Kolkata',rows:[
  {test:'Haemoglobin',value:'11.8 g/dL',range:'12.0 to 15.5',flag:'low'},
  {test:'White cell count',value:'7,200 /uL',range:'4,000 to 11,000',flag:'normal'},
  {test:'Creatinine',value:'1.1 mg/dL',range:'0.6 to 1.1',flag:'normal'}]},
 {id:'r2',title:'HbA1c',date:'19 May 2026',place:'SSKM Hospital (IPGMER), Kolkata',rows:[
  {test:'HbA1c',value:'7.9 %',range:'4.0 to 5.6',flag:'high'}]},
];

export const demoMemory=[
 'Allergic to penicillin. Skin rash, noted March 2024.',
 'Stopped Diclofenac on 4 May 2026 because of stomach pain.',
 'HbA1c was 7.9 % on 19 May 2026.',
 'Haemoglobin was slightly low on 29 Jul 2026.',
 'Takes Metformin, Amlodipine and Atorvastatin. No new medicines since 10 Feb 2026.',
];

export const checkOptions=[
 {id:'augmentin',label:'Augmentin 625',group:'Medicine'},
 {id:'amoxicillin',label:'Amoxicillin 500 mg',group:'Medicine'},
 {id:'diclofenac',label:'Diclofenac 50 mg',group:'Medicine'},
 {id:'ibuprofen',label:'Ibuprofen 400 mg',group:'Medicine'},
 {id:'metformin',label:'Metformin 500 mg',group:'Medicine'},
 {id:'paracetamol',label:'Paracetamol 500 mg',group:'Medicine'},
 {id:'hba1c',label:'HbA1c',group:'Test'},
 {id:'cbc',label:'CBC (blood count)',group:'Test'},
 {id:'lipid',label:'Lipid profile',group:'Test'},
];

export type CheckResult={tone:'red'|'warn'|'green';title:string;detail:string};
export function runCheck(id:string):CheckResult[]{
 switch(id){
  case'augmentin':return[{tone:'red',title:'Allergy: penicillin family',detail:'Augmentin contains amoxicillin, a penicillin. Rina had a skin rash with penicillin in March 2024 (Howrah District Hospital).'}];
  case'amoxicillin':return[{tone:'red',title:'Allergy: penicillin family',detail:'Amoxicillin is a penicillin. Rina had a skin rash with penicillin in March 2024.'}];
  case'diclofenac':return[{tone:'warn',title:'Stopped before because of a side effect',detail:'Rina stopped Diclofenac on 4 May 2026 after stomach pain (SSKM Hospital).'}];
  case'ibuprofen':return[{tone:'warn',title:'Same group as a medicine that caused a problem',detail:'Ibuprofen is a pain-relief medicine like Diclofenac, which Rina stopped for stomach pain on 4 May 2026.'}];
  case'metformin':return[{tone:'warn',title:'Already taking this',detail:'Metformin 500 mg twice daily has been active since 2 Nov 2025.'}];
  case'hba1c':return[{tone:'warn',title:'Repeated test',detail:`HbA1c was done 83 days ago (19 May 2026, SSKM Hospital). The demo date is ${DEMO_DATE_LABEL}.`}];
  case'cbc':return[{tone:'warn',title:'Repeated test',detail:'A blood count was done 12 days ago (29 Jul 2026, Apollo Gleneagles Hospitals).'}];
  default:return[{tone:'green',title:'No alerts from the shared record',detail:'No allergy match, no earlier problem and no repeated test found. This does not mean it is safe, so the doctor still decides.'}];
 }
}
