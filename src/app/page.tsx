import Link from 'next/link';
import {Activity,ArrowRight,FolderHeart,HeartPulse,Share2,ShieldCheck} from 'lucide-react';
import {ContainerAnimated,ContainerStagger,GalleryGrid,GalleryGridCell} from '@/components/ui/cta-section-with-gallery';

const moments=[
 {src:'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85',alt:'Doctor reviewing a patient health record',label:'Care that connects'},
 {src:'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?auto=format&fit=crop&w=900&q=85',alt:'Healthcare professional in a clinical setting',label:'Across every visit'},
 {src:'https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=900&q=85',alt:'Clinician holding a tablet while reviewing care',label:'Your history, with you'},
 {src:'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=900&q=85',alt:'Doctor and patient discussing a care plan',label:'Better-informed care'},
];

export default function Home(){
 return <main className="welcome-page">
  <header className="welcome-header">
   <Link href="/" className="welcome-brand"><span className="welcome-brand-mark"><HeartPulse size={20}/></span><span>carebridge<span className="welcome-brand-ai">AI</span><small>Continuity of care</small></span></Link>
   <Link className="welcome-top-link" href="/auth/login">Log in <ArrowRight size={15}/></Link>
  </header>
  <section className="welcome-hero">
   <ContainerStagger className="welcome-copy">
    <ContainerAnimated className="welcome-kicker"><span className="welcome-kicker-dot"/> CONNECTED HEALTH RECORDS</ContainerAnimated>
    <ContainerAnimated><h1>Your health story,<br/><span>connected across</span><br/>every visit.</h1></ContainerAnimated>
    <ContainerAnimated><p className="welcome-description">CareBridge AI brings medical history, reports, medicines, and visit details together in one place. Patients can keep track of their records and choose what to share; doctors can review a clearer picture to support informed care.</p></ContainerAnimated>
    <ContainerAnimated className="welcome-highlights">
     <span><FolderHeart size={16}/>One organized health history</span>
     <span><Share2 size={16}/>Patient-controlled record sharing</span>
     <span><Activity size={16}/>Useful context across care visits</span>
    </ContainerAnimated>
    <ContainerAnimated className="welcome-promise"><ShieldCheck size={17}/><span>Your health information is yours to manage and share.</span></ContainerAnimated>
    <ContainerAnimated className="welcome-role-heading">Log in to your CareBridge workspace</ContainerAnimated>
    <ContainerAnimated className="welcome-actions">
     <Link className="welcome-role-card patient" href="/auth/login?role=patient"><span><strong>Log in as a patient</strong><small>View and manage your health records</small></span><ArrowRight size={18}/></Link>
     <Link className="welcome-role-card doctor" href="/auth/login?role=doctor"><span><strong>Log in as a doctor</strong><small>Open your clinical workspace</small></span><ArrowRight size={18}/></Link>
    </ContainerAnimated>
    <ContainerAnimated className="welcome-demo-note">Choose your role to continue to the shared log-in page.</ContainerAnimated>
   </ContainerStagger>
   <ContainerAnimated className="welcome-gallery-wrap">
    <div className="welcome-gallery-heading"><span>CONNECTED CARE</span><span>SSKM <i/> NRS</span></div>
    <GalleryGrid className="welcome-gallery">{moments.map((item,index)=><GalleryGridCell index={index} key={item.src}><img src={item.src} alt={item.alt} loading={index===0?'eager':'lazy'}/><span className="gallery-caption">{item.label}</span></GalleryGridCell>)}</GalleryGrid>
    <div className="welcome-gallery-foot"><span className="welcome-gallery-pulse"><HeartPulse size={15}/></span><span><strong>One history, across hospitals</strong><small>Better continuity starts with the full picture.</small></span></div>
   </ContainerAnimated>
  </section>
  <footer className="welcome-footer"><span>CareBridge AI</span><span>One connected health history. More informed care at every visit.</span><Link href="/auth/login">Log in <ArrowRight size={13}/></Link></footer>
 </main>;
}
