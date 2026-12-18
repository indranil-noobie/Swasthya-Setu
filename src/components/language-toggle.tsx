'use client';
import {useEffect,useState} from 'react';
import {bn} from '@/lib/bn';
import {bnExtra,bnPatterns} from '@/lib/bn-extra';
import {bnMore} from '@/lib/bn-more';
import './language-toggle.css';

const dictionary:Record<string,string>={...bn,...bnExtra,...bnMore};
const digits=(value:string)=>value.replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[Number(d)]);
const months:Record<string,string>={Jan:'জানু',Feb:'ফেব',Mar:'মার্চ',Apr:'এপ্রিল',May:'মে',Jun:'জুন',Jul:'জুলাই',Aug:'আগস্ট',Sep:'সেপ্ট',Sept:'সেপ্ট',Oct:'অক্টো',Nov:'নভে',Dec:'ডিসে'};

function translate(text:string){
 const key=text.replace(/\s+/g,' ').trim();
 if(!key)return text;
 let out=dictionary[key];
 if(!out){
  for(const [pattern,build] of bnPatterns){const found=key.match(pattern);if(found){out=build(found);break;}}
 }
 if(!out){
  let match;
  if((match=key.match(/^Hello, (.+)$/)))out=`নমস্কার, ${match[1]}`;
  else if((match=key.match(/^Blood group (.+)$/)))out=`রক্তের গ্রুপ ${match[1]}`;
  else if(months[key])out=months[key];
  else out=key.replace(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec) (\d{4})\b/g,(_,d,m,y)=>`${digits(d)} ${months[m]} ${digits(y)}`);
 }
 if(out===key)return text;
 return text.match(/^\s*/)![0]+out+text.match(/\s*$/)![0];
}

const attributes=['placeholder','aria-label','title','label'];
type Change={en:string;bn:string};
const STORAGE_KEY='carebridge.language';

export function LanguageToggle({inline=false}:{inline?:boolean}){
 const [bengali,setBengali]=useState(false);
 // Read the saved choice, and follow changes made elsewhere (for example the language setting on the profile page).
 useEffect(()=>{
  const sync=()=>{try{setBengali(localStorage.getItem(STORAGE_KEY)==='bn');}catch{}};
  sync();
  window.addEventListener('swasthya-language',sync);
  window.addEventListener('storage',sync);
  return()=>{window.removeEventListener('swasthya-language',sync);window.removeEventListener('storage',sync);};
 },[]);
 useEffect(()=>{
  if(!bengali)return;
  const texts=new Map<Node,Change>(),attrs=new Map<Element,Record<string,Change>>();
  const skip=(element:Element|null)=>!element||!!element.closest('script,style,textarea,[data-no-translate],.hero__visual');
  const doText=(node:Node)=>{
   const value=node.nodeValue??'',element=node.parentElement;
   if(skip(element)||texts.get(node)?.bn===value)return;
   const next=translate(value);
   if(next===value)return;
   // Keep the stored value of dropdown options in English.
   if(element instanceof HTMLOptionElement&&!element.hasAttribute('value'))element.setAttribute('value',value);
   texts.set(node,{en:value,bn:next});node.nodeValue=next;
  };
  const doAttributes=(element:Element)=>{
   if(skip(element))return;
   for(const name of attributes){
    const value=element.getAttribute(name);
    if(value===null||attrs.get(element)?.[name]?.bn===value)continue;
    const next=translate(value);
    if(next===value)continue;
    attrs.set(element,{...attrs.get(element),[name]:{en:value,bn:next}});element.setAttribute(name,next);
   }
  };
  const walk=(root:Node)=>{
   if(root.nodeType===Node.TEXT_NODE){doText(root);return;}
   if(!(root instanceof Element))return;
   doAttributes(root);root.childNodes.forEach(walk);
  };
  walk(document.body);
  const observer=new MutationObserver(records=>records.forEach(record=>{
   if(record.type==='characterData')doText(record.target);
   else if(record.type==='attributes')doAttributes(record.target as Element);
   else record.addedNodes.forEach(walk);
  }));
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
  document.documentElement.lang='bn';
  return()=>{
   observer.disconnect();document.documentElement.lang='en';
   texts.forEach((change,node)=>{if(node.nodeValue===change.bn)node.nodeValue=change.en;});
   attrs.forEach((changes,element)=>Object.entries(changes).forEach(([name,change])=>{if(element.getAttribute(name)===change.bn)element.setAttribute(name,change.en);}));
  };
 },[bengali]);
 const toggle=()=>{const next=!bengali;setBengali(next);try{localStorage.setItem(STORAGE_KEY,next?'bn':'en');window.dispatchEvent(new Event('swasthya-language'));}catch{}};
 return <button type="button" className={`language-toggle${inline?' language-toggle--inline':''}`} data-no-translate onClick={toggle} lang={bengali?'en':'bn'} aria-label={bengali?'Switch to English':'বাংলায় দেখুন'}>{bengali?'English':'বাংলা'}</button>;
}
