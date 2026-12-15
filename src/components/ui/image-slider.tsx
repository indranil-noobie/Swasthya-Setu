'use client';

import * as React from 'react';
import {AnimatePresence,motion} from 'motion/react';
import {cn} from '@/lib/utils';

interface ImageSliderProps extends React.HTMLAttributes<HTMLDivElement>{images:string[];interval?:number}

const ImageSlider=React.forwardRef<HTMLDivElement,ImageSliderProps>(function ImageSlider(
 {images,interval=5000,className,...props},ref,
){
 const [currentIndex,setCurrentIndex]=React.useState(0);
 React.useEffect(()=>{
  if(images.length<2)return;
  const timer=window.setInterval(()=>setCurrentIndex(index=>(index+1)%images.length),interval);
  return()=>window.clearInterval(timer);
 },[images.length,interval]);
 if(images.length===0)return <div ref={ref} className={cn('login-slider',className)} {...props}/>;
 return <div ref={ref} className={cn('login-slider',className)} {...props}>
  <AnimatePresence initial={false}>
   <motion.img key={images[currentIndex]} src={images[currentIndex]} alt={`CareBridge healthcare image ${currentIndex+1}`} initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}} transition={{duration:.7,ease:'easeInOut'}} className="login-slider-image"/>
  </AnimatePresence>
  <div className="login-slider-shade"/>
  <div className="login-slider-copy"><span className="login-slider-kicker">CAREBRIDGE AI</span><h2>One connected health story.</h2><p>Keep important health information together and bring useful context to every care visit.</p></div>
  <div className="login-slider-dots" aria-label="Choose featured image">{images.map((image,index)=><button key={image} type="button" onClick={()=>setCurrentIndex(index)} aria-label={`Go to slide ${index+1}`} aria-current={currentIndex===index} className={currentIndex===index?'active':''}/>)}</div>
 </div>;
});
ImageSlider.displayName='ImageSlider';
export {ImageSlider};
