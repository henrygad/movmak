import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function VisitorRegistrationLoading() {
  return <main className="page-shell" aria-busy="true" aria-live="polite">
    <span className="sr-only">Checking your visitor invitation.</span>
    <Card className="w-full max-w-xl gap-0 border-white/90 bg-white/80 py-0 shadow-[0_24px_80px_rgba(25,38,29,0.13)] ring-black/5 backdrop-blur-2xl">
      <CardHeader className="border-b border-black/5 px-5 py-6 sm:px-8">
        <div className="flex items-center gap-3"><Skeleton className="size-12 rounded-xl" /><div className="space-y-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-5 w-44" /></div></div>
        <div className="mt-6 space-y-3"><Skeleton className="h-3 w-28" /><Skeleton className="h-8 w-64 max-w-full" /><Skeleton className="h-4 w-full max-w-sm" /></div>
        <div className="mt-5 grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((item) => <div className="space-y-2" key={item}><Skeleton className="h-3 w-20 bg-emerald-100" /><Skeleton className="h-4 w-32 bg-emerald-100" /></div>)}
        </div>
      </CardHeader>
      <CardContent className="grid gap-5 px-5 py-6 sm:px-8">
        <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-12 w-full rounded-xl" /></div>
        <div className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-12 w-full rounded-xl" /><Skeleton className="h-3 w-56 max-w-full" /></div>
        <Skeleton className="h-px w-full rounded-none" />
        <div className="flex items-center justify-between gap-4"><div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-3 w-48 max-w-full" /></div><Skeleton className="h-11 w-32 rounded-xl" /></div>
      </CardContent>
      <CardFooter className="border-t border-black/5 bg-slate-50/70 p-5 sm:p-6"><Skeleton className="h-12 w-full rounded-xl" /></CardFooter>
    </Card>
  </main>;
}
