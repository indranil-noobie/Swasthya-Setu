// Turns a dictated consultation (Bengali or English) into prescription fields. Rule based, so it is fast and works offline.
// It only finds what the doctor said. The doctor always reviews and edits the result before anything is saved.
export type DictatedMedicine={name:string;dose:string;frequency:string;duration:string};
export type Dictation={reason:string;diagnosis:string;medicines:DictatedMedicine[];investigation:string;tests:string[];followUp:string};

const bnDigits='০১২৩৪৫৬৭৮৯';
const normalize=(text:string)=>text.replace(/[০-৯]/g,d=>String(bnDigits.indexOf(d)));
const numberWords:Record<string,number>={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,ten:10,fourteen:14,'এক':1,'দুই':2,'দু':2,'তিন':3,'চার':4,'পাঁচ':5,'ছয়':6,'সাত':7,'দশ':10,'চৌদ্দ':14,'পনেরো':15};
const escape=(value:string)=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

type Entry={name:string;aliases:string[];defaultDose?:string};
const vocabulary:Entry[]=[
 {name:'Paracetamol',aliases:['paracetamol','প্যারাসিটামল']},
 {name:'Dolo 650',aliases:['dolo','ডোলো'],defaultDose:'650 mg'},
 {name:'Ibuprofen',aliases:['ibuprofen','আইবুপ্রোফেন']},
 {name:'Diclofenac',aliases:['diclofenac','ডাইক্লোফেনাক']},
 {name:'Amoxicillin',aliases:['amoxicillin','amoxycillin','অ্যামোক্সিসিলিন']},
 {name:'Augmentin 625',aliases:['augmentin','অগমেন্টিন'],defaultDose:'625 mg'},
 {name:'Azithromycin',aliases:['azithromycin','অ্যাজিথ্রোমাইসিন']},
 {name:'Ciprofloxacin',aliases:['ciprofloxacin','সিপ্রোফ্লক্সাসিন']},
 {name:'Cefixime',aliases:['cefixime','সেফিক্সিম']},
 {name:'Metronidazole',aliases:['metronidazole','মেট্রোনিডাজল']},
 {name:'Metformin',aliases:['metformin','মেটফরমিন']},
 {name:'Glimepiride',aliases:['glimepiride','গ্লিমেপিরাইড']},
 {name:'Insulin',aliases:['insulin','ইনসুলিন']},
 {name:'Amlodipine',aliases:['amlodipine','অ্যামলোডিপিন']},
 {name:'Telmisartan',aliases:['telmisartan','টেলমিসার্টান']},
 {name:'Losartan',aliases:['losartan','লসার্টান']},
 {name:'Atenolol',aliases:['atenolol','অ্যাটেনোলল']},
 {name:'Atorvastatin',aliases:['atorvastatin','অ্যাটোরভাস্টাটিন']},
 {name:'Aspirin',aliases:['aspirin','অ্যাসপিরিন']},
 {name:'Clopidogrel',aliases:['clopidogrel','ক্লোপিডোগ্রেল']},
 {name:'Pantoprazole',aliases:['pantoprazole','pan 40','প্যান্টোপ্রাজল']},
 {name:'Omeprazole',aliases:['omeprazole','ওমিপ্রাজল']},
 {name:'Domperidone',aliases:['domperidone','ডমপেরিডন']},
 {name:'ORS',aliases:['ors','ওআরএস','ও আর এস','ওর্‌যালারিং']},
 {name:'Cetirizine',aliases:['cetirizine','সেটিরিজিন']},
 {name:'Levocetirizine',aliases:['levocetirizine','লেভোসেটিরিজিন']},
 {name:'Montelukast',aliases:['montelukast','মন্টেলুকাস্ট']},
 {name:'Salbutamol',aliases:['salbutamol','সালবিউটামল']},
 {name:'Levothyroxine',aliases:['levothyroxine','thyronorm','লেভোথাইরক্সিন']},
 {name:'Vitamin D3',aliases:['vitamin d','ভিটামিন ডি']},
 {name:'Vitamin B12',aliases:['vitamin b12','b12','ভিটামিন বি ১২']},
 {name:'Iron and folic acid',aliases:['iron','folic acid','আয়রন']},
 {name:'Calcium',aliases:['calcium','ক্যালসিয়াম']},
];
const forms='tablet|tab\\.?|capsule|cap\\.?|syrup|injection|inj\\.?|drops|ট্যাবলেট|ক্যাপসুল|সিরাপ|ইনজেকশন';

