// Maps a medicine name (brand or generic) to its active ingredients using the drug_brands table.
// Never throws: if the table is missing or nothing matches, the lower-cased name is returned.
export async function resolveIngredients(supabase:any,name:string):Promise<string[]>{
 const full=String(name??'').trim().toLowerCase();
 if(!full)return [];
 const noDose=full.replace(/\s*\d+(\.\d+)?\s*(mg|mcg|g|ml|iu)\b/g,'').replace(/\s+/g,' ').trim();
 const words=noDose.split(' ').filter(Boolean);
 const candidates=Array.from(new Set([full,noDose,words.slice(0,2).join(' '),words[0]].filter((value):value is string=>Boolean(value))));
 try{
  const {data,error}=await supabase.from('drug_brands').select('brand,ingredients').in('brand',candidates);
  if(!error&&Array.isArray(data)&&data.length){
   for(const candidate of candidates){
    const hit=data.find((row:any)=>row.brand===candidate);
    if(hit&&Array.isArray(hit.ingredients)&&hit.ingredients.length)return hit.ingredients as string[];
   }
  }
 }catch{}
 return [noDose||full];
}
