// Ported from AdminCN v1.0.0 (shadcn/studio, MIT). Tokens namespaced to ad-*.
import * as React from 'react'

import { Input as InputPrimitive } from '@base-ui/react/input'

import { cn } from '@/shared/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <InputPrimitive
      type={type}
      data-slot='input'
      className={cn(
        'border-ad-input file:text-ad-foreground placeholder:text-ad-muted-foreground focus-visible:border-ad-ring focus-visible:ring-ad-ring/50 aria-invalid:border-ad-destructive aria-invalid:ring-ad-destructive/20 dark:bg-ad-input/30 dark:aria-invalid:border-ad-destructive/50 dark:aria-invalid:ring-ad-destructive/40 h-9 w-full min-w-0 rounded-md border bg-transparent px-2.5 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-3 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3 md:text-sm',
        className
      )}
      {...props}
    />
  )
}

export { Input }
