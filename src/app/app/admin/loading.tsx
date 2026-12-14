import { Skeleton } from "@/components/ui/skeleton"

function MetricSkeleton() {
  return (
    <div className="admin-stat-card">
      <Skeleton className="size-16 shrink-0 rounded-xl" />
      <div className="flex-1 space-y-3">
        <Skeleton className="h-4 w-24 max-w-full" />
        <Skeleton className="h-8 w-12" />
      </div>
    </div>
  )
}

function ActivitySkeleton() {
  return (
    <div className="admin-timeline-row">
      <i className="admin-timeline-dot" />
      <Skeleton className="size-11 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-4 w-36 max-w-full" />
        <Skeleton className="h-3 w-48 max-w-full" />
      </div>
      <Skeleton className="h-3 w-14 shrink-0" />
    </div>
  )
}

function AttentionSkeleton() {
  return (
    <div className="flex min-h-16 items-center gap-3 border-b border-black/10 px-1 py-2 last:border-b-0">
      <Skeleton className="size-11 shrink-0 rounded-xl" />
      <Skeleton className="h-5 w-5" />
      <Skeleton className="h-4 flex-1" />
      <Skeleton className="size-5 rounded-full" />
    </div>
  )
}

export default function AdminDashboardLoading() {
  return (
    <main className="content-shell admin-overview" aria-busy="true" aria-label="Loading administrator dashboard">
      <section className="admin-overview-heading">
        <div className="space-y-2">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
        <Skeleton className="h-7 w-40 rounded-full" />
      </section>

      <section className="admin-stat-grid" aria-label="Loading visitor overview">
        <MetricSkeleton />
        <MetricSkeleton />
        <MetricSkeleton />
        <MetricSkeleton />
      </section>

      <section className="admin-dashboard-grid">
        <article className="admin-glass-panel admin-live-panel">
          <div className="admin-panel-heading">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-14" />
          </div>
          <div className="admin-timeline">
            <ActivitySkeleton />
            <ActivitySkeleton />
            <ActivitySkeleton />
          </div>
        </article>

        <article className="admin-glass-panel">
          <div className="admin-panel-heading"><Skeleton className="h-6 w-40" /></div>
          <div className="mt-2">
            <AttentionSkeleton />
            <AttentionSkeleton />
            <AttentionSkeleton />
          </div>
        </article>

        <article className="admin-glass-panel admin-quick-panel">
          <div className="admin-panel-heading"><Skeleton className="h-6 w-36" /></div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((item) => <div className="grid min-h-24 place-items-center rounded-xl border border-black/10 bg-white/45 p-4" key={item}><Skeleton className="size-8 rounded-lg" /><Skeleton className="mt-2 h-4 w-24" /></div>)}
          </div>
        </article>

        <article className="admin-glass-panel admin-gate-panel">
          <div className="admin-panel-heading">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-4 w-14" />
          </div>
          {[0, 1].map((item) => <div className="admin-gate-row" key={item}><Skeleton className="size-11 shrink-0 rounded-xl" /><div className="flex flex-1 items-center justify-between gap-3"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-16" /></div></div>)}
        </article>
      </section>
    </main>
  )
}
