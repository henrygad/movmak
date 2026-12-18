"use server";

import { revalidatePath } from "next/cache";
import { requireActiveMembership } from "@/lib/auth/dal";
import { normalizeOrganizationWebsite } from "@/lib/organizations/website";
import { detectOrganizationLogoExtension } from "@/lib/organizations/logo";
import { formatNigerianOrganizationAddress } from "@/lib/organizations/address";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { normalizePhoneNumber } from "@/lib/phones/normalize";

export type OrganizationSettingsState = { error: string | null; message: string | null };
export type AdminContactState = OrganizationSettingsState;
const allowedLogoTypes = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
]);

export async function updateOrganizationSettings(
  _state: OrganizationSettingsState,
  formData: FormData,
): Promise<OrganizationSettingsState> {
  const context = await requireActiveMembership(["admin"]);
  const organizationName = formData.get("organizationName")?.toString().trim() ?? "";
  const website = normalizeOrganizationWebsite(formData.get("website")?.toString() ?? "");
  const address = formatNigerianOrganizationAddress({
    country: formData.get("country")?.toString() ?? "",
    state: formData.get("state")?.toString() ?? "",
    lga: formData.get("lga")?.toString() ?? "",
    street: formData.get("street")?.toString() ?? "",
    additional: formData.get("additional")?.toString(),
  });
  if (organizationName.length < 2 || organizationName.length > 160) return { error: "Enter an organization name between 2 and 160 characters.", message: null };
  if (!website) return { error: "Enter a valid organization website, such as example.com.", message: null };
  if (address.error || !address.value) return { error: address.error ?? "Enter the organization's physical address.", message: null };

  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: organization, error: organizationError } = await supabase.from("organizations")
    .select("logo_url").eq("id", context.organization.id).single();
  if (organizationError) return { error: "Organization settings could not be loaded.", message: null };

  const logo = formData.get("logo");
  let logoUrl = organization.logo_url;
  if (logo instanceof File && logo.size > 0) {
    const extension = allowedLogoTypes.get(logo.type);
    if (!extension) return { error: "Use a PNG, JPEG, or WebP logo.", message: null };
    if (logo.size >= 2 * 1024 * 1024) return { error: "The logo must be smaller than 2 MB.", message: null };
    const signature = new Uint8Array(await logo.slice(0, 16).arrayBuffer());
    if (detectOrganizationLogoExtension(signature) !== extension) return { error: "This file does not contain a valid PNG, JPEG, or WebP image.", message: null };
    const objectPath = `${context.organization.id}/logo.${extension}`;
    const { error: uploadError } = await supabase.storage.from("organization-logos")
      .upload(objectPath, logo, { cacheControl: "3600", contentType: logo.type, upsert: true });
    if (uploadError) {
      console.error("Organization logo upload failed", {
        message: uploadError.message,
        name: uploadError.name,
      });
      return { error: "The logo could not be uploaded. Check its format and try again.", message: null };
    }
    const publicUrl = supabase.storage.from("organization-logos").getPublicUrl(objectPath).data.publicUrl;
    logoUrl = `${publicUrl}?v=${Date.now()}`;
  }

  const { error } = await supabase.rpc("update_organization_settings_v4", {
    p_address_additional: formData.get("additional")?.toString().trim() || null,
    p_address_country: formData.get("country")?.toString().trim() ?? "",
    p_address_lga: formData.get("lga")?.toString().trim() ?? "",
    p_address_state: formData.get("state")?.toString().trim() ?? "",
    p_address_street: formData.get("street")?.toString().trim() ?? "",
    p_logo_url: logoUrl,
    p_name: organizationName,
    p_website_url: website,
  });
  if (error) return { error: "Organization settings could not be saved.", message: null };
  revalidatePath("/app", "layout");
  return { error: null, message: "Organization settings updated." };
}

export async function updateAdministratorContact(
  _state: AdminContactState,
  formData: FormData,
): Promise<AdminContactState> {
  await requireActiveMembership(["admin"]);
  const contactEmail = formData.get("contactEmail")?.toString().trim().toLowerCase() ?? "";
  const contactPhone = formData.get("contactPhone")?.toString().trim() ?? "";
  const normalizedPhone = contactPhone ? normalizePhoneNumber(contactPhone) : null;
  if (contactEmail && (contactEmail.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))) {
    return { error: "Enter a valid contact email address.", message: null };
  }
  if (normalizedPhone && !normalizedPhone.ok) return { error: normalizedPhone.error, message: null };
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { error } = await supabase.rpc("update_my_admin_contact_details", {
    p_contact_email: contactEmail || null,
    p_contact_phone: normalizedPhone?.value ?? null,
  });
  if (error) return { error: "Your contact details could not be saved.", message: null };
  revalidatePath("/app", "layout");
  return { error: null, message: "Administrator contact details updated." };
}
