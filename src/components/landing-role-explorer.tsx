import Image from "next/image";
import { Building2, Shield, UserRound } from "lucide-react";

export function LandingRoleExplorer() {
  return (
    <div className="landing-product-previews">
      <nav className="landing-role-tabs" aria-label="Jump to an app preview">
        <a className="landing-role-tab" href="#landing-preview-admin"><Building2 aria-hidden="true" />Administrator</a>
        <a className="landing-role-tab" href="#landing-preview-resident"><UserRound aria-hidden="true" />Resident app</a>
        <a className="landing-role-tab" href="#landing-preview-security"><Shield aria-hidden="true" />Security app</a>
      </nav>

      <section className="landing-admin-showcase" id="landing-preview-admin" aria-label="Movmak administrator desktop dashboard">
        <div className="landing-admin-showcase-copy"><p className="landing-kicker">Administrator · Desktop</p><h3>See the entrance at a glance.</h3><p>Review live gate activity, pending work and organization access from one desktop workspace.</p></div>
        <div className="landing-admin-screen-frame">
          <Image className="landing-admin-screen-image" src="/images/product/admin-dashboard.png" width={2348} height={810} alt="Movmak administrator desktop dashboard with sample gate activity, visitor counts and pending approvals." sizes="(max-width: 900px) 100vw, 1100px" />
          <div className="landing-demo-arrival" aria-hidden="true"><span />New arrival recorded · Main Gate</div>
        </div>
      </section>

      <div className="landing-app-showcase-grid">
        <section className="landing-app-showcase landing-resident-showcase" id="landing-preview-resident" aria-label="Movmak Resident app preview">
          <div className="landing-app-showcase-copy"><p className="landing-kicker">Resident app · Mobile</p><h3>Your pass, ready to show.</h3><p>Residents see their personal pass and visitor tools in their own app.</p></div>
          <div className="landing-device-crop landing-device-resident" role="img" aria-label="Resident app screen showing the resident pass on a phone."><span className="landing-pass-renewal"><i />Pass refreshes automatically</span></div>
        </section>
        <section className="landing-app-showcase landing-security-showcase" id="landing-preview-security" aria-label="Movmak Security app preview">
          <div className="landing-app-showcase-copy"><p className="landing-kicker">Security app · Mobile</p><h3>One app for gate work.</h3><p>Security uses the same app to review the gate and scan passes.</p></div>
          <div className="landing-security-screens">
            <figure><div className="landing-device-crop landing-device-security-home" role="img" aria-label="Security app home screen on a phone." /><figcaption>Security home</figcaption></figure>
            <figure><div className="landing-device-crop landing-device-security-scan" role="img" aria-label="Security app QR scanner screen on a phone." /><figcaption>Pass scanner <span className="landing-scan-feedback">Pass details ready</span></figcaption></figure>
          </div>
        </section>
      </div>
      <p className="landing-preview-disclaimer">Resident and Security are separate apps. Names, counts and activity shown in these product previews are demonstration content.</p>
    </div>
  );
}
