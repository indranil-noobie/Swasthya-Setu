'use client';
import {useEffect} from 'react';

// Scroll animation between the hero and the second section.
export function HomeScroll(){
 useEffect(()=>{
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const hero=document.getElementById('hero'),section=document.getElementById('manifesto');
  if(!hero||!section)return;
  const q=(s:string)=>(hero.querySelector(s)??section.querySelector(s)) as HTMLElement;
  const dome=q('.hero__dome'),slot=q('.hero__slot'),soft=q('.hero__word--soft'),bold=q('.hero__word--bold'),tag=q('.hero__tag'),left=q('.hero__group--l'),right=q('.hero__group--r'),photo=q('.hero__photo-frame'),lede=q('.hero__lede-inner'),ground=q('.manifesto__ground'),inner=q('.manifesto__inner'),text=q('.manifesto__text');
  const words=Array.from(text.querySelectorAll<HTMLElement>('.manifesto__word'));
  const clamp=(n:number)=>Math.min(1,Math.max(0,n));
  let frame=0;
  const draw=()=>{
   frame=0;
   const vh=window.innerHeight,W=hero.clientWidth,phone=W<720;
   const h=hero.getBoundingClientRect(),s=section.getBoundingClientRect(),t=text.getBoundingClientRect();
   // Hero leaving: from its bottom at the screen bottom to its bottom 30% down.
   const p=clamp((vh-h.bottom)/(vh*.7)),e=p*p,rest=1-p;
   const w=slot.offsetWidth/2,x=(50*rest),r=`${w*rest+W/2*p}px`,ry=`${w*rest+dome.offsetHeight*p}px`;
   dome.style.clipPath=`inset(calc((100% - ${slot.offsetHeight}px) * ${rest}) calc(${x}% - ${w*rest}px) 0px calc(${x}% - ${w*rest}px) round ${r} ${r} 0px 0px / ${ry} ${ry} 0px 0px)`;
   soft.style.transform=`translate(${-(phone?8:12)*e}%,${-16*e}%) scale(${1-.16*e})`;
   bold.style.transform=`translate(${(phone?8:12)*e}%,${-16*e}%) scale(${1-.16*e})`;
   tag.style.transform=`translateY(${-24*e}px)`;tag.style.opacity=`${1-e}`;
   left.style.transform=`translateX(${-W*.3*e}px)`;right.style.transform=`translateX(${W*.3*e}px)`;
   left.style.opacity=right.style.opacity=`${1-e}`;
   photo.style.transform=`translate(${W*(phone?.18:.07)*e}px,${-(phone?40:70)*e}px) rotate(${6*e}deg)`;
   lede.style.transform=`translate(${phone?0:-W*.05*e}px,${-(phone?40:60)*e}px)`;lede.style.opacity=phone?'1':`${1-e}`;
   // Second section arriving.
   const a=clamp((vh-s.top)/(vh*.7)),half=slot.offsetWidth/2,side=`calc(${50*(1-a)}% - ${half*(1-a)}px)`;
   ground.style.clipPath=`inset(0px ${side} 0px ${side})`;
   inner.style.transform=`translateY(${vh*.16*(1-a)}px)`;inner.style.opacity=`${clamp((a-.8)*5)}`;
   // Words light up as you read.
   const read=clamp((vh*.8-t.top)/(t.height+vh*.35));
   words.forEach((word,i)=>{word.style.opacity=`${.2+.8*clamp(read*(words.length+6)-i)/1}`;});
  };
  const onScroll=()=>{if(!frame)frame=requestAnimationFrame(draw);};
  draw();
  window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onScroll);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onScroll);};
 },[]);
 return null;
}
