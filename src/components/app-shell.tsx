'use client';
import Link from 'next/link';import {usePathname,useRouter} from 'next/navigation';import {useEffect,useState} from 'react';import {Activity,ClipboardList,FileText,HeartPulse,Home,LayoutDashboard,LogOut,Pill,Plus,ShieldCheck,UserRound,Users,QrCode} from 'lucide-react';import {createClient} from '@/lib/supabase/client';
import {AppBackground} from '@/components/app-background';
import LiquidGlassExpandableSidebar from '@/components/liquid-glass-sidebar';
import './sky-theme.css';
import {LanguageToggle} from '@/components/language-toggle';
const patientNav=[
 {label:'Home',href:'/patient/dashboard',icon:Home},
 {label:'Medical history',href:'/patient/history',icon:Activity},
 {label:'Medicines',href:'/patient/medicines',icon:Pill},
 {label:'Reports',href:'/patient/reports',icon:FileText},
 {label:'Share records',href:'/patient/share',icon:QrCode},
 {label:'My profile',href:'/patient/profile',icon:UserRound},
];
const doctorNav=[
 {label:'Dashboard',href:'/doctor/dashboard',icon:LayoutDashboard},
 {label:'Patients',href:'/doctor/patients',icon:Users},
 {label:'Consultations',href:'/doctor/consultation/new',icon:ClipboardList},
 {label:'AI briefing',href:'/doctor/briefing',icon:HeartPulse},
];

export function AppShell({children}:{children:React.ReactNode}){
 const pathname=usePathname();
 const router=useRouter();
 const routeRole=pathname.startsWith('/doctor')?'doctor':'patient';
 const [role,setRole]=useState<'patient'|'doctor'>(routeRole);
 const [signingOut,setSigningOut]=useState(false);
 const [signOutError,setSignOutError]=useState('');
 const [accountName,setAccountName]=useState('');
 const [sidebarOpen,setSidebarOpen]=useState(true);
 useEffect(()=>{
  if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{});
 },[]);
 useEffect(()=>{setRole(routeRole);},[routeRole]);
 const inApp=pathname!=='/'&&!pathname.startsWith('/auth');
 useEffect(()=>{if(!inApp)return;let cancelled=false;fetch('/api/account/profile',{cache:'no-store'}).then(async response=>{const body=await response.json();if(response.ok&&!cancelled)setAccountName(body.name||'');}).catch(()=>{});return()=>{cancelled=true};},[inApp]);
 // Load the other pages in the background so clicks open faster.
 useEffect(()=>{if(inApp)(routeRole==='doctor'?doctorNav:patientNav).forEach(item=>router.prefetch(item.href));},[inApp,routeRole,router]);
 if(pathname==='/'||pathname.startsWith('/auth')) return <>{children}<LanguageToggle/></>;
 const nav=role==='patient'?patientNav:doctorNav;
 const active=(href:string)=>href===pathname||
  (href==='/doctor/consultation/new'&&pathname.startsWith('/doctor/consultation/'))||
  (href==='/doctor/patients'&&pathname.startsWith('/doctor/patients/'));
 async function signOut(){setSigningOut(true);setSignOutError('');const {error}=await createClient().auth.signOut();if(error){setSignOutError('Could not sign out. Check your connection and retry.');setSigningOut(false);return}localStorage.removeItem('carebridge.role');window.location.replace('/');}
 const heading=nav.find(item=>active(item.href))?.label||'Dashboard';
 const mobileNav=role==='patient'
  ?[patientNav[0],patientNav[1],{label:'Add',href:'/patient/upload',icon:Plus},patientNav[2],patientNav[4]]
  :[doctorNav[0],doctorNav[1],{label:'Add visit',href:'/doctor/consultation/new',icon:Plus},doctorNav[3]];
 return <div className="app-layout">
  <AppBackground/>
  <LanguageToggle/>
  <aside className="glass-side" data-expanded={sidebarOpen}>
   <LiquidGlassExpandableSidebar
    theme="dark" accent="#87ceeb" brand="carebridge AI" brandDetail="Continuity of care" brandIcon={<HeartPulse size={18}/>}
    expanded={sidebarOpen} onExpandedChange={setSidebarOpen}
    activeId={nav.find(item=>active(item.href))?.href}
    groups={[{label:role==='patient'?'Your health':'Clinical workspace',items:nav.map(item=>({id:item.href,label:item.label,href:item.href,icon:<item.icon/>}))}]}
    account={{id:role==='patient'?'/patient/profile':undefined,name:accountName||'CareBridge account',detail:role==='patient'?'Patient account':'Doctor account',initials:accountName?accountName.split(/\s+/).map(part=>part[0]).slice(0,2).join('').toUpperCase():'CB',href:role==='patient'?'/patient/profile':'/doctor/dashboard'}}
    onNavigate={(item,event)=>{event.preventDefault();router.push(item.href);}}
   />
  </aside>
  <main className="main">
   <header className="topbar"><div className="crumb">CareBridge <span style={{color:'#bdc7cf',margin:'0 8px'}}>›</span><strong>{heading}</strong></div>
    <div className="top-actions">{signOutError&&<span role="alert" className="small" style={{color:'#a34f45'}}>{signOutError}</span>}<button className="btn btn-secondary" onClick={signOut} disabled={signingOut}><LogOut size={15}/>{signingOut?'Signing out…':'Sign out'}</button></div>
   </header>{children}
  </main>
  <nav className={`mobile-nav ${role==='patient'?'patient-mobile-nav':''}`} aria-label="Main navigation">{mobileNav.map(item=><Link aria-current={active(item.href)?'page':undefined} className={`${active(item.href)?'active':''} ${item.label==='Add'?'add-nav':''}`} href={item.href} key={item.href}><item.icon size={item.label==='Add'?21:19} strokeWidth={item.label==='Add'?2:1.9}/><span className="add-label">{item.label}</span></Link>)}</nav>
 </div>;
}
