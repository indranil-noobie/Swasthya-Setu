'use client';
import {GradientWave} from '@/components/ui/gradient-wave';

// Kept outside the component so the animation is not rebuilt on every page change.
const colors=['#38bdf8','#ffffff','#38bdf8','#ffffff','#38bdf8','#ffffff'];
const noiseFrequency:[number,number]=[0.0001,0.0009];
const deform={incline:0.5,noiseAmp:250,noiseFlow:5};

export function AppBackground(){
 return <div aria-hidden="true" style={{position:'fixed',inset:0,zIndex:-1,pointerEvents:'none'}}>
  <GradientWave colors={colors} noiseFrequency={noiseFrequency} deform={deform}/>
 </div>;
}
