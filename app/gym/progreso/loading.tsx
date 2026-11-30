import { Skeleton } from "@/components/ui/skeleton";

export default function ProgresoLoading() {
  return (
    <main className="container mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-6">
      <Skeleton className="h-12 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-10 w-full" />
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </main>
  );
}
