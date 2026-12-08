import * as React from 'react';
import {cva,type VariantProps} from 'class-variance-authority';

const buttonVariants=cva('btn inline-flex items-center justify-center gap-2 font-semibold focus-visible:outline disabled:pointer-events-none',{variants:{variant:{default:'primary',outline:'secondary'}},defaultVariants:{variant:'default'}});
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>,VariantProps<typeof buttonVariants>{}
export const Button=React.forwardRef<HTMLButtonElement,ButtonProps>(({variant,className,...props},ref)=> <button ref={ref} className={buttonVariants({variant,className})} {...props}/>);
Button.displayName='Button';
