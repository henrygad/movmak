import Image from "next/image";
import { ArrowDownRight, Check } from "lucide-react";

export function LandingRoleExplorer() {
  return <div className="landing-product-previews">
    <div className="landing-preview-intro"><span><Check /> Real workflows</span><span><Check /> Clear actions</span><span><Check /> Each role has its own view</span></div>
    <section className="landing-admin-preview"><div className="preview-section-heading"><div><p className="landing-kicker">Administrator · Desktop</p><h3>See the whole entrance at a glance.</h3><p>Review live activity, pending work and organization access in one desktop workspace.</p></div><ArrowDownRight aria-hidden="true" /></div><Image className="demo-preview-image demo-preview-admin" src="/images/product/admin-dashboard.png" width={2348} height={810} alt="Illustrative Movmak administrator dashboard showing sample visit counts, live gate activity and pending approvals." /></section>
    <div className="landing-mobile-previews"><section><div className="preview-section-heading"><div><p className="landing-kicker">Resident · iPhone</p><h3>A pass and visitor actions, close at hand.</h3></div><ArrowDownRight aria-hidden="true" /></div><Image className="demo-preview-image demo-preview-phone" src="/images/product/resident-dashboard.png" width={620} height={1204} alt="Illustrative Movmak resident dashboard on an iPhone with a sample resident pass, invite action and gate updates." /></section><section><div className="preview-section-heading"><div><p className="landing-kicker">Security · iPhone</p><h3>Scan, review and record at the gate.</h3></div><ArrowDownRight aria-hidden="true" /></div><Image className="demo-preview-image demo-preview-phone" src="/images/product/security-dashboard.png" width={620} height={1162} alt="Illustrative Movmak Security dashboard on an iPhone with a sample QR scan action, visitors inside and gate activity." /></section></div>
    <p className="landing-preview-disclaimer">Product previews captured from Movmak’s landing-page demo screens. All names, counts, times and estate details are sample content, not live customer records.</p>
  </div>;
}
