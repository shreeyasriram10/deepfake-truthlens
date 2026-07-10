import { cn } from '@/lib/utils';

interface AuroraProps {
  className?: string;
  variant?: 'default' | 'warm';
}

export function Aurora({ className, variant = 'default' }: AuroraProps) {
  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      <div
        className={cn(
          'absolute -top-1/3 left-1/4 h-[60vh] w-[60vh] rounded-full blur-[120px] animate-aurora',
          variant === 'default' ? 'bg-cyan-glow/20' : 'bg-violet-glow/25',
        )}
      />
      <div
        className={cn(
          'absolute top-1/4 -right-1/4 h-[55vh] w-[55vh] rounded-full blur-[120px] animate-blob',
          variant === 'default' ? 'bg-violet-glow/20' : 'bg-pink-500/20',
        )}
      />
      <div className="absolute bottom-0 left-1/3 h-[40vh] w-[40vh] rounded-full bg-cyan-neon/10 blur-[100px] animate-aurora [animation-delay:3s]" />
    </div>
  );
}
