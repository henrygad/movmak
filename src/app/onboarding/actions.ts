"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAccessContext } from "@/lib/auth/dal";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { validateOrganizationName } from "@/lib/auth/access";
import { accountTypeFromMetadata, workspacePathForRole } from "@/lib/auth/signup-flow";
import { normalizeOrganizationWebsite } from "@/lib/organizations/website";
import { formatNigerianOrganizationAddress } from "@/lib/organizations/address";
import { detectOrganizationLogoExtension } from "@/lib/organizations/logo";

export type OnboardingState = { error: string | null };
const allowedLogoTypes = new Map([["image/png", "png"], ["image/jpeg", "jpg"], ["image/webp", "webp"]]);

export async function createOrganization(_previousState: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const context = await getAccessContext();
  if (context.kind === "unauthenticated") redirect("/login");
  if (context.kind === "active") redirect("/app");
  if (context.kind === "inactive") redirect("/access-inactive");
  const accountType = accountTypeFromMetadata(context.user.user_metadata);
  if (accountType === "host" || accountType === "security") redirect(workspacePathForRole(accountType));

  const name = formData.get("name")?.toString().trim() ?? "";
  const firstName = formData.get("firstName")?.toString().trim() ?? "";
  const lastName = formData.get("lastName")?.toString().trim() ?? "";
  const website = normalizeOrganizationWebsite(formData.get("website")?.toString() ?? "");
  const address = formatNigerianOrganizationAddress({
    country: formData.get("country")?.toString() ?? "",
    state: formData.get("state")?.toString() ?? "",
    lga: formData.get("lga")?.toString() ?? "",
    street: formData.get("street")?.toString() ?? "",
    additional: formData.get("additional")?.toString(),
  });
  const validationError = validateOrganizationName(name);
  if (firstName.length < 2 || firstName.length > 80 || lastName.length < 2 || lastName.length > 80) return { error: "Enter your first and last name." };
  if (validationError) return { error: validationError };
  if (!website) return { error: "Enter a valid organization website, such as example.com." };
  if (address.error || !address.value) return { error: address.error ?? "Enter the organization's physical address." };

  const logo = formData.get("logo");
  if (logo instanceof File && logo.size > 0) {
    const extension = allowedLogoTypes.get(logo.type);
    if (!extension) return { error: "Use a PNG, JPEG, or WebP logo." };
    if (logo.size >= 2 * 1024 * 1024) return { error: "The logo must be smaller than 2 MB." };
    const signature = new Uint8Array(await logo.slice(0, 16).arrayBuffer());
    if (detectOrganizationLogoExtension(signature) !== extension) return { error: "This file does not contain a valid PNG, JPEG, or WebP image." };
  }

  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: trustedPhone, error: phoneSyncError } = await supabase.rpc("sync_my_verified_phone");
  if (phoneSyncError || !trustedPhone) {
    console.error("Administrator phone revalidation failed", {
      code: phoneSyncError?.code,
      message: phoneSyncError?.message,
    });
    return { error: "Verify your contact phone again before creating the organization." };
  }
  const { data: verifiedProfile, error: profileError } = await supabase.from("user_profiles")
    .update({ full_name: `${firstName} ${lastName}` })
    .eq("user_id", context.user.id)
    .eq("verified_phone_e164", trustedPhone)
    .not("phone_verified_at", "is", null)
    .select("user_id").maybeSingle();
  if (profileError || !verifiedProfile) return { error: "Verify your contact phone before creating the organization." };
  const { data, error } = await supabase.rpc("create_organization_with_admin_v2", {
    p_name: name,
    p_physical_address: address.value,
    p_website_url: website,
    p_timezone: "Africa/Lagos",
  });
  if (error) {
    console.error("Organization onboarding RPC failed", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    if (error.code === "PGRST202") return { error: "Organization setup is temporarily unavailable. Please try again shortly." };
    if (error.code === "23505") return { error: "That organization website is already in use." };
    if (error.code === "42501" && error.message.includes("verified administrator")) {
      return { error: "Your administrator email and contact phone must both be verified. Sign in again, then verify the phone." };
    }
    return { error: "We could not create the organization. Please try again." };
  }

  const organizationId = data?.[0]?.organization_id;
  if (!organizationId) return { error: "The organization was created but could not be opened. Sign in again." };
  let logoUrl: string | null = null;
  if (organizationId && logo instanceof File && logo.size > 0) {
    const extension = allowedLogoTypes.get(logo.type);
    if (!extension) redirect("/app/admin/settings/organization?logo=upload_failed");
    const objectPath = `${organizationId}/logo.${extension}`;
    const { error: uploadError } = await supabase.storage.from("organization-logos")
      .upload(objectPath, logo, { cacheControl: "3600", contentType: logo.type, upsert: true });
    if (uploadError) {
      console.error("Onboarding logo upload failed", { message: uploadError.message, name: uploadError.name });
      redirect("/app/admin/settings/organization?logo=upload_failed");
    }
    const publicUrl = supabase.storage.from("organization-logos").getPublicUrl(objectPath).data.publicUrl;
    logoUrl = `${publicUrl}?v=${Date.now()}`;
  }
  const { error: settingsError } = await supabase.rpc("update_organization_settings_v3", {
    p_address_additional: formData.get("additional")?.toString().trim() || null,
    p_address_country: formData.get("country")?.toString().trim() ?? "",
    p_address_lga: formData.get("lga")?.toString().trim() ?? "",
    p_address_state: formData.get("state")?.toString().trim() ?? "",
    p_address_street: formData.get("street")?.toString().trim() ?? "",
    p_logo_url: logoUrl,
    p_website_url: website,
  });
  if (settingsError) {
    console.error("Onboarding structured address update failed", { code: settingsError.code, message: settingsError.message });
    redirect("/app/admin/settings/organization?address=update_failed");
  }

  redirect("/app");
}
