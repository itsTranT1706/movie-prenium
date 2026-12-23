// Ported from AdminCN v1.0.0 (shadcn/studio, MIT). Tokens namespaced to ad-*.
import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/shared/lib/utils'

const buttonVariants = cva(
  "group/button focus-visible:border-ad-ring focus-visible:ring-ad-ring/50 aria-invalid:border-ad-destructive aria-invalid:ring-ad-destructive/20 dark:aria-invalid:border-ad-destructive/50 dark:aria-invalid:ring-ad-destructive/40 inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:ring-3 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-3 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-ad-primary text-ad-primary-foreground hover:bg-ad-primary/80',
        outline:
          'border-ad-border bg-ad-background hover:bg-ad-muted hover:text-ad-foreground aria-expanded:bg-ad-muted aria-expanded:text-ad-foreground dark:border-ad-input dark:bg-ad-input/30 dark:hover:bg-ad-input/50 shadow-xs',
        secondary:
          'bg-ad-secondary text-ad-secondary-foreground aria-expanded:bg-ad-secondary aria-expanded:text-ad-secondary-foreground hover:bg-[color-mix(in_oklch,var(--ad-secondary),var(--ad-foreground)_5%)]',
        ghost:
          'hover:bg-ad-muted hover:text-ad-foreground aria-expanded:bg-ad-muted aria-expanded:text-ad-foreground dark:hover:bg-ad-muted/50',
        destructive:
          'bg-ad-destructive/10 text-ad-destructive hover:bg-ad-destructive/20 focus-visible:border-ad-destructive/40 focus-visible:ring-ad-destructive/20 dark:bg-ad-destructive/20 dark:hover:bg-ad-destructive/30 dark:focus-visible:ring-ad-destructive/40',
        link: 'text-ad-primary underline-offset-4 hover:underline'
      },
      size: {
        default:
          'h-9 gap-1.5 px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),8px)] px-2 text-xs in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 gap-1 rounded-[min(var(--radius-md),10px)] px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5',
        lg: 'h-10 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        icon: 'size-9',
        'icon-xs':
          "size-6 rounded-[min(var(--radius-md),8px)] in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-md',
        'icon-lg': 'size-10'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive data-slot='button' className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
