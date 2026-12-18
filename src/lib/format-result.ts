// Turns a stored test result into readable text. Used where the doctor sees investigations.
export function formatResult(value:unknown):string{
 if(value===null||value===undefined)return 'No result recorded';
 if(typeof value==='string')return value.trim()||'No result recorded';
 if(typeof value==='number'||typeof value==='boolean')return String(value);
 if(typeof value==='object'){
  const entries=Object.entries(value as Record<string,unknown>).filter(([,item])=>item!==null&&item!==undefined&&item!=='');
  if(!entries.length)return 'No result recorded';
  return entries.map(([key,item])=>`${key.replace(/_/g,' ')}: ${typeof item==='object'?JSON.stringify(item):String(item)}`).join(', ');
 }
 return 'No result recorded';
}
