import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';

interface GlowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  /** Render the single child (for example a Link) with the button's styling. */
  asChild?: boolean;
}

const sizes = { sm: 'px-4 py-2 text-sm', md: 'px-6 py-2.5 text-sm', lg: 'px-8 py-3.5 text-base' };
const variants = {
  primary: 'bg-gradient-to-r from-sky-600 to-violet-600 text-white shadow-[0_0_24px_rgba(56,189,248,0.3)] hover:from-sky-500 hover:to-violet-500',
  outline: 'border border-cyan-glow/40 text-cyan-glow hover:border-cyan-glow/80 hover:bg-cyan-glow/10',
  ghost: 'text-foreground/80 hover:bg-white/5 hover:text-foreground',
  danger: 'border border-red-400/40 text-red-300 hover:bg-red-500/10',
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
