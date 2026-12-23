// Ported from AdminCN v1.0.0 (shadcn/studio, MIT). Tokens namespaced to ad-*.
'use client'

import { Radio as RadioPrimitive } from '@base-ui/react/radio'
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group'

import { cn } from '@/shared/lib/utils'

function RadioGroup({ className, ...props }: RadioGroupPrimitive.Props) {
  return <RadioGroupPrimitive data-slot='radio-group' className={cn('grid w-full gap-3', className)} {...props} />
}

function RadioGroupItem({ className, ...props }: RadioPrimitive.Root.Props) {
  return (
    <RadioPrimitive.Root
      data-slot='radio-group-item'
      className={cn(
        'group/radio-group-item peer border-ad-input focus-visible:border-ad-ring focus-visible:ring-ad-ring/50 aria-invalid:border-ad-destructive aria-invalid:ring-ad-destructive/20 aria-invalid:aria-checked:border-ad-primary dark:bg-ad-input/30 dark:aria-invalid:border-ad-destructive/50 dark:aria-invalid:ring-ad-destructive/40 data-checked:border-ad-primary data-checked:bg-ad-primary data-checked:text-ad-primary-foreground dark:data-checked:bg-ad-primary relative flex aspect-square size-4 shrink-0 rounded-full border outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3',
        className
      )}
      {...props}
    >
      <RadioPrimitive.Indicator data-slot='radio-group-indicator' className='flex size-4 items-center justify-center'>
        <span className='bg-ad-primary-foreground absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full' />
      </RadioPrimitive.Indicator>
    </RadioPrimitive.Root>
  )
}

export { RadioGroup, RadioGroupItem }
