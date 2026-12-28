import { useId, useState } from 'react';
import { Upload } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  onFiles: (f: File[]) => void;
  multiple?: boolean;
  accept?: string;
  label: string;
  hint?: string;
  compact?: boolean;
  disabled?: boolean;
}

export function DropZone({ onFiles, multiple, accept = 'image/*,video/*,audio/*', label, hint, compact, disabled }: Props) {
  const [over, setOver] = useState(false);
  const id = useId();
  const take = (l: FileList | null) => {
    if (l?.length && !disabled) onFiles(multiple ? [...l] : [l[0]]);
  };
  return (
    <div>
      <input
        id={id}
        type="file"
        className="peer sr-only"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          take(e.target.files);
          e.target.value = '';
        }}
      />
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files);
        }}
        className={cn(
          'surface block cursor-pointer rounded-3xl border-2 border-dashed text-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand',
          compact ? 'px-4 py-8' : 'px-6 py-16',
          over ? 'border-brand bg-brand-soft' : 'border-brand-line hover:border-brand',
          disabled && 'pointer-events-none opacity-50',
        )}
      >
        <Upload className={cn('mx-auto text-brand', compact ? 'h-6 w-6' : 'h-9 w-9')} aria-hidden />
        <span className="mt-4 block font-display text-lg font-medium">{label}</span>
        {hint && <span className="mx-auto mt-1.5 block max-w-md text-sm text-muted-foreground">{hint}</span>}
      </label>
    </div>
  );
}
