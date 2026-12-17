import Link from 'next/link';
import type {CSSProperties} from 'react';
import {HomeScroll} from '@/components/home-scroll';

// Replace with your own image by putting it in /public and using e.g. '/hero.jpg'.
const heroImage='https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85';

const Chips=({side}:{side:'l'|'r'})=><ul className={`hero__group hero__group--${side}`}>{[0,1,2].map(i=><li className="hero__swatch" key={i}><span className="hero__chip"/></li>)}</ul>;

// *word* marks the highlighted words in the second section.
const principle='Your health story should not *start over* at every hospital. *Your records are yours.* Keep your history, reports and medicines in *one place,* choose which doctor can see them, and walk into every visit with the *full picture.*';

const words=principle.split('*').flatMap((part,i)=>part.split(' ').filter(Boolean).map(word=>({word,bold:i%2===1})));

export default function Home(){
 return <main>
  <section id="hero">
   <div className="hero__dome-wrap" aria-hidden="true"><div className="hero__dome"/></div>
   <div className="hero__head">
    <h1 className="hero__mark"><span className="u-sr">Swasthya Setu</span><span className="hero__visual" aria-hidden="true" style={{'--len':16} as CSSProperties}><span className="hero__half hero__half--l"><span className="hero__word hero__word--soft">swasthya&nbsp;</span></span><span className="hero__half hero__half--r"><span className="hero__word hero__word--bold">setu</span></span></span></h1>
    <p className="hero__tag m-text-3"><span>20</span><span className="hero__tag-line" aria-hidden="true"/><span className="hero__tag-text">Your health story, connected across every visit</span><span className="hero__tag-line" aria-hidden="true"/><span>26</span></p>
   </div>
   <div className="hero__lede">
    <div className="hero__lede-inner">
    <p className="m-text-6">Your medical history, reports, medicines and visits in one place. You choose what to share, and your doctor sees a clearer picture.</p>
    <div className="hero__actions">
     <Link className="m-btn" href="/auth/login?role=patient">Patient log in</Link>
     <Link className="m-link" href="/auth/login?role=doctor">Doctor log in</Link>
    </div>
    <div className="hero__actions" style={{marginTop:12}}>
     <Link className="m-link" href="/demo/patient">Try the patient demo</Link>
     <Link className="m-link" href="/demo/doctor">Try the doctor demo</Link>
    </div>
    </div>
   </div>
   <figure className="hero__photo">
    <div className="hero__photo-frame"><img src={heroImage} alt="Healthcare professional with patient records" fetchPriority="high"/></div>
   </figure>
   <div className="hero__swatches" aria-hidden="true"><Chips side="l"/><span className="hero__slot"/><Chips side="r"/></div>
  </section>
  <section id="manifesto">
   <div className="manifesto__ground" aria-hidden="true"/>
   <div className="manifesto__inner">
    <h2 className="m-rule"><span className="m-rule__line" aria-hidden="true"/><span className="m-rule__label">The Swasthya Setu principle</span><span className="m-rule__line" aria-hidden="true"/></h2>
    <p className="manifesto__text">{words.map(({word,bold},i)=>{const Tag=bold?'b':'span';return <Tag className="manifesto__word" key={i}>{word} </Tag>;})}</p>
    <div className="manifesto__foot">
     <p className="manifesto__note">You create a sharing pass, it expires on its own, and you can revoke an unused one at any time.</p>
     <Link className="m-link" href="/auth/register">Create a patient account</Link>
    </div>
   </div>
  </section>
  <HomeScroll/>
 </main>;
}
