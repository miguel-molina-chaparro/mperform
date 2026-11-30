import { Skeleton } from "@/components/ui/skeleton";

export default function GymLoading() {
  return (
    <main className="container mx-auto max-w-7xl space-y-8 px-4 py-8 md:px-6">
      <Skeleton className="h-12 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Skeleton className="h-96" />
        <Skeleton className="h-64" />
      </div>
      <Skeleton className="h-72 w-full" />
    </main>
  );
}
