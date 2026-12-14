import { Skeleton } from "@/components/ui/skeleton"

function QuickActionSkeleton() {
  return (
    <div className="grid min-h-20 grid-cols-[auto_1fr_auto] items-center gap-3 rounded-2xl border border-white/90 bg-white/70 p-4 shadow-sm">
      <Skeleton className="size-10 rounded-xl" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-36 max-w-full" />
      </div>
      <Skeleton className="size-5 rounded-full" />
    </div>
  )
}

export default function ResidentDashboardLoading() {
  return (
    <main className="content-shell" aria-busy="true" aria-label="Loading resident dashboard">
      <section className="card">
        <Skeleton className="h-3 w-28" />
        <div className="mt-4 flex items-center gap-4">
          <Skeleton className="size-14 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-7 w-56 max-w-full" />
            <Skeleton className="h-4 w-44 max-w-full" />
          </div>
        </div>
        <Skeleton className="mt-5 h-4 w-full max-w-xl" />
        <Skeleton className="mt-2 h-4 w-3/4 max-w-lg" />
      </section>

      <section className="card resident-pass-card mt-6">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-36" />
          </div>
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
        <div className="mx-auto mt-7 flex max-w-sm flex-col items-center">
          <Skeleton className="aspect-square w-52 rounded-2xl sm:w-60" />
          <Skeleton className="mt-5 h-5 w-44" />
          <Skeleton className="mt-3 h-4 w-60 max-w-full" />
        </div>
      </section>

      <section className="resident-quick-actions mt-6 grid gap-3 sm:grid-cols-3">
        <QuickActionSkeleton />
        <QuickActionSkeleton />
        <QuickActionSkeleton />
      </section>

      <section className="card mt-6">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-48 max-w-full" />
          </div>
          <Skeleton className="h-9 w-20 rounded-xl" />
        </div>
        <div className="mt-5 space-y-3">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="card"><Skeleton className="h-3 w-28" /><Skeleton className="mt-3 h-6 w-40" /><Skeleton className="mt-3 h-4 w-full" /></div>
        <div className="card"><Skeleton className="h-3 w-28" /><Skeleton className="mt-3 h-6 w-44" /><Skeleton className="mt-3 h-4 w-full" /></div>
      </section>
    </main>
  )
}
