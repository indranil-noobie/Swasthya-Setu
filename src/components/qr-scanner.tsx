'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Camera,ImageUp,Square} from 'lucide-react';

// Reads a QR code with the device camera, or from a photo. Uses the browser's built-in detector when it has one,
// and otherwise loads the small open-source jsQR reader once.
function loadJsQr():Promise<any>{
 return new Promise((resolve,reject)=>{
  const existing=(window as any).jsQR;
  if(existing){resolve(existing);return;}
  const script=document.createElement('script');
  script.src='https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
  script.onload=()=>resolve((window as any).jsQR);
  script.onerror=()=>reject(new Error('The QR reader could not be loaded. Check your internet connection.'));
  document.head.appendChild(script);
 });
}

async function decode(source:HTMLVideoElement|HTMLImageElement,canvas:HTMLCanvasElement):Promise<string>{
 const width=source instanceof HTMLVideoElement?source.videoWidth:source.naturalWidth;
 const height=source instanceof HTMLVideoElement?source.videoHeight:source.naturalHeight;
 if(!width||!height)return '';
 canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d',{willReadFrequently:true});
 if(!context)return '';
 context.drawImage(source,0,0,width,height);
 const Detector=(window as any).BarcodeDetector;
 if(Detector){
  try{const codes=await new Detector({formats:['qr_code']}).detect(canvas);if(codes[0]?.rawValue)return String(codes[0].rawValue);}catch{}
 }
 try{
  const jsQR=await loadJsQr();
  const image=context.getImageData(0,0,width,height);
  const result=jsQR(image.data,width,height,{inversionAttempts:'attemptBoth'});
  return result?.data?String(result.data):'';
 }catch{return '';}
}

export function extractToken(value:string){
 const raw=value.trim();
 try{const url=new URL(raw);const token=url.searchParams.get('token');if(token)return token;}catch{}
 const match=raw.match(/[?&]token=([^&\s]+)/);
 return match?decodeURIComponent(match[1]):raw;
}

export function QrScanner({onScan,autoStart=false}:{onScan:(value:string)=>void;autoStart?:boolean}){
 const videoRef=useRef<HTMLVideoElement>(null);
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const streamRef=useRef<MediaStream|null>(null);
 const timerRef=useRef<number|undefined>(undefined);
 const [active,setActive]=useState(false);
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');

 const stop=useCallback(()=>{
  if(timerRef.current)window.clearTimeout(timerRef.current);
  timerRef.current=undefined;
  streamRef.current?.getTracks().forEach(track=>track.stop());
  streamRef.current=null;
  setActive(false);
 },[]);
 useEffect(()=>stop,[stop]);

 const start=useCallback(async()=>{
  setError('');setMessage('');
  if(!navigator.mediaDevices?.getUserMedia){setError('The camera needs a secure page. Open Swasthya Setu at https:// or http://localhost, or type the sharing code instead.');return;}
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   streamRef.current=stream;
   const video=videoRef.current;
   if(!video){stream.getTracks().forEach(track=>track.stop());return;}
   video.srcObject=stream;
   await video.play().catch(()=>{});
   setActive(true);setMessage('Point the camera at the QR code on the patient’s phone.');
   const tick=async()=>{
    if(!streamRef.current||!videoRef.current||!canvasRef.current)return;
    const value=await decode(videoRef.current,canvasRef.current);
    if(value){stop();setMessage('QR code read.');onScan(value);return;}
    timerRef.current=window.setTimeout(()=>void tick(),300);
   };
   timerRef.current=window.setTimeout(()=>void tick(),500);
  }catch(cause){
   const name=(cause as DOMException)?.name;
   setError(name==='NotAllowedError'?'Camera permission is blocked. Click the lock icon in the address bar, allow Camera, then try again.':name==='NotFoundError'?'No camera was found on this device.':'The camera could not start. Close other apps that use the camera and try again.');
  }
 },[onScan,stop]);

 useEffect(()=>{if(autoStart)void start();},[autoStart,start]);

 async function fromPhoto(file:File|undefined){
  if(!file)return;
  setError('');setMessage('Reading the photo…');
  const url=URL.createObjectURL(file);
  try{
   const image=new Image();
   image.src=url;
   await image.decode();
   const value=canvasRef.current?await decode(image,canvasRef.current):'';
   if(value){setMessage('QR code read.');onScan(value);}
   else{setMessage('');setError('No QR code was found in that photo. Try a clearer, closer photo.');}
  }catch{setMessage('');setError('That photo could not be read.');}
  finally{URL.revokeObjectURL(url);}
 }

 return <div style={{display:'grid',gap:12}}>
  <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
   {!active?<button type="button" className="btn btn-primary" onClick={()=>void start()}><Camera size={15}/> Scan with camera</button>:<button type="button" className="btn btn-secondary" onClick={stop}><Square size={15}/> Stop camera</button>}
   <label className="btn btn-secondary" style={{cursor:'pointer'}}><ImageUp size={15}/> Use a photo of the QR<input type="file" accept="image/*" capture="environment" hidden onChange={event=>{void fromPhoto(event.target.files?.[0]);event.target.value='';}}/></label>
  </div>
  <video ref={videoRef} playsInline muted style={{display:active?'block':'none',width:'100%',maxWidth:420,borderRadius:16,background:'#000'}}/>
  <canvas ref={canvasRef} style={{display:'none'}}/>
  {message&&<p className="small muted" role="status" style={{margin:0}}>{message}</p>}
  {error&&<p className="login-error" role="alert" style={{margin:0}}>{error}</p>}
 </div>;
}
