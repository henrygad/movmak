# Movmak

Movmak is a visitor-management and front-desk accountability system for Nigerian estates and organizations.

## Authentication

- Administrator: email/password or Google. A verified contact phone is required during organization onboarding but is not an Admin login method.
- Resident: organization join link, phone number, and OTP.
- Security: administrator invitation, phone number, and OTP.
- `/login` lets the user choose the correct account type. Database membership remains authoritative for access.

Google authentication must be enabled in the Supabase dashboard before its button can be used. Development phone OTP may use configured Supabase test numbers; production requires a funded SMS provider and removal of fixed test OTPs.

Movmak is Zeerol's visitor-management and front-desk operating system. The V1
scope and security requirements are defined in `MOVMAK_PROJECT_SPEC.md`.

## Requirements

- Node.js 20.9 or newer
- npm
- A Supabase Cloud project for the hosted database and Auth service

## Local setup

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000` in a browser.

Copy `.env.example` to `.env.local` and fill it locally with values from the
Supabase Dashboard. Do not paste credentials into chat, issue descriptions,
commit messages, or Codex prompts.

- `NEXT_PUBLIC_SUPABASE_URL` is the hosted project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is safe for browser use and remains
  constrained by grants and RLS.
- `SUPABASE_SERVICE_ROLE_KEY` is server-only, bypasses RLS, and must never be
  exposed through a `NEXT_PUBLIC_` variable or browser bundle.
The existing server-only service-role key is domain-separated for temporary
host-code hashes and encrypted short-lived browser cookies. No extra
credential pepper is required.

## Website contact form

The public contact form sends messages through Resend from a verified sender
address to `movmakapp@gmail.com`. Configure these server-only variables in
local development and the production host:

- `RESEND_API_KEY`: the Resend API key. Keep it private and server-only.
- `RESEND_FROM_EMAIL`: a sender identity verified in Resend, for example
  `Movmak <no-reply@movmak.com>` after the domain is verified.

Until both values are configured, the form displays a message directing users
to the public contact email instead of claiming that a message was sent.

## Checks

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

## Current implementation

Phase 4 adds Supabase email/password login, cookie-backed SSR sessions,
database-backed route authorization, public account registration, explicit
inactive/no-membership states, self-service organization onboarding, and
administrator-managed membership access. All eight migrations, including the
reusable join-link and approval migration, are applied to the linked Movmak
cloud project. Authenticated browser and pgTAP security tests remain pending.

The protected application starts at `/app`. Authenticated users without a
membership are sent to `/onboarding`; suspended or revoked users are sent to
`/access-inactive`. Role pages perform their own server-side database checks in
addition to the request proxy's optimistic session check.

Phone authentication uses Supabase Auth only. A signed-in resident or security
user first attaches and verifies a phone with the `phone_change` OTP flow so the
verified number remains on the same Auth user and membership. After that, the
login screen also supports passwordless phone sign-in with `signInWithOtp()` and
`verifyOtp({ type: "sms" })`. Phone sign-in has account creation disabled, so an
unknown number cannot create a second Movmak account. Development test numbers
and fixed OTPs belong in Supabase Auth configuration, never in application code.

Resident gate access uses a personal opaque QR that rotates every five minutes
and is consumed when Security records entry, exit, or denial. There is no
resident gate PIN. The separate four-digit visitor verification code remains
available only for controlled visitor registration without a usable visit QR.
Only authorized Security and administrators can review the append-only movement
records. Residents may register vehicles for physical Security verification, but
V1 does not use plates for automatic access. Visitor admission records only On
foot or In a vehicle and never collects a visitor plate number.

Resident personal details and residence details are saved separately. Updating
name, optional contact email, or OTP-verified phone does not pause access.
Changing an approved primary resident's address or occupancy status suspends
resident access until Security verifies the location and an administrator
reapproves it. Family members cannot edit household residence details.

Authenticated workspaces subscribe to an organization-scoped Supabase Realtime
revision row. Relevant visits, memberships, reports, vehicles, restrictions and
gate operations trigger a refresh without putting personal information inside
the Realtime notification.

Creating an Auth account never creates an organization membership. A new user
may either create an organization and become its first active administrator or
request access through a reusable organization join link. A request grants no
organization access until a different active administrator approves it. The
initial V1 restriction permits only one organization membership per user.

The host workspace now shows the resident's own profile and organization,
restores a still-valid invitation/code pair on the same browser without
rotating on every reload, and renews it through the server at expiry. The
public registration page checks an invitation before showing the form and
can restore the latest visit QR on the same browser while the visit is active.
These paths passed local checks, but authenticated browser and isolated
database runtime tests remain pending. The forward-only host issuance
rate-limit migration `20261019130000` is applied.

The launch UI update is implemented locally: onboarding accepts an official
organization website; administrators can upload a PNG/JPEG/WebP logo smaller
than 2 MB; host phone/address details are required before invitations; visit
reasons use a fixed list; and forms use companions in addition to the primary
visitor. Admin summaries are clickable and show pending members and expected
visitors, roles are immutable, visitor rows open detail dialogs, and security
can correct companion counts with an audit trail. These database-backed paths
are backed by the applied `20261024120000_launch_ui_operational_details.sql`
migration. The follow-up volatility correction `20261024123000` is also applied,
remote database lint passes, and generated TypeScript types match the live schema.

## Supabase Cloud workflow

Supabase Cloud is the intended database. Docker is not required for normal
application development or for linking and applying migrations to the hosted
project. When cloud connection is approved:

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase migration list --linked
npx supabase db push --linked --dry-run
```

Confirm the linked project and review every pending migration before requesting
explicit approval for `npx supabase db push --linked`. Enter credentials only
in the local CLI prompt or local environment; never place them in commands,
source files, or chat. Do not use `db reset --linked`.

The initial migration is in `supabase/migrations`, and the policy tests are in
`supabase/tests`. See `supabase/README.md` for the migration strategy, security
model, optional local validation, and type-generation commands.

## Optional local Supabase stack

Docker is needed only if a developer chooses to run the full Supabase stack
locally. With the Supabase CLI and a Docker-compatible runtime installed:

```powershell
npx supabase start
npx supabase db reset --local
npx supabase db lint --local --level warning --fail-on warning
npx supabase test db --local
```
