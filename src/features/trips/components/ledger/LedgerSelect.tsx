import { type ComponentProps } from 'react';

import { ChevronDown } from 'lucide-react';

import { cn } from '@/lib/utils';

const FIELD =
  'border-input bg-card focus:border-ring h-11 w-full rounded-xl border px-3.5 text-base outline-none md:text-sm';

export default function LedgerSelect({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className="relative min-w-0">
      <select className={cn(FIELD, 'appearance-none pr-11', className)} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden
        strokeWidth={2}
        className="text-foreground pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2"
      />
    </div>
  );
}
