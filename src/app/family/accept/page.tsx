import { BackLink } from "@/components/back-link";
import { logout } from "@/app/login/actions";
import { PhoneSignupForm } from "@/app/signup/phone-signup-form";
import { acceptFamilyInvitation } from "@/app/app/resident/family/actions";
import { getAccessContext } from "@/lib/auth/dal";
import { isPlausibleInvitationToken } from "@/lib/auth/invitations";

export default async function AcceptFamilyInvitationPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token = "", error } = await searchParams;
  const context = await getAccessContext();
  const validShape = isPlausibleInvitationToken(token);
  const signedIn = context.kind !== "unauthenticated";
  const verifiedPhone = signedIn && context.user.phone_confirmed_at ? context.user.phone ?? null : null;
  const nextPath = `/family/accept?token=${encodeURIComponent(token)}`;

  return <main className="page-shell"><section className="card w-full max-w-lg"><div className="wordmark"><span className="wordmark-mark">M</span><span>Movmak</span></div><p className="eyebrow mt-7">Family invitation</p><h1 className="title">Join this household</h1><p className="copy">Use the phone number your resident invited. Movmak verifies the number with an OTP before household access is created.</p>
    {!validShape || error ? <p className="alert-error mt-5" role="alert">This invitation is invalid, expired, already used, or does not match this phone number.</p> : null}
    {validShape && !signedIn ? <PhoneSignupForm role="host" nextPath={nextPath} /> : null}
    {validShape && signedIn && verifiedPhone ? <><p className="alert-success mt-5" role="status">Phone verified: {verifiedPhone}</p><form action={acceptFamilyInvitation} className="mt-5"><input type="hidden" name="token" value={token} /><button className="button-primary w-full">Accept household invitation</button></form></> : null}
    {validShape && signedIn && !verifiedPhone ? <div className="alert-error mt-5"><p>This account does not have a verified phone. Sign out, then continue with the invited phone number.</p><form action={logout} className="mt-3"><button className="button-secondary">Sign out</button></form></div> : null}
    {signedIn ? <div className="mt-5"><BackLink href="/app" label="Return to workspace" /></div> : null}
  </section></main>;
}
