import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '../../utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(
          'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-[13px] font-medium',
          'transition-colors duration-150 focus-visible:outline-none',
          'focus-visible:ring-2 focus-visible:ring-primary-blue',
          'disabled:pointer-events-none disabled:opacity-50',
          {
            'bg-primary-blue text-white hover:bg-primary-blue/90': variant === 'default',
            'bg-critical-red text-white hover:bg-critical-red/90': variant === 'destructive',
            'border border-border bg-panel-secondary text-text-primary hover:bg-panel-elevated': variant === 'outline',
            'bg-panel-elevated text-text-primary hover:bg-panel-elevated/80': variant === 'secondary',
            'text-text-secondary hover:bg-panel-elevated hover:text-text-primary': variant === 'ghost',
            'text-primary-blue underline-offset-4 hover:underline': variant === 'link',
            'h-9 px-3.5 py-1.5': size === 'default',
            'h-8 px-3 text-xs': size === 'sm',
            'h-10 px-5': size === 'lg',
            'h-8 w-8': size === 'icon',
          },
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
export { Button };
