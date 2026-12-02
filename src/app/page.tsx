import Link from "next/link";

const journey = [
  { time: "8:31 AM", title: "Ada sends an invite", detail: "Delivery - up to 1 companion" },
  { time: "8:39 AM", title: "Chinedu gets his QR", detail: "No app or visitor account needed" },
  { time: "8:42 AM", title: "Security reviews the visit", detail: "Entry is allowed by a person, not a scan" },
  { time: "9:18 AM", title: "Checkout is recorded", detail: "The estate knows he has left" },
];

const roleRows = [
  ["Resident", "Sends the invitation, chooses the reason, and sets the companion limit."],
  ["Security", "Reviews each arrival, makes the gate decision, and records entry and exit."],
  ["Administrator", "Manages access and sees the organization-wide visitor history."],
];

function Mark() {
  return (
    <span className="landing-brand-mark" aria-hidden="true">
      <span />
      <span />
    </span>
  );
}

export default function Home() {
  return (
    <main className="landing-page">
      <header className="landing-nav">
        <Link className="landing-wordmark" href="/" aria-label="Movmak home">
          <Mark />
          <span>Movmak</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-semibold text-stone-600 md:flex" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#roles">Who it is for</a>
          <a href="#accountability">Accountability</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link className="button-ghost" href="/login">Sign in</Link>
          <Link className="landing-nav-action" href="/signup/admin">Set up Movmak</Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <p className="landing-kicker">Visitor management for estates and workplaces</p>
          <h1>The visitor book your gate can actually use.</h1>
          <p className="landing-lede">
            Know who came in, who approved them, and when they left - without searching through pages of handwriting.
          </p>
          <div className="landing-actions">
            <Link className="landing-primary-action" href="/signup/admin">Create your organization</Link>
            <a className="landing-text-action" href="#how-it-works">See a visit from start to finish <span aria-hidden="true">-&gt;</span></a>
          </div>
          <div className="landing-practical-note">
            <p>Built for the way visits really happen</p>
            <ul>
              <li>Invited visitors</li>
              <li>Walk-ins at the gate</li>
              <li>Visitors without smartphones</li>
            </ul>
          </div>
        </div>

        <div className="landing-gate-demo" aria-label="Example Movmak gate decision screen">
          <div className="landing-demo-topbar">
            <div>
              <p className="landing-demo-place">Pine Court Estate</p>
              <p>Gate desk</p>
            </div>
            <div className="landing-demo-time"><span /> 8:42 AM</div>
          </div>
          <div className="landing-demo-body">
            <div className="landing-demo-label-row">
              <span>Visitor at the gate</span>
              <span className="landing-expected">Expected</span>
            </div>
            <div className="landing-person-row">
              <div className="landing-avatar" aria-hidden="true">CO</div>
              <div>
                <h2>Chinedu Okafor</h2>
                <p>Visiting Ada Nwosu - House 14B</p>
              </div>
            </div>
            <dl className="landing-demo-details">
              <div><dt>Reason</dt><dd>Delivery</dd></div>
              <div><dt>Companions</dt><dd>1 approved</dd></div>
              <div><dt>Invitation</dt><dd>Confirmed by resident</dd></div>
            </dl>
            <div className="landing-demo-reminder">
              <span aria-hidden="true">i</span>
              <p>A QR confirms the visit. Security still decides who enters.</p>
            </div>
            <div className="landing-demo-actions" aria-hidden="true">
              <span className="landing-call-action">Contact resident</span>
              <span className="landing-allow-action">Allow entry</span>
            </div>
          </div>
          <p className="landing-demo-caption">A realistic product view, not a promise that scanning opens the gate.</p>
        </div>
      </section>

      <section className="landing-story" id="how-it-works">
        <div className="landing-section-intro">
          <p className="landing-kicker">One visit, clearly accounted for</p>
          <h2>Ada is expecting Chinedu.</h2>
          <p>This is what everyone needs to know - and nothing more.</p>
        </div>
        <ol className="landing-journey">
          {journey.map((item, index) => (
            <li key={item.time}>
              <div className="landing-journey-marker"><span>{index + 1}</span></div>
              <p className="landing-journey-time">{item.time}</p>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-paper-section">
        <div className="landing-paper-copy">
          <p className="landing-kicker">The useful parts of a register</p>
          <h2>Keep the record. Lose the guesswork.</h2>
          <p>
            Movmak keeps a clear history of the visit while leaving the final gate decision with your Security team.
            Corrections and important actions remain attributable to the person who made them.
          </p>
          <ul>
            <li><span>01</span> Who the visitor came to see</li>
            <li><span>02</span> Who allowed entry and recorded exit</li>
            <li><span>03</span> How many people actually entered</li>
          </ul>
        </div>
        <div className="landing-register" aria-label="Example digital visitor register">
          <div className="landing-register-heading">
            <div><span>Visitor register</span><strong>Monday, 30 November</strong></div>
            <span className="landing-live-mark"><i /> Live</span>
          </div>
          <div className="landing-register-columns"><span>Visitor</span><span>Resident</span><span>Status</span></div>
          <div className="landing-register-row"><span><strong>Chinedu O.</strong><small>Delivery</small></span><span>Ada N.</span><span className="landing-status-inside">Inside</span></div>
          <div className="landing-register-row"><span><strong>Bola A.</strong><small>Personal visit</small></span><span>Femi K.</span><span className="landing-status-expected">Expected</span></div>
          <div className="landing-register-row"><span><strong>Grace E.</strong><small>Maintenance</small></span><span>Estate office</span><span className="landing-status-left">Left 8:16</span></div>
          <p className="landing-register-footnote">Every status change has a time and an authorized user behind it.</p>
        </div>
      </section>

      <section className="landing-roles" id="roles">
        <div className="landing-section-intro">
          <p className="landing-kicker">Different jobs. One shared record.</p>
          <h2>Each person sees what they need.</h2>
        </div>
        <div className="landing-role-list">
          {roleRows.map(([role, description], index) => (
            <article key={role}>
              <span>0{index + 1}</span>
              <h3>{role}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-accountability" id="accountability">
        <div>
          <p className="landing-kicker">Simple for people. Strict behind the scenes.</p>
          <h2>Technology supports the gate. It does not replace judgment.</h2>
        </div>
        <ul>
          <li><span aria-hidden="true">01</span> A scan shows the visit; Security chooses the next action.</li>
          <li><span aria-hidden="true">02</span> Access is limited by organization and account role.</li>
          <li><span aria-hidden="true">03</span> Check-in, checkout, denials, and corrections are recorded.</li>
          <li><span aria-hidden="true">04</span> QR credentials do not display personal details.</li>
        </ul>
      </section>

      <section className="landing-final-cta">
        <p className="landing-kicker">Start with one gate</p>
        <h2>Make the next visitor easier to account for.</h2>
        <div>
          <Link className="landing-primary-action" href="/signup/admin">Create your organization</Link>
          <Link className="landing-text-action" href="/login">Already use Movmak? Sign in</Link>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-wordmark"><Mark /><span>Movmak</span></div>
        <p>A visitor-management system by Zeerol.</p>
        <div><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div>
      </footer>
    </main>
  );
}
