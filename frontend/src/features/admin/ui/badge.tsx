// Ported from AdminCN v1.0.0 (shadcn/studio, MIT). Tokens namespaced to ad-*.
import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/shared/lib/utils'

const badgeVariants = cva(
  'group/badge focus-visible:border-ad-ring focus-visible:ring-ad-ring/50 aria-invalid:border-ad-destructive aria-invalid:ring-ad-destructive/20 dark:aria-invalid:ring-ad-destructive/40 inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:ring-[3px] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:pointer-events-none [&>svg]:size-3!',
  {
    variants: {
      variant: {
        default: 'bg-ad-primary text-ad-primary-foreground [a]:hover:bg-ad-primary/80',
        secondary: 'bg-ad-secondary text-ad-secondary-foreground [a]:hover:bg-ad-secondary/80',
        destructive:
          'bg-ad-destructive/10 text-ad-destructive focus-visible:ring-ad-destructive/20 dark:bg-ad-destructive/20 dark:focus-visible:ring-ad-destructive/40 [a]:hover:bg-ad-destructive/20',
        outline: 'border-ad-border text-ad-foreground [a]:hover:bg-ad-muted [a]:hover:text-ad-muted-foreground',
        ghost: 'hover:bg-ad-muted hover:text-ad-muted-foreground dark:hover:bg-ad-muted/50',
        link: 'text-ad-primary underline-offset-4 hover:underline'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
)

function Badge({
  className,
  variant = 'default',
  render,
  ...props
}: useRender.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>(
      {
        className: cn(badgeVariants({ variant }), className)
      },
      props
    ),
    render,
    state: {
      slot: 'badge',
      variant
    }
  })
}

export { Badge, badgeVariants }
