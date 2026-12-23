// Ported from AdminCN v1.0.0 (shadcn/studio, MIT). Tokens namespaced to ad-*.
import { cn } from '@/shared/lib/utils'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot='skeleton' className={cn('bg-ad-muted animate-pulse rounded-md', className)} {...props} />
}

export { Skeleton }
