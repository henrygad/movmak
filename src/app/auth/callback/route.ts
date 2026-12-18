import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath, type OrganizationRole } from "@/lib/auth/access";
import { resolvePostAuthPath } from "@/lib/auth/join-intent";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"));
  const requestedRole = url.searchParams.get("role");
  const mode = url.searchParams.get("mode");
  const role = requestedRole === "admin" || requestedRole === "host" || requestedRole === "security"
    ? requestedRole as OrganizationRole
    : null;

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      let metadata = data.user?.user_metadata ?? {};
      const destination = await resolvePostAuthPath(next, metadata);
      if (role) {
        const { data: memberships } = await supabase.from("organization_memberships").select("id").limit(1);
        const createdAt = Date.parse(data.user?.created_at ?? "");
        const newlyCreated = Number.isFinite(createdAt) && Date.now() - createdAt < 60_000;
        if (mode === "login" && (role === "host" || role === "security")
          && newlyCreated && !memberships?.length && !metadata.account_type
          && destination === next) {
          const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
          const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
          if (serviceKey && supabaseUrl && data.user?.id) {
            await fetch(new URL(`/auth/v1/admin/users/${data.user.id}`, supabaseUrl), {
              method: "DELETE",
              headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
            });
          }
          await supabase.auth.signOut();
          return NextResponse.redirect(new URL(`/login/${role === "host" ? "resident" : "security"}?error=invitation_required`, url.origin));
        }
        if (!memberships?.length) {
          const { error: metadataError } = await supabase.auth.updateUser({ data: { account_type: role } });
          if (!metadataError) metadata = { ...metadata, account_type: role };
        }
      }
      return NextResponse.redirect(new URL(destination, url.origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=callback", url.origin));
}