const tests:[string,RegExp][]=[
 ['HbA1c',/hba1c|a1c|এইচবিএ\s?১সি/i],['CBC',/\bcbc\b|complete blood count|সিবিসি/i],['Blood sugar',/blood sugar|sugar test|রক্তে শর্করা|সুগার/i],['Lipid profile',/lipid|cholesterol|লিপিড/i],['LFT',/\blft\b|liver function|লিভার পরীক্ষা/i],['Creatinine',/creatinine|\bkft\b|kidney function|ক্রিয়েটিনিন|কিডনি/i],['TSH',/\btsh\b|thyroid test|থাইরয়েড পরীক্ষা/i],['Urine routine',/urine|ইউরিন|প্রস্রাব/i],['ECG',/\becg\b|\bekg\b|ইসিজি/i],['Chest X-ray',/x-?ray|এক্স-?রে/i],['Ultrasound',/ultrasound|\busg\b|আল্ট্রাসাউন্ড|আলট্রাসাউন্ড/i],['Blood test',/blood test|রক্ত পরীক্ষা|রক্তের পরীক্ষা/i],
];

function frequencyOf(segment:string){
 const s=segment.toLowerCase();
 if(/thrice|three times|\btds\b|\btid\b|8 hourly|তিনবার|তিন বার|3 বার/.test(s))return 'Three times daily';
 if(/twice|two times|\bbd\b|\bbid\b|morning and night|দুবার|দু বার|দুইবার|2 বার|সকাল ও রাত/.test(s))return 'Twice daily';
 if(/at night|bedtime|\bhs\b|রাতে|রাত্রে|ঘুমানোর আগে/.test(s))return 'At night';
 if(/\bsos\b|when needed|if needed|as needed|প্রয়োজনে|দরকারে/.test(s))return 'Only when needed';
 if(/once|one time|\bod\b|daily|every day|একবার|এক বার|1 বার|প্রতিদিন/.test(s))return 'Once daily';
 return '';
}
function durationOf(segment:string){
 const found=segment.toLowerCase().match(/(\d+|one|two|three|four|five|six|seven|ten|fourteen|এক|দুই|দু|তিন|চার|পাঁচ|ছয়|সাত|দশ|চৌদ্দ|পনেরো)\s*(?:টা\s*)?(days?|weeks?|months?|দিন|সপ্তাহ|মাস)/);
 if(!found)return '';
 const count=/^\d+$/.test(found[1])?Number(found[1]):numberWords[found[1]]??0;
 if(!count)return '';
 const unit=/week|সপ্তাহ/.test(found[2])?'week':/month|মাস/.test(found[2])?'month':'day';
 return `${count} ${unit}${count===1?'':'s'}`;
}
function doseOf(segment:string){
 const found=segment.toLowerCase().match(/(\d+(?:\.\d+)?)\s*(mg|mcg|ml|iu|g|মিলিগ্রাম|মিগ্রা|এমজি|মিলি)(?![a-z])/);
 if(!found)return '';
 const unit=/মিলিগ্রাম|মিগ্রা|এমজি/.test(found[2])?'mg':found[2]==='মিলি'?'ml':found[2];
 return `${found[1]} ${unit}`;
}

