import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, LockKeyhole, ShieldCheck } from "lucide-react";
import { MovmakLogo } from "@/components/movmak-logo";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function AuthShell({ eyebrow, title, description, children, footer, backHref = "/login", backLabel = "Choose another account" }: {
  eyebrow?: string;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return <main className="relative min-h-dvh min-w-0 bg-stone-100 px-3 py-4 sm:px-6 sm:py-8 lg:grid lg:place-items-center lg:px-10">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-emerald-300/30 blur-3xl" />
    <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-24 size-96 rounded-full bg-emerald-900/15 blur-3xl" />
    </div>
    <section className="relative mx-auto grid w-full min-w-0 max-w-6xl grid-cols-1 rounded-2xl sm:overflow-hidden sm:rounded-[2rem] sm:border sm:border-white/80 sm:bg-white/45 sm:shadow-[0_32px_100px_-45px_rgba(15,23,42,0.45)] sm:backdrop-blur-2xl lg:min-h-[690px] lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
      <div className="relative hidden overflow-hidden bg-[linear-gradient(145deg,#053d2e,#075f44_55%,#0d7a57)] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div aria-hidden="true" className="absolute -right-20 top-20 size-72 rounded-full border border-emerald-200/15 bg-white/5" />
        <div aria-hidden="true" className="absolute -bottom-20 -left-16 size-80 rounded-full border border-emerald-200/15 bg-black/10" />
        <Link className="relative w-fit" href="/" aria-label="Movmak home"><MovmakLogo theme="light" size="large" /></Link>
        <div className="relative max-w-md">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-200">Simple for people. Strict behind the scenes.</p>
          <h2 className="mt-5 text-4xl font-black leading-[1.08] tracking-[-0.04em] xl:text-5xl">Move through the gate with confidence.</h2>
          <p className="mt-5 max-w-sm text-base leading-7 text-emerald-50/75">One secure place for residents, Security teams, visitor passes and accountable gate activity.</p>
          <div className="mt-9 grid gap-3">
            <TrustPoint icon={<ShieldCheck />} text="Role-based access for every account" />
            <TrustPoint icon={<LockKeyhole />} text="Protected authentication and private records" />
            <TrustPoint icon={<CheckCircle2 />} text="Clear approval and access status" />
          </div>
        </div>
        <p className="relative text-xs text-emerald-100/55">Movmak by Zeerol</p>
      </div>

      <div className="flex min-w-0 items-center justify-center sm:p-8 lg:p-10 xl:p-14">
        <Card className="w-full min-w-0 max-w-md gap-0 border-white/90 bg-white/80 py-0 shadow-[0_20px_70px_-38px_rgba(15,23,42,0.45)] backdrop-blur-xl">
          <CardHeader className="min-w-0 grid-cols-1 px-4 pb-0 pt-4 sm:px-8 sm:pt-8">
            <div className="flex min-w-0 items-center justify-between gap-2 sm:gap-4">
              <Link className="inline-flex min-h-11 min-w-0 items-center gap-2 rounded-xl px-2 text-sm font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-950" href={backHref}><ArrowLeft className="size-4 shrink-0" />{backLabel}</Link>
              <Link className="shrink-0 lg:hidden" href="/" aria-label="Movmak home"><MovmakLogo iconOnly size="small" /></Link>
            </div>
            <div className="mt-4 sm:mt-7">
              {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
              <h1 className="text-2xl font-black tracking-[-0.035em] text-slate-950 sm:text-3xl">{title}</h1>
              {description ? <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p> : null}
            </div>
          </CardHeader>
          <CardContent className="min-w-0 px-4 pb-5 pt-2 [overflow-wrap:anywhere] sm:px-8 sm:pb-8">{children}{footer ? <div className="mt-5 border-t border-slate-200 pt-4 text-center text-sm text-slate-600">{footer}</div> : null}<p className="mt-5 text-center text-xs leading-5 text-slate-600">Protected by secure authentication. Movmak will never ask you to share your OTP.<br /><Link className="hover:text-slate-950" href="/privacy">Privacy</Link> · <Link className="hover:text-slate-950" href="/terms">Terms</Link></p></CardContent>
        </Card>
      </div>
    </section>
  </main>;
}

function TrustPoint({ icon, text }: { icon: ReactNode; text: string }) {
  return <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3 text-sm font-semibold text-emerald-50 backdrop-blur"><span className="text-emerald-300 [&>svg]:size-5">{icon}</span>{text}</div>;
}
