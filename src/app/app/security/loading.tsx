import { Skeleton } from "@/components/ui/skeleton"

function SecurityActionSkeleton({ primary = false }: { primary?: boolean }) {
  return (
    <div
      className={`rounded-2xl border p-6 shadow-sm ${
        primary
          ? "min-h-44 border-emerald-700/20 bg-emerald-800"
          : "min-h-36 border-white/90 bg-white/70"
      }`}
    >
      <Skeleton className={`size-10 rounded-xl ${primary ? "bg-white/20" : ""}`} />
      <Skeleton className={`mt-5 h-6 w-36 ${primary ? "bg-white/25" : ""}`} />
      <Skeleton className={`mt-3 h-4 w-48 max-w-full ${primary ? "bg-white/20" : ""}`} />
    </div>
  )
}

export default function SecurityDashboardLoading() {
  return (
    <main className="content-shell" aria-busy="true" aria-label="Loading security dashboard">
      <section className="card security-dashboard-hero">
        <div className="flex items-center gap-4">
          <Skeleton className="size-14 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-8 w-40" />
          </div>
        </div>
        <Skeleton className="mt-5 h-4 w-full max-w-lg" />
        <Skeleton className="mt-2 h-4 w-2/3 max-w-md" />
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="sm:col-span-2 xl:col-span-4">
          <SecurityActionSkeleton primary />
        </div>
        <SecurityActionSkeleton />
        <SecurityActionSkeleton />
        <SecurityActionSkeleton />
        <SecurityActionSkeleton />
        <SecurityActionSkeleton />
        <SecurityActionSkeleton />
        <SecurityActionSkeleton />
      </section>

      <section className="card mt-6">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-3 h-6 w-36" />
        <Skeleton className="mt-3 h-4 w-full max-w-xl" />
        <Skeleton className="mt-5 h-10 w-48 rounded-xl" />
      </section>

      <aside className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
        <Skeleton className="h-4 w-full max-w-lg bg-amber-200/70" />
      </aside>
    </main>
  )
}
