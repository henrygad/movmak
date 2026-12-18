import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath, type OrganizationRole } from "@/lib/auth/access";
import { resolvePostAuthPath } from "@/lib/auth/join-intent";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"));
  const requestedRole = url.searchParams.get("role");
  const role = requestedRole === "admin" || requestedRole === "host" || requestedRole === "security"
    ? requestedRole as OrganizationRole
    : null;

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      let metadata = data.user?.user_metadata ?? {};
      if (role) {
        const { data: memberships } = await supabase.from("organization_memberships").select("id").limit(1);
        if (!memberships?.length) {
          const { error: metadataError } = await supabase.auth.updateUser({ data: { account_type: role } });
          if (!metadataError) metadata = { ...metadata, account_type: role };
        }
      }
      const destination = await resolvePostAuthPath(next, metadata);
      return NextResponse.redirect(new URL(destination, url.origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=callback", url.origin));
}
