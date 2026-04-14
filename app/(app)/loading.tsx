import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div className="px-4 pt-6 space-y-4">
      <Skeleton className="h-7 w-[60%]" />
      <Skeleton className="h-[120px] w-full rounded-lg" />
      <Skeleton className="h-[120px] w-full rounded-lg" />
    </div>
  );
}
