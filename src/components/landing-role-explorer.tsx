import { ArrowDownRight, ArrowRight, Bell, CalendarDays, CarFront, Check, CircleAlert, DoorOpen, House, QrCode, ShieldCheck, UsersRound } from "lucide-react";

function AdminPreview() {
  return <div className="demo-desktop" aria-label="Illustrative administrator dashboard preview with sample figures">
    <div className="demo-desktop-sidebar"><div className="demo-brand"><span className="demo-brand-mark">M</span>Movmak</div><div className="demo-estate">⌂ &nbsp;Palm Grove Estate <span>⌄</span></div><nav>{["Overview", "Visitors", "Members", "Resident access", "Vehicles", "Security reports", "Restrictions", "Audit log", "Reports", "Settings"].map((label, i) => <div className={i === 0 ? "active" : ""} key={label}><span>{["⌂", "♧", "♙", "◇", "▱", "!", "⊘", "≋", "▥", "⚙"][i]}</span>{label}</div>)}</nav></div>
    <div className="demo-desktop-main"><div className="demo-desktop-top"><span>Overview</span><span className="demo-live"><i /> Live sample</span><Bell aria-hidden="true" /><b>EO</b></div><div className="demo-dash-heading"><div><h3>Good morning, Emeka</h3><p>Here is today at Palm Grove Estate.</p></div><span>Sample dashboard</span></div><div className="demo-stats"><div><CalendarDays /><small>Expected</small><strong>12</strong></div><div><UsersRound /><small>Inside</small><strong>8</strong></div><div><DoorOpen /><small>Left today</small><strong>34</strong></div><div><CircleAlert /><small>Pending approvals</small><strong>3</strong></div></div><div className="demo-dash-content"><section><h4>Live gate activity</h4>{[["Adebayo Olumide", "Checked in at Main Gate", "10:42 AM"], ["Lagos Ride Services", "Vehicle entry at Main Gate", "10:28 AM"], ["Chinwe Nwosu", "Checked out at North Gate", "10:17 AM"]].map(([name, detail, time], i) => <div className="demo-activity" key={name}><i data-index={i} /><span><b>{name}</b><small>{detail}</small></span><time>{time}</time></div>)}</section><section><h4>Needs attention</h4>{[["2", "residents awaiting approval"], ["1", "vehicle awaiting verification"], ["1", "open security report"]].map(([count, label]) => <div className="demo-attention" key={label}><span>{count}</span>{label}<ArrowRight /></div>)}</section></div></div>
  </div>;
}

function PhonePreview({ role }: { role: "Resident" | "Security" }) {
  const isResident = role === "Resident";
  return <div className="demo-phone" aria-label={`Illustrative ${role.toLowerCase()} phone dashboard preview with sample content`}>
    <div className="demo-phone-island" />
    <div className="demo-phone-screen"><div className="demo-phone-status"><span>9:41</span><span>●●● ▰</span></div><header><div><small>Palm Grove Estate</small><h3>{isResident ? "Good morning, Ada" : "Main Gate"}</h3></div><Bell aria-hidden="true" /></header>
      {isResident ? <><div className="demo-pass-card"><div className="demo-pass-title"><span>Your pass</span><span>Renews in 04:32</span></div><div className="demo-qr" aria-hidden="true"><QrCode /></div><small>Show this QR to Security</small></div><button className="demo-phone-action"><UsersRound />Invite a visitor <ArrowRight /></button><div className="demo-phone-section"><h4>Gate updates</h4><p><DoorOpen /> Visitor arrived at Main Gate <small>10:42 AM</small></p><p><Check /> Resident pass renewed <small>9:15 AM</small></p></div></> : <><div className="demo-security-scan"><QrCode /><b>Scan a pass</b><small>Review visitor or resident entry</small></div><button className="demo-phone-action"><UsersRound />Visitors inside <span>8</span></button><div className="demo-phone-section"><h4>Gate activity</h4><p><Check /> Visitor checked in <small>10:42 AM</small></p><p><CarFront /> Resident vehicle verified <small>10:28 AM</small></p></div></>}
      <div className="demo-phone-nav"><span><House />Home</span><span><UsersRound />{isResident ? "Visitors" : "Inside"}</span><span><ShieldCheck />Settings</span></div>
    </div>
  </div>;
}

export function LandingRoleExplorer() {
  return <div className="landing-product-previews">
    <div className="landing-preview-intro"><span><Check /> Real workflows</span><span><Check /> Clear actions</span><span><Check /> Each role has its own view</span></div>
    <section className="landing-admin-preview"><div className="preview-section-heading"><div><p className="landing-kicker">Administrator · Desktop</p><h3>See the whole entrance at a glance.</h3><p>Review live activity, pending work and organization access in one desktop workspace.</p></div><ArrowDownRight aria-hidden="true" /></div><AdminPreview /></section>
    <div className="landing-mobile-previews"><section><div className="preview-section-heading"><div><p className="landing-kicker">Resident · iPhone</p><h3>A pass and visitor actions, close at hand.</h3></div><ArrowDownRight aria-hidden="true" /></div><PhonePreview role="Resident" /></section><section><div className="preview-section-heading"><div><p className="landing-kicker">Security · iPhone</p><h3>Scan, review and record at the gate.</h3></div><ArrowDownRight aria-hidden="true" /></div><PhonePreview role="Security" /></section></div>
    <p className="landing-preview-disclaimer">Illustrative product previews. Names, counts, times and estate details shown here are sample content, not live customer information.</p>
  </div>;
}
