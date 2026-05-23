import { NyanLoading } from '@/shared/components/ui';

/**
 * Global Loading UI - Simplified to Nyan Cat Spinner
 */
export default function Loading() {
  return (
    <div className="fixed inset-0 z-[99999] bg-black/20 backdrop-blur-xl flex items-center justify-center">
      <NyanLoading />
    </div>
  );
}
