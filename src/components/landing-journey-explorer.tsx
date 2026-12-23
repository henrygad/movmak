"use client";

import { useState } from "react";
import { CheckCircle2, DoorOpen, QrCode, Send, ShieldCheck } from "lucide-react";

const steps = [
  {
    label: "Invite",
    title: "Ada prepares the visit",
    copy: "The resident chooses why the visitor is coming, then shares the right pass for that visit.",
    status: "Invitation ready",
    detail: "Delivery · Today",
    icon: Send,
  },
  {
    label: "Register",
    title: "Chinedu confirms his details",
    copy: "The visitor uses the link in a normal browser. No app download and no visitor account are required.",
    status: "Visitor expected",
    detail: "Reference VIS-2026-0184",
    icon: CheckCircle2,
  },
  {
    label: "Review",
    title: "Security reviews the arrival",
    copy: "The QR brings up the visit. Security checks the details and manually decides whether to allow entry.",
    status: "Decision required",
    detail: "Main Gate · 8:42 AM",
    icon: ShieldCheck,
  },
  {
    label: "Record",
    title: "Entry and exit stay accounted for",
    copy: "Movmak records who acted, where it happened and when the visitor eventually left.",
    status: "Visit completed",
    detail: "Checked out · 9:18 AM",
    icon: DoorOpen,
  },
] as const;

export function LandingJourneyExplorer() {
  const [active, setActive] = useState(0);
  const step = steps[active];
  const Icon = step.icon;

  return (
    <div className="journey-explorer">
      <div className="journey-tabs" role="tablist" aria-label="Visitor journey stages">
        {steps.map((item, index) => (
          <button
            aria-controls="journey-panel"
            aria-selected={active === index}
            className="journey-tab"
            key={item.label}
            onClick={() => setActive(index)}
            role="tab"
            type="button"
          >
            <span>{index + 1}</span>{item.label}
          </button>
        ))}
      </div>
      <div className="journey-scroll-track" aria-hidden="true"><span className="journey-scroll-token"><QrCode /></span></div>
      <div className="journey-panel" id="journey-panel" role="tabpanel">
        <div className="journey-panel-copy" key={`${active}-copy`}>
          <p className="landing-kicker">Step {active + 1} of {steps.length}</p>
          <h3>{step.title}</h3>
          <p>{step.copy}</p>
          <div className="journey-progress" aria-label={`${active + 1} of ${steps.length} journey steps complete`}><span style={{ width: `${((active + 1) / steps.length) * 100}%` }} /></div>
        </div>
        <div className="journey-phone" key={`${active}-screen`} aria-label={`Movmak example: ${step.status}`}>
          <div className="journey-phone-top"><span>Movmak</span><i /></div>
          <div className="journey-phone-content">
            <div className="journey-screen-icon"><Icon aria-hidden="true" /></div>
            <p className="journey-screen-label">Live visit status</p>
            <strong>{step.status}</strong>
            <span>{step.detail}</span>
            <div className="journey-identity"><QrCode aria-hidden="true" /><div><b>Chinedu Okafor</b><small>Visiting Ada Nwosu</small></div></div>
          </div>
        </div>
      </div>
    </div>
  );
}
