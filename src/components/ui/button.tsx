import * as React from 'react';
import {cn} from '@/lib/utils';

type Size = 'sm' | 'md' | 'lg' | 'xl';
const sizeClass: Record<Size, string> = {sm: 'cbb-sm', md: '', lg: 'cbb-lg', xl: 'cbb-xl'};

/* Standard button. variant: primary (metal) | secondary (liquid glass) | soft | ghost | danger | link */
export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
 variant?: 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger' | 'link';
 size?: Size;
};
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
 ({className, variant = 'primary', size = 'md', type = 'button', ...props}, ref) =>
  <button ref={ref} type={type} className={cn('cbb', `cbb-${variant}`, sizeClass[size], className)} {...props}/>
);
Button.displayName = 'Button';

/* Transparent frosted-glass pill. Looks best on the animated wave background. */
export type LiquidButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {size?: Size};
export const LiquidButton = React.forwardRef<HTMLButtonElement, LiquidButtonProps>(
 ({className, size = 'xl', type = 'button', ...props}, ref) =>
  <button ref={ref} type={type} className={cn('cbb', 'cbb-liquid', sizeClass[size], className)} {...props}/>
);
LiquidButton.displayName = 'LiquidButton';

/* Glossy metal button. variant: default | primary | success | error | gold | bronze */
export type MetalButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
 variant?: 'default' | 'primary' | 'success' | 'error' | 'gold' | 'bronze';
 size?: Size;
};
export const MetalButton = React.forwardRef<HTMLButtonElement, MetalButtonProps>(
 ({className, variant = 'primary', size = 'md', type = 'button', ...props}, ref) =>
  <button ref={ref} type={type} className={cn('cbb', 'cbb-metal', variant !== 'primary' && `cbb-metal-${variant}`, sizeClass[size], className)} {...props}/>
);
MetalButton.displayName = 'MetalButton';
