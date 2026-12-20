import { BackLink } from "@/components/back-link";
import { logout } from "@/app/login/actions";
import { PhoneSignupForm } from "@/app/signup/phone-signup-form";
import { GoogleAuthButton } from "@/app/login/google-auth-button";
import { acceptFamilyInvitation } from "@/app/app/resident/family/actions";
import { getAccessContext } from "@/lib/auth/dal";
import { isPlausibleInvitationToken } from "@/lib/auth/invitations";
import { noIndexMetadata } from "@/lib/seo";

export const metadata = { ...noIndexMetadata, referrer: "no-referrer" as const };

export default async function AcceptFamilyInvitationPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token = "", error } = await searchParams;
  const context = await getAccessContext();
  const validShape = isPlausibleInvitationToken(token);
  const signedIn = context.kind !== "unauthenticated";
  const nextPath = `/family/accept?token=${encodeURIComponent(token)}`;

  return <main className="page-shell"><section className="card w-full max-w-lg"><div className="wordmark"><span className="wordmark-mark">M</span><span>Movmak</span></div><p className="eyebrow mt-7">Family invitation</p><h1 className="title">Join this household</h1><p className="copy">Sign in with the Google email or phone number your resident invited.</p>
    {!validShape || error ? <p className="alert-error mt-5" role="alert">This invitation is unavailable or does not match the account you used.</p> : null}
    {validShape && !signedIn ? <><GoogleAuthButton nextPath="/app" label="Continue with Google" invitation={{ kind: "family", token }} /><PhoneSignupForm role="host" nextPath={nextPath} /></> : null}
    {validShape && signedIn ? <div className="mt-5 flex flex-wrap gap-3"><form action={acceptFamilyInvitation}><input type="hidden" name="token" value={token} /><button className="button-primary">Accept household invitation</button></form><form action={logout}><button className="button-secondary">Use another account</button></form></div> : null}
    {signedIn ? <div className="mt-5"><BackLink href="/app" label="Return to workspace" /></div> : null}
  </section></main>;
}
