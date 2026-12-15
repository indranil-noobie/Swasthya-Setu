'use client';

import * as React from 'react';
import {motion,type HTMLMotionProps,type Variants} from 'motion/react';
import {cn} from '@/lib/utils';

interface GalleryGridCellProps extends HTMLMotionProps<'div'>{index:number}
const spring={type:'spring' as const,stiffness:100,damping:16,mass:.75,restDelta:.005};
const filterVariants:Variants={hidden:{opacity:0,filter:'blur(10px)'},visible:{opacity:1,filter:'blur(0px)'}};
const areaClasses=['gallery-cell-one','gallery-cell-two','gallery-cell-three','gallery-cell-four'];

export const ContainerStagger=React.forwardRef<HTMLDivElement,HTMLMotionProps<'div'>>(({transition,...props},ref)=><motion.div ref={ref} initial="hidden" whileInView="visible" viewport={{once:true}} transition={{staggerChildren:transition?.staggerChildren??.16,delayChildren:transition?.delayChildren??.08,duration:.3,...transition}} {...props}/>);
ContainerStagger.displayName='ContainerStagger';

export const ContainerAnimated=React.forwardRef<HTMLDivElement,HTMLMotionProps<'div'>>(({transition,...props},ref)=><motion.div ref={ref} variants={filterVariants} transition={{...spring,duration:.35,...transition}} {...props}/>);
ContainerAnimated.displayName='ContainerAnimated';

export const GalleryGrid=React.forwardRef<HTMLDivElement,React.HTMLAttributes<HTMLDivElement>>(({className,...props},ref)=><div ref={ref} className={cn('care-gallery-grid',className)} {...props}/>);
GalleryGrid.displayName='GalleryGrid';

export const GalleryGridCell=React.forwardRef<HTMLDivElement,GalleryGridCellProps>(({className,transition,index,...props},ref)=><motion.div ref={ref} initial={{opacity:0,y:12}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{duration:.36,delay:index*.1,...transition}} className={cn('care-gallery-cell',areaClasses[index]||'',className)} {...props}/>);
GalleryGridCell.displayName='GalleryGridCell';
