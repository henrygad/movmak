"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/dal";
import { accountTypeFromMetadata } from "@/lib/auth/signup-flow";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { normalizeContactEmail } from "@/lib/profiles/contact-email";

export type MemberProfileState = { error: string | null; message: string | null };
const allowedPhotoTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

async function memberContext() {
  const context = await requireUser();
  if (context.kind === "inactive") return null;
  const role = context.kind === "active" ? context.membership.role : accountTypeFromMetadata(context.user.user_metadata);
  if (role !== "host" && role !== "security") return null;
  return { context, role } as const;
}

export async function updateMemberProfile(_state: MemberProfileState, formData: FormData): Promise<MemberProfileState> {
  const member = await memberContext();
  if (!member) return { error: "This profile cannot be updated here.", message: null };
  const { context, role } = member;
  const fullName = formData.get("fullName")?.toString().trim() ?? "";
  const contactEmail = normalizeContactEmail(formData.get("contactEmail")?.toString() ?? "");
  if (fullName.length < 2 || fullName.length > 160) return { error: "Enter your full name.", message: null };
  if (contactEmail === undefined) return { error: "Enter a valid contact email or leave it blank.", message: null };

  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  let profilePhotoPath: string | undefined;
  const photo = formData.get("profilePhoto");
  if (role === "security" && photo instanceof File && photo.size > 0) {
    if (!allowedPhotoTypes.has(photo.type)) return { error: "Use a PNG, JPEG, or WebP profile photo.", message: null };
    if (photo.size >= 2 * 1024 * 1024) return { error: "The profile photo must be smaller than 2 MB.", message: null };
    profilePhotoPath = `${context.user.id}/profile`;
    const { error } = await supabase.storage.from("member-profile-photos").upload(profilePhotoPath, photo, { cacheControl: "3600", contentType: photo.type, upsert: true });
    if (error) return { error: "The profile photo could not be uploaded.", message: null };
  }

  const { data, error } = await supabase.rpc("update_my_member_personal_details", {
    p_contact_email: contactEmail,
    p_full_name: fullName,
    p_profile_photo_path: profilePhotoPath,
  });
  if (error || !data) {
    console.error("Personal details update failed", { code: error?.code, message: error?.message });
    return { error: "Your personal details could not be saved.", message: null };
  }
  revalidatePath(role === "host" ? "/app/resident/profile" : "/app/security/profile");
  return { error: null, message: "Personal details saved. Your account approval was not affected." };
}

export async function updateResidenceDetails(_state: MemberProfileState, formData: FormData): Promise<MemberProfileState> {
  const member = await memberContext();
  if (!member || member.role !== "host") return { error: "Residence details cannot be updated here.", message: null };
  const areaZone = formData.get("areaZone")?.toString().trim() ?? "";
  const houseNumber = formData.get("houseNumber")?.toString().trim() ?? "";
  const flatUnit = formData.get("flatUnit")?.toString().trim() ?? "";
  const occupancyType = formData.get("occupancyType")?.toString() ?? "";
  if (areaZone.length < 2 || areaZone.length > 120) return { error: "Enter your area or zone.", message: null };
  if (houseNumber.length < 1 || houseNumber.length > 80) return { error: "Enter your house number or name.", message: null };
  if (flatUnit.length > 80) return { error: "The flat or unit is too long.", message: null };
  if (occupancyType !== "landlord" && occupancyType !== "tenant") return { error: "Choose landlord or tenant.", message: null };

  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data, error } = await supabase.rpc("update_my_residence_details", {
    p_area_zone: areaZone,
    p_flat_unit: flatUnit || null,
    p_house_number: houseNumber,
    p_property_status: occupancyType,
  });
  if (error || !data) {
    console.error("Residence details update failed", { code: error?.code, message: error?.message });
    return { error: "Your residence details could not be saved.", message: null };
  }
  revalidatePath("/app/resident/residence");
  revalidatePath("/app/resident");
  return { error: null, message: "Residence details saved. If approved details changed, Security and an administrator must approve them again." };
}
