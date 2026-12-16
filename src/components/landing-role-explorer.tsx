"use client";

import { useState } from "react";
import { BellRing, Building2, Check, QrCode, ShieldCheck, UserRound, UsersRound } from "lucide-react";

const roles = [
  { name: "Administrator", icon: Building2, headline: "See the whole operation", copy: "Review expected, inside and completed visits, manage members, gates and reports, and follow important actions.", items: ["Live organization overview", "Member and gate management", "Reports and audit history"] },
  { name: "Resident", icon: UserRound, headline: "Invite without calling the gate", copy: "Choose the visit reason, share a link or pass, manage family and vehicles, and receive useful gate updates.", items: ["Three simple invitation options", "Personal rotating resident pass", "Visitor and family updates"] },
  { name: "Security", icon: ShieldCheck, headline: "Make the final gate decision", copy: "Scan or enter a pass, review the person and visit, record the gate used, then allow, deny or check out.", items: ["Fast QR review", "Manual fallback when needed", "Inside list and checkout"] },
  { name: "Visitor", icon: UsersRound, headline: "Arrive prepared", copy: "Open the resident's link in a browser, enter only the required details and keep the visit QR ready for Security.", items: ["No app download", "No visitor account", "Clear arrival instructions"] },
] as const;

export function LandingRoleExplorer() {
  const [active, setActive] = useState(0);
  const role = roles[active];
  const Icon = role.icon;

  return (
    <div className="role-explorer">
      <div className="role-tabs" role="tablist" aria-label="Movmak account roles">
        {roles.map((item, index) => (
          <button aria-selected={index === active} className="role-tab" key={item.name} onClick={() => setActive(index)} role="tab" type="button">
            <item.icon aria-hidden="true" />{item.name}
          </button>
        ))}
      </div>
      <div className="role-panel" role="tabpanel">
        <div className="role-panel-copy" key={`${role.name}-copy`}>
          <span className="role-panel-icon"><Icon aria-hidden="true" /></span>
          <p className="landing-kicker">{role.name} experience</p>
          <h3>{role.headline}</h3>
          <p>{role.copy}</p>
          <ul>{role.items.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>
        </div>
        <div className="role-product-preview" key={`${role.name}-preview`}>
          <div className="role-preview-top"><span>{role.name} home</span><BellRing aria-hidden="true" /></div>
          <div className="role-preview-welcome"><small>Good morning</small><strong>Everything that needs attention, in one place.</strong></div>
          <div className="role-preview-stats"><span><b>12</b> Expected</span><span><b>8</b> Inside</span></div>
          <div className="role-preview-action"><QrCode aria-hidden="true" /><span><b>Ready for the next arrival</b><small>Open the most important action</small></span></div>
        </div>
      </div>
    </div>
  );
}
