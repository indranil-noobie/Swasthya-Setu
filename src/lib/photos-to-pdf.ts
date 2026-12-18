// Combines photos into one PDF in the browser. Nothing is sent anywhere until the patient presses Save.
// Each photo becomes one page. Photos are shrunk and saved as JPEG so the PDF stays under the 10 MB upload limit.
const MAX_BYTES=9.5*1024*1024;

async function toJpeg(blob:Blob,longestSide:number,quality:number){
 const bitmap=await createImageBitmap(blob);
 const scale=Math.min(1,longestSide/Math.max(bitmap.width,bitmap.height));
 const width=Math.max(1,Math.round(bitmap.width*scale)),height=Math.max(1,Math.round(bitmap.height*scale));
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d');
 if(!context)throw new Error('This browser could not prepare the photos.');
 context.fillStyle='#ffffff';context.fillRect(0,0,width,height);
 context.drawImage(bitmap,0,0,width,height);
 bitmap.close?.();
 const jpeg:Blob|null=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
 if(!jpeg)throw new Error('A photo could not be converted.');
 return{bytes:new Uint8Array(await jpeg.arrayBuffer()),width,height};
}

function buildPdf(pages:{bytes:Uint8Array;width:number;height:number}[]){
 const encoder=new TextEncoder();
 const chunks:Uint8Array[]=[];
 const offsets:number[]=[];
 let length=0;
 const push=(data:string|Uint8Array)=>{const bytes=typeof data==='string'?encoder.encode(data):data;chunks.push(bytes);length+=bytes.length;};
 const begin=(id:number)=>{offsets[id]=length;push(`${id} 0 obj\n`);};
 const end=()=>push('\nendobj\n');
 const total=2+pages.length*3;
 push('%PDF-1.4\n');
 begin(1);push('<< /Type /Catalog /Pages 2 0 R >>');end();
 begin(2);push(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>`${3+i*3} 0 R`).join(' ')}] >>`);end();
 pages.forEach((page,i)=>{
  const pageId=3+i*3,contentId=4+i*3,imageId=5+i*3;
  const pageWidth=595,pageHeight=Math.round(595*page.height/page.width);
  begin(pageId);push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`);end();
  const content=`q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im0 Do Q`;
  begin(contentId);push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);end();
  begin(imageId);push(`<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`);push(page.bytes);push('\nendstream');end();
 });
 const xrefAt=length;
 push(`xref\n0 ${total+1}\n0000000000 65535 f \n`);
 for(let id=1;id<=total;id++)push(`${String(offsets[id]).padStart(10,'0')} 00000 n \n`);
 push(`trailer\n<< /Size ${total+1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`);
 return new Blob(chunks as BlobPart[],{type:'application/pdf'});
}

export async function photosToPdf(photos:Blob[],name:string){
 if(!photos.length)throw new Error('Add at least one photo first.');
 const settings:[number,number][]=[[1800,.82],[1500,.7],[1200,.6],[1000,.5]];
 let pdf:Blob|null=null;
 for(const [side,quality] of settings){
  const pages=[];
  for(const photo of photos)pages.push(await toJpeg(photo,side,quality));
  pdf=buildPdf(pages);
  if(pdf.size<=MAX_BYTES)break;
 }
 if(!pdf||pdf.size>MAX_BYTES)throw new Error('The photos are too large for one PDF. Remove a few photos and try again.');
 const safe=name.replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').slice(0,60)||'document';
 return new File([pdf],`${safe}.pdf`,{type:'application/pdf'});
}
