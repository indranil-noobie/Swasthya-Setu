'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Camera,Check,ImagePlus,X} from 'lucide-react';

export type Photo={id:string;blob:Blob;url:string};
const MAX_PHOTOS=20;
const newId=()=>(typeof crypto!=='undefined'&&'randomUUID' in crypto)?crypto.randomUUID():String(Math.random()).slice(2);

// Take several photos with the camera (or pick them from the gallery). The parent turns them into one PDF when saving.
export function PhotoCapture({photos,setPhotos,disabled}:{photos:Photo[];setPhotos:(update:(previous:Photo[])=>Photo[])=>void;disabled?:boolean}){
 const videoRef=useRef<HTMLVideoElement>(null);
 const streamRef=useRef<MediaStream|null>(null);
 const nativeRef=useRef<HTMLInputElement>(null);
 const galleryRef=useRef<HTMLInputElement>(null);
 const countRef=useRef(photos.length);
 countRef.current=photos.length;
 const [open,setOpen]=useState(false);
 const [error,setError]=useState('');
 const [flash,setFlash]=useState(false);

 const stopCamera=()=>{streamRef.current?.getTracks().forEach(track=>track.stop());streamRef.current=null;setOpen(false);};
 useEffect(()=>()=>{streamRef.current?.getTracks().forEach(track=>track.stop());},[]);
 useEffect(()=>{
  const video=videoRef.current;
  if(open&&video&&streamRef.current){video.srcObject=streamRef.current;void video.play().catch(()=>{});}
 },[open]);

 function add(blobs:Blob[]){
  const room=Math.max(0,MAX_PHOTOS-countRef.current);
  if(blobs.length>room)setError(`You can add up to ${MAX_PHOTOS} photos in one PDF.`);
  const accepted=blobs.slice(0,room).map(blob=>({id:newId(),blob,url:URL.createObjectURL(blob)}));
  if(!accepted.length)return;
  countRef.current+=accepted.length;
  setPhotos(previous=>[...previous,...accepted]);
 }
 function addFiles(list:FileList|null){
  if(!list)return;
  setError('');
  const files=Array.from(list);
  const images=files.filter(file=>file.type.startsWith('image/')&&file.size<=20*1024*1024);
  if(images.length<files.length)setError('Only photos up to 20 MB can be added. PDFs go in the Choose file box above.');
  if(images.length)add(images);
 }
 async function openCamera(){
  setError('');
  if(!navigator.mediaDevices?.getUserMedia){nativeRef.current?.click();return;}
  try{
   streamRef.current=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1920}},audio:false});
   setOpen(true);
  }catch(cause){
   const name=(cause as DOMException)?.name;
   if(name==='NotAllowedError'){setError('Camera permission is blocked. Click the lock icon in the address bar, allow Camera, then try again.');return;}
   nativeRef.current?.click();
  }
 }
 function snap(){
  const video=videoRef.current;
  if(!video||!video.videoWidth)return;
  const canvas=document.createElement('canvas');canvas.width=video.videoWidth;canvas.height=video.videoHeight;
  canvas.getContext('2d')?.drawImage(video,0,0);
  canvas.toBlob(blob=>{if(blob){add([blob]);setFlash(true);window.setTimeout(()=>setFlash(false),150);}},'image/jpeg',0.92);
 }
 function remove(id:string){
  const gone=photos.find(photo=>photo.id===id);
  if(gone)URL.revokeObjectURL(gone.url);
  setError('');
  setPhotos(previous=>previous.filter(photo=>photo.id!==id));
 }
 function earlier(id:string){
  setPhotos(previous=>{const index=previous.findIndex(photo=>photo.id===id);if(index<1)return previous;const next=[...previous];[next[index-1],next[index]]=[next[index],next[index-1]];return next;});
 }

 return <div style={{display:'grid',gap:10}}>
  <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
   {!open?<button type="button" className="btn btn-secondary" onClick={()=>void openCamera()} disabled={disabled||photos.length>=MAX_PHOTOS}><Camera size={15}/> Take photo</button>:<button type="button" className="btn btn-secondary" onClick={stopCamera}><Check size={15}/> Done</button>}
   <button type="button" className="btn btn-secondary" onClick={()=>galleryRef.current?.click()} disabled={disabled||photos.length>=MAX_PHOTOS}><ImagePlus size={15}/> Add photos from gallery</button>
   <input ref={nativeRef} type="file" accept="image/*" capture="environment" hidden onChange={event=>{addFiles(event.target.files);event.target.value='';}}/>
   <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={event=>{addFiles(event.target.files);event.target.value='';}}/>
  </div>
  {open&&<div style={{position:'relative',maxWidth:460}}>
   <video ref={videoRef} playsInline muted style={{width:'100%',borderRadius:16,background:'#000',display:'block'}}/>
   {flash&&<div aria-hidden="true" style={{position:'absolute',inset:0,background:'#fff',opacity:.7,borderRadius:16}}/>}
   <button type="button" onClick={snap} aria-label="Capture photo" style={{position:'absolute',left:'50%',bottom:14,transform:'translateX(-50%)',width:62,height:62,borderRadius:'50%',border:'4px solid #fff',background:'rgba(255,255,255,.35)',cursor:'pointer'}}/>
   <p className="small muted" style={{margin:'8px 0 0'}}>Tap the round button for each page. Press Done when you have them all.</p>
  </div>}
  {photos.length>0&&<>
   <p className="small" style={{margin:0}}><strong>{photos.length} photo{photos.length===1?'':'s'}</strong> will be saved together as one PDF, one photo per page.</p>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(96px,1fr))',gap:10}}>
    {photos.map((photo,index)=><div key={photo.id} style={{position:'relative',borderRadius:12,overflow:'hidden',background:'#fff',border:'1px solid rgba(20,23,27,.15)'}}>
     <img src={photo.url} alt={`Page ${index+1}`} style={{display:'block',width:'100%',aspectRatio:'3/4',objectFit:'cover'}}/>
     <span style={{position:'absolute',left:6,bottom:6,padding:'1px 7px',borderRadius:999,background:'rgba(20,23,27,.75)',color:'#fff',fontSize:12}}>Page {index+1}</span>
     <button type="button" onClick={()=>remove(photo.id)} aria-label={`Remove page ${index+1}`} disabled={disabled} style={{position:'absolute',right:4,top:4,width:26,height:26,borderRadius:'50%',border:'none',background:'rgba(255,255,255,.92)',cursor:'pointer',display:'grid',placeItems:'center',padding:0}}><X size={14}/></button>
     {index>0&&<button type="button" onClick={()=>earlier(photo.id)} aria-label={`Move page ${index+1} earlier`} disabled={disabled} style={{position:'absolute',left:4,top:4,width:26,height:26,borderRadius:'50%',border:'none',background:'rgba(255,255,255,.92)',cursor:'pointer',display:'grid',placeItems:'center',padding:0}}><ArrowLeft size={14}/></button>}
    </div>)}
   </div>
  </>}
  {error&&<p className="login-error" role="alert" style={{margin:0}}>{error}</p>}
 </div>;
}
