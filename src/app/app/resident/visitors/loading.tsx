import { Skeleton } from "@/components/ui/skeleton";

export default function ResidentVisitorsLoading() {
  return <main className="content-shell" aria-busy="true" aria-label="Loading visitor passes">
    <section className="card"><Skeleton className="h-3 w-28" /><Skeleton className="mt-3 h-8 w-48" /><Skeleton className="mt-3 h-4 w-full max-w-lg" /></section>
    <section className="mt-6">
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/90 bg-white/70 p-1.5">
        <Skeleton className="h-11 rounded-lg" /><Skeleton className="h-11 rounded-lg" /><Skeleton className="h-11 rounded-lg" />
      </div>
      <div className="card mt-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row"><div className="space-y-3"><Skeleton className="h-3 w-32" /><Skeleton className="h-7 w-52" /><Skeleton className="h-4 w-full max-w-lg" /></div><Skeleton className="h-12 w-44 rounded-xl" /></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2"><Skeleton className="h-16 rounded-xl" /><Skeleton className="h-16 rounded-xl" /></div>
        <Skeleton className="mt-6 h-44 rounded-2xl" />
      </div>
    </section>
  </main>;
}