export function parseDictation(raw:string):Dictation{
 const text=normalize(raw).replace(/\s+/g,' ').trim();
 const empty:Dictation={reason:'',diagnosis:'',medicines:[],investigation:'',tests:[],followUp:''};
 if(!text)return empty;
 const lower=text.toLowerCase();

 // Medicines: known names first, then anything said after tablet, capsule, syrup and similar words.
 const hits:{index:number;name:string;defaultDose?:string}[]=[];
 for(const entry of vocabulary){
  let first=-1;
  for(const alias of entry.aliases){
   const ascii=/^[a-z0-9 ]+$/.test(alias);
   const index=ascii?lower.search(new RegExp(`\\b${escape(alias)}\\b`)):lower.indexOf(alias);
   if(index>=0&&(first<0||index<first))first=index;
  }
  if(first>=0)hits.push({index:first,name:entry.name,defaultDose:entry.defaultDose});
 }
 const generic=new RegExp(`(?:${forms})\\s+([A-Za-z\\u0980-\\u09FF][A-Za-z0-9\\u0980-\\u09FF-]*)`,'gi');
 let match:RegExpExecArray|null;
 while((match=generic.exec(text))){
  const word=match[1];
  if(hits.some(hit=>Math.abs(hit.index-match!.index)<=match![0].length+2&&vocabulary.some(entry=>entry.name===hit.name&&entry.aliases.some(alias=>word.toLowerCase().startsWith(alias.split(' ')[0])))))continue;
  if(vocabulary.some(entry=>entry.aliases.some(alias=>word.toLowerCase()===alias)))continue;
  if(/^(of|for|and|the|daily|twice|once|at|after|before|with|দিনে|রাতে)$/i.test(word))continue;
  hits.push({index:match.index,name:word.charAt(0).toUpperCase()+word.slice(1)});
 }
 hits.sort((a,b)=>a.index-b.index);
 const medicines:DictatedMedicine[]=hits.map((hit,i)=>{
  const end=i+1<hits.length?hits[i+1].index:text.length;
  const segment=text.slice(hit.index,Math.min(end,hit.index+220));
  return{name:hit.name,dose:doseOf(segment)||hit.defaultDose||'',frequency:frequencyOf(segment),duration:durationOf(segment)};
 });

 // Sentences
 const sentences=text.split(/[.।\n?!]+/).map(item=>item.trim()).filter(Boolean);
 const mentionsMedicine=(sentence:string)=>hits.some(hit=>sentence.toLowerCase().includes(hit.name.toLowerCase().split(' ')[0]));
 const after=(pattern:RegExp)=>{for(const sentence of sentences){const found=sentence.match(pattern);if(found&&found[1]?.trim())return found[1].trim();}return '';};
 let reason=after(/(?:complain(?:s|ing)? of|c\/o|suffering from|presents with|presented with|has had|reason(?: is| for visit)?|problem(?: is)?|সমস্যা|অভিযোগ|কষ্ট)[:\s]+(.+)/i);
 if(!reason)reason=sentences.find(sentence=>!mentionsMedicine(sentence))??sentences[0]??'';
 const diagnosis=after(/(?:diagnosis(?: is)?|diagnosed with|impression|probably|likely|it is|it looks like|রোগ নির্ণয়|ডায়াগনোসিস|সম্ভবত)[:\s]+(.+)/i);
 const foundTests=tests.filter(([,pattern])=>pattern.test(text)).map(([name])=>name);
 const followUp=sentences.find(sentence=>/follow[- ]?up|review (?:after|in)|come back|see me|visit again|after (?:one|two|\d+) (?:week|day)|আবার আসবেন|ফলো আপ|দেখা করবেন|ফিরে আসবেন/i.test(sentence))??'';
 return{reason:reason.slice(0,1000),diagnosis:diagnosis.slice(0,300),medicines,investigation:foundTests.join(', ').slice(0,200),tests:foundTests,followUp:followUp.slice(0,1000)};
}
