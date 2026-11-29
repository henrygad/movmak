import Image from "next/image";
import Link from "next/link";

const steps = [
  { number: "01", title: "Resident invites", copy: "The resident chooses the visit reason and how many companions are allowed." },
  { number: "02", title: "Visitor gets a QR", copy: "The visitor registers from the shared link or receives a QR created by the resident." },
  { number: "03", title: "Security decides", copy: "Security scans, reviews the details, and manually allows or denies entry." },
];

export default function Home() {
  return <main className="overflow-hidden bg-[#f8faf8] text-slate-950">
    <header className="landing-nav">
      <Link className="wordmark" href="/"><span className="wordmark-mark">M</span><span>Movmak</span></Link>
      <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex" aria-label="Main navigation"><a href="#how-it-works">How it works</a><a href="#for-everyone">Who it helps</a><a href="#security">Security</a></nav>
      <div className="flex items-center gap-2"><Link className="button-ghost" href="/login">Sign in</Link><Link className="button-primary" href="/signup/admin">Get started</Link></div>
    </header>

    <section className="relative mx-auto grid min-h-[720px] max-w-[1440px] items-center gap-10 px-5 pb-16 pt-20 sm:px-8 lg:grid-cols-[0.82fr_1.18fr] lg:px-12 lg:pt-12">
      <div className="relative z-10 max-w-xl landing-rise">
        <p className="landing-pill"><span className="size-2 rounded-full bg-emerald-500" />Simple for people. Strict behind the scenes.</p>
        <h1 className="mt-7 text-5xl font-black leading-[0.98] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-7xl">Know who is coming. Know who is inside.</h1>
        <p className="mt-7 max-w-lg text-lg leading-8 text-slate-600">Movmak gives estates and organizations a clear visitor journey—from invitation to gate decision, check-in, and checkout.</p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row"><Link className="button-primary px-7" href="/signup/admin">Set up your estate</Link><a className="button-secondary px-7" href="#how-it-works">See how it works</a></div>
        <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-200 pt-6 text-sm"><div><strong className="block text-2xl text-slate-950">3</strong><span className="text-slate-500">clear roles</span></div><div><strong className="block text-2xl text-slate-950">1</strong><span className="text-slate-500">live record</span></div><div><strong className="block text-2xl text-slate-950">24/7</strong><span className="text-slate-500">gate visibility</span></div></div>
      </div>
      <div className="relative lg:-mr-20 landing-float"><div className="absolute -inset-8 rounded-full bg-emerald-200/40 blur-3xl" /><Image priority className="relative w-full rounded-[2rem] border border-white/80 object-cover shadow-[0_35px_100px_-38px_rgba(4,47,35,0.45)]" src="/images/movmak-estate-hero.png" width={1672} height={941} alt="A visitor presenting a Movmak QR while estate Security reviews the visit" /><div className="landing-status-card bottom-5 left-5"><span className="flex size-10 items-center justify-center rounded-full bg-emerald-100 text-lg">✓</span><div><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Gate decision</p><p className="font-bold">Entry recorded</p></div></div></div>
    </section>

    <section id="how-it-works" className="bg-slate-950 px-5 py-24 text-white sm:px-8"><div className="mx-auto max-w-6xl"><p className="eyebrow text-emerald-300">One accountable flow</p><h2 className="mt-4 max-w-2xl text-4xl font-black tracking-tight sm:text-5xl">From “I am expecting someone” to a complete visit record.</h2><div className="mt-14 grid gap-5 md:grid-cols-3">{steps.map((step) => <article className="rounded-3xl border border-white/10 bg-white/[0.05] p-7 transition hover:-translate-y-1 hover:border-emerald-400/40" key={step.number}><span className="font-mono text-sm text-emerald-300">{step.number}</span><h3 className="mt-8 text-2xl font-bold">{step.title}</h3><p className="mt-3 leading-7 text-slate-300">{step.copy}</p></article>)}</div></div></section>

    <section id="for-everyone" className="mx-auto max-w-6xl px-5 py-24 sm:px-8"><div className="text-center"><p className="eyebrow">Built around real estate life</p><h2 className="mx-auto mt-3 max-w-3xl text-4xl font-black tracking-tight sm:text-5xl">The right experience for every person at the gate.</h2></div><div className="mt-14 grid gap-6 md:grid-cols-3"><article className="landing-role-card"><span className="landing-role-icon">⌂</span><h3>Residents</h3><p>Invite a visitor in seconds, set the reason and companion limit, then receive gate updates.</p></article><article className="landing-role-card"><span className="landing-role-icon">◇</span><h3>Security</h3><p>Review QR details, contact the resident, record the gate decision, and see everyone inside.</p></article><article className="landing-role-card"><span className="landing-role-icon">▦</span><h3>Administrators</h3><p>Manage approved members, view visitor history, print reports, and maintain accountability.</p></article></div></section>

    <section id="security" className="px-5 pb-24 sm:px-8"><div className="mx-auto grid max-w-6xl gap-10 rounded-[2rem] bg-emerald-800 p-8 text-white sm:p-12 lg:grid-cols-2 lg:items-center"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">Designed for accountability</p><h2 className="mt-4 text-4xl font-black tracking-tight">A digital register that supports—not replaces—human judgment.</h2></div><ul className="grid gap-4 text-emerald-50"><li className="landing-check">Organization-level access controls</li><li className="landing-check">Manual Security decision after every QR scan</li><li className="landing-check">Recorded check-in, checkout, and corrections</li><li className="landing-check">No personal details inside QR codes</li></ul></div></section>

    <section className="border-y border-slate-200 bg-white px-5 py-20 text-center sm:px-8"><p className="eyebrow">Ready to leave the paper register behind?</p><h2 className="mx-auto mt-4 max-w-3xl text-4xl font-black tracking-tight sm:text-5xl">Give your estate a clearer front desk.</h2><div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"><Link className="button-primary px-8" href="/signup/admin">Create an organization</Link><Link className="button-secondary px-8" href="/login">Sign in to Movmak</Link></div></section>
    <footer className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8"><div className="wordmark"><span className="wordmark-mark">M</span><span>Movmak</span></div><div className="flex flex-wrap items-center gap-5"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><p>Visitor management by Zeerol.</p></div></footer>
  </main>;
}
