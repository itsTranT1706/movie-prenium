// Ported from AdminCN v1.0.0 (shadcn/studio, MIT). Tokens namespaced to ad-*.
import * as React from 'react'

import { cn } from '@/shared/lib/utils'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot='textarea'
      className={cn(
        'border-ad-input placeholder:text-ad-muted-foreground focus-visible:border-ad-ring focus-visible:ring-ad-ring/50 aria-invalid:border-ad-destructive aria-invalid:ring-ad-destructive/20 dark:bg-ad-input/30 dark:aria-invalid:border-ad-destructive/50 dark:aria-invalid:ring-ad-destructive/40 flex field-sizing-content min-h-16 w-full rounded-md border bg-transparent px-2.5 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3 md:text-sm',
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
