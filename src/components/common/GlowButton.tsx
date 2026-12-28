import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';

interface GlowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'inverse' | 'ghost' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  /** Render the single child (for example a Link) with the button's styling. */
  asChild?: boolean;
}

const sizes = { sm: 'px-4 py-2 text-sm', md: 'px-6 py-2.5 text-sm', lg: 'px-8 py-3.5 text-base' };
const variants = {
  primary: 'bg-brand text-white shadow-sm hover:bg-brand-strong',
  inverse: 'bg-white text-brand hover:bg-brand-soft',
  outline: 'border border-brand-line bg-card text-brand hover:border-brand hover:bg-brand-soft',
  ghost: 'text-foreground/80 hover:bg-secondary hover:text-foreground',
  danger: 'border border-fake-line bg-card text-fake hover:bg-fake-soft',
};

export const GlowButton = forwardRef<HTMLButtonElement, GlowButtonProps>(({ className, variant = 'primary', size = 'md', asChild, type, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : (type ?? 'button')}
      className={cn('inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-300 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50', sizes[size], variants[variant], className)}
      {...props}
    />
  );
});
GlowButton.displayName = 'GlowButton';
