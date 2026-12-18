"use server";

import { revalidatePath } from "next/cache";
import { requireActiveMembership } from "@/lib/auth/dal";
import { hashHostCode } from "@/lib/host/credentials";
import { createClient } from "@/lib/supabase/server";
import { hashVisitQrToken, parseVisitQrPayload } from "@/lib/visits/credentials";
import { totalGroupSize, validateVisitorDetails } from "@/lib/visits/validation";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { normalizePhoneNumber } from "@/lib/phones/normalize";
import { fingerprintGateVisitInput, hashIdempotencyKey, idempotencyKeyPattern } from "@/lib/visits/idempotency";
import { hashResidentAccessToken, parseResidentAccessQr } from "@/lib/resident-access/credentials";

export type GateResult = { error: string | null; message: string | null };
export type QrPreview = { error: string | null; visit: DatabaseWithPendingOnboarding["public"]["Functions"]["preview_visit_by_qr"]["Returns"][number] | null; payload: string | null };
export type QrProcessResult = {
  error: string | null;
  message: string | null;
  visit: QrPreview["visit"];
  resultingStatus: "inside" | "left" | "denied" | null;
};
export type GateDecision = "allowed" | "denied" | "contact_resident";
export type VisitorArrivalMode = "on_foot" | "vehicle";
export type HostVerification = { error: string | null; hostMembershipId: string | null; hostName: string | null; purpose: string | null; attemptId: number | null };
export type LocationVerificationState = { error: string | null; message: string | null };
export type ResidentAccessPreview = DatabaseWithPendingOnboarding["public"]["Functions"]["preview_resident_access_by_qr"]["Returns"][number];
export type ResidentAccessPreviewResult = { error: string | null; resident: ResidentAccessPreview | null };

async function securityClient() {
  const context = await requireActiveMembership(["security"]);
  return { context, supabase: await createClient<DatabaseWithPendingOnboarding>() };
}

export async function previewQr(payload: string): Promise<QrPreview> {
  const token = parseVisitQrPayload(payload);
  if (!token) return { error: "Enter or scan a valid Movmak visit QR.", visit: null, payload: null };
  const { supabase } = await securityClient();
  const { data, error } = await supabase.rpc("preview_visit_by_qr", { p_qr_token_hash: hashVisitQrToken(token) });
  if (error || !data?.[0]) return { error: "This visit QR is invalid, closed, or unavailable.", visit: null, payload: null };
  return { error: null, visit: data[0], payload };
}

export async function processQr(payload: string): Promise<QrProcessResult> {
  const token = parseVisitQrPayload(payload);
  if (!token) return { error: "Scan a valid Movmak visit QR.", message: null, visit: null, resultingStatus: null };

  const { supabase } = await securityClient();
  const qrTokenHash = hashVisitQrToken(token);
  const { data: previewData, error: previewError } = await supabase.rpc("preview_visit_by_qr", {
    p_qr_token_hash: qrTokenHash,
  });
  const visit = previewData?.[0];
  if (previewError || !visit) {
    return { error: "This visit QR is invalid, closed, or unavailable.", message: null, visit: null, resultingStatus: null };
  }

  if (visit.visit_status === "expected") await supabase.rpc("record_visitor_arrival", { p_qr_token_hash: qrTokenHash });
  return { error: null, message: "QR verified. Review the details and choose the gate action.", visit, resultingStatus: null };
}

export async function decideQrVisit(input: {
  payload: string;
  decision: GateDecision;
  admittedCompanionCount?: number;
  reasonCategory?: string;
  confidentialNote?: string;
  arrivalMode?: VisitorArrivalMode;
  gateId: string;
}): Promise<QrProcessResult> {
  const token = parseVisitQrPayload(input.payload);
  if (!token) return { error: "Scan a valid Movmak visit QR.", message: null, visit: null, resultingStatus: null };
  const { supabase } = await securityClient();
  const qrTokenHash = hashVisitQrToken(token);
  const { data: previewData } = await supabase.rpc("preview_visit_by_qr", { p_qr_token_hash: qrTokenHash });
  const visit = previewData?.[0] ?? null;
  if (!visit) return { error: "This visit is no longer available.", message: null, visit: null, resultingStatus: null };
  if (input.decision === "allowed" && input.arrivalMode !== "on_foot" && input.arrivalMode !== "vehicle") {
    return { error: "Choose whether the visitor arrived on foot or in a vehicle.", message: null, visit, resultingStatus: null };
  }
  if (!input.gateId) return { error: "Choose the gate where this action is happening.", message: null, visit, resultingStatus: null };
  const { data, error } = await supabase.rpc("decide_visit_by_qr_v3", {
    p_qr_token_hash: qrTokenHash,
    p_decision: input.decision,
    p_admitted_companion_count: input.admittedCompanionCount,
    p_reason_category: input.reasonCategory,
    p_confidential_note: input.confidentialNote,
    p_arrival_mode: input.arrivalMode,
    p_gate_id: input.gateId,
  });
  const result = data?.[0];
  if (error || !result) {
    return { error: error?.message.includes("review note") ? "A possible restriction match requires a short review note." : "The gate decision could not be saved. Refresh the QR and try again.", message: null, visit, resultingStatus: null };
  }
  revalidatePath("/app/security/inside");
  const message = input.decision === "allowed" ? `${result.decided_visit_reference} checked in.`
    : input.decision === "denied" ? `${result.decided_visit_reference} denied entry.`
      : `The resident was notified about ${result.decided_visit_reference}.`;
  return { error: null, message, visit, resultingStatus: result.resulting_status === "inside" ? "inside" : result.resulting_status === "denied" ? "denied" : null };
}

export async function checkInByQr(payload: string): Promise<GateResult> {
  const token = parseVisitQrPayload(payload);
  if (!token) return { error: "The visit QR is invalid.", message: null };
  const { supabase } = await securityClient();
  const { data, error } = await supabase.rpc("check_in_visit_by_qr", { p_qr_token_hash: hashVisitQrToken(token) });
  if (error || !data?.[0]) return { error: "This visit cannot be checked in. It may already be inside or closed.", message: null };
  revalidatePath("/app/security/inside");
  return { error: null, message: `${data[0].checked_in_visit_reference} checked in.` };
}

export async function checkOutVisit(visitId: string, gateId: string): Promise<GateResult> {
  if (!gateId) return { error: "Choose the exit gate.", message: null };
  const { supabase } = await securityClient();
  const { data, error } = await supabase.rpc("check_out_visit_v3", { p_visit_id: visitId, p_gate_id: gateId });
  if (error || !data?.[0]) return { error: "This visit cannot be checked out. It may already be closed.", message: null };
  revalidatePath("/app/security/inside");
  return { error: null, message: `${data[0].checked_out_visit_reference} checked out.` };
}

export async function checkOutVisitByQr(payload: string, gateId: string): Promise<GateResult> {
  const token = parseVisitQrPayload(payload);
  if (!token) return { error: "Scan the visitor's valid QR pass to check them out.", message: null };
  if (!gateId) return { error: "Choose the exit gate.", message: null };
  const { supabase } = await securityClient();
  const { data, error } = await supabase.rpc("check_out_visit_by_qr", {
    p_qr_token_hash: hashVisitQrToken(token),
    p_gate_id: gateId,
  });
  if (error || !data?.[0]) return { error: "This visitor could not be checked out with that QR pass.", message: null };
  revalidatePath("/app/security/inside");
  return { error: null, message: `${data[0].checked_out_visit_reference} checked out by QR.` };
}

export async function verifyHostCode(code: string): Promise<HostVerification> {
  if (!/^\d{4}$/.test(code)) return { error: "Enter the current four-digit Resident code.", hostMembershipId: null, hostName: null, purpose: null, attemptId: null };
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return { error: "Resident verification is not configured.", hostMembershipId: null, hostName: null, purpose: null, attemptId: null };
  const { context, supabase } = await securityClient();
  const { data, error } = await supabase.rpc("verify_host_code_v2", { p_code_hash: hashHostCode(code, secret), p_organization_id: context.organization.id });
  const match = data?.[0];
  if (error || !match) return { error: "The code is invalid, expired, or temporarily unavailable.", hostMembershipId: null, hostName: null, purpose: null, attemptId: null };
  return { error: null, hostMembershipId: match.verified_host_membership_id, hostName: match.verified_host_name || "Verified resident", purpose: match.verified_purpose, attemptId: match.verified_attempt_id };
}

export async function registerGateVisitor(_state: GateResult, formData: FormData): Promise<GateResult> {
  const details = {
    fullName: formData.get("fullName")?.toString() ?? "",
    phone: formData.get("phone")?.toString() ?? "",
    purpose: formData.get("purpose")?.toString() ?? "",
    companionCount: Number(formData.get("companionCount") ?? 0),
  };
  const noPhone = formData.get("phoneNotProvided") === "on";
  const validationError = validateVisitorDetails({ ...details, phone: noPhone ? "+2348000000000" : details.phone });
  if (validationError) return { error: validationError, message: null };
  const hostId = formData.get("hostMembershipId")?.toString() ?? "";
  const attemptValue = formData.get("hostCodeAttemptId")?.toString();
  const attemptId = attemptValue ? Number(attemptValue) : null;
  if (!hostId || (attemptId !== null && (!Number.isInteger(attemptId) || attemptId < 1))) return { error: "Select or verify a valid resident.", message: null };
  const idempotencyKey = formData.get("idempotencyKey")?.toString() ?? "";
  if (!idempotencyKeyPattern.test(idempotencyKey)) return { error: "Reload this form and try again.", message: null };
  const phone = noPhone ? { ok: true as const, value: "" } : normalizePhoneNumber(details.phone);
  if (!phone.ok) return { error: phone.error, message: null };
  const arrivalMode = formData.get("arrivalMode")?.toString();
  if (arrivalMode !== "on_foot" && arrivalMode !== "vehicle") {
    return { error: "Choose whether the visitor arrived on foot or in a vehicle.", message: null };
  }
  const gateId = formData.get("gateId")?.toString() ?? "";
  if (!gateId) return { error: "Choose the entry gate.", message: null };

  const { supabase } = await securityClient();
  const { data, error } = await supabase.rpc("register_gate_visit_idempotent_v4", {
    p_full_name: details.fullName.trim(), p_group_size: totalGroupSize(details.companionCount),
    p_host_code_attempt_id: attemptId ?? undefined, p_host_membership_id: hostId,
    p_phone: phone.value, p_phone_not_provided: noPhone,
    p_purpose: details.purpose.trim(),
    p_arrival_mode: arrivalMode,
    p_gate_id: gateId,
    p_idempotency_key_hash: hashIdempotencyKey(idempotencyKey),
    p_input_fingerprint: fingerprintGateVisitInput({ ...details, phone: phone.value, hostMembershipId: hostId, hostCodeAttemptId: attemptId, phoneNotProvided: noPhone, arrivalMode }),
  });
  if (error || !data?.[0]) return { error: "The visitor could not be registered. Check the resident and organization entry mode.", message: null };
  revalidatePath("/app/security/inside");
  return { error: null, message: `${data[0].registered_visit_reference} registered and checked in.` };
}

export async function updateVisitCompanions(_state: GateResult, formData: FormData): Promise<GateResult> {
  const visitId = formData.get("visitId")?.toString() ?? "";
  const companionCount = Number(formData.get("companionCount"));
  if (!visitId || !Number.isInteger(companionCount) || companionCount < 0 || companionCount > 99) {
    return { error: "Enter a companion count between 0 and 99.", message: null };
  }
  const { supabase } = await securityClient();
  const { data, error } = await supabase.rpc("update_visit_companions", {
    p_companion_count: companionCount,
    p_visit_id: visitId,
  });
  if (error || data === null) {
    console.error("Visit companion update failed", {
      code: error?.code,
      message: error?.message,
    });
    return { error: "The companion count could not be updated.", message: null };
  }
  revalidatePath("/app/security/inside");
  return { error: null, message: `Companions updated to ${companionCount}.` };
}

export async function verifyHostLocation(_state: LocationVerificationState, formData: FormData): Promise<LocationVerificationState> {
  const targetId = formData.get("targetId")?.toString() ?? "";
  const targetType = formData.get("targetType")?.toString() ?? "";
  const areaZone = formData.get("areaZone")?.toString().trim() ?? "";
  const houseNumber = formData.get("houseNumber")?.toString().trim() ?? "";
  const flatUnit = formData.get("flatUnit")?.toString().trim() ?? "";
  const occupancyType = formData.get("occupancyType")?.toString() ?? "";
  if (!targetId || (targetType !== "request" && targetType !== "membership")) return { error: "This resident verification request is invalid.", message: null };
  if (occupancyType !== "landlord" && occupancyType !== "tenant") return { error: "Choose landlord or tenant.", message: null };
  if (areaZone.length < 2 || areaZone.length > 120) return { error: "Enter the resident's area or zone.", message: null };
  if (houseNumber.length < 1 || houseNumber.length > 80) return { error: "Enter the resident's house number or name.", message: null };
  if (flatUnit.length > 80) return { error: "The flat or unit is too long.", message: null };
  const { supabase } = await securityClient();
  const { data, error } = await supabase.rpc("verify_pending_host_location", {
    p_area_zone: areaZone,
    p_flat_unit: flatUnit || null,
    p_house_number: houseNumber,
    p_occupancy_type: occupancyType,
    p_target_id: targetId,
    p_target_type: targetType,
  });
  if (error || !data) {
    console.error("Host location verification failed", { code: error?.code, message: error?.message });
    return { error: "The resident location could not be verified.", message: null };
  }
  revalidatePath("/app/security/locations");
  revalidatePath("/app/admin/invitations");
  return { error: null, message: "Location verified. The administrator can now review this resident." };
}

export async function previewResidentAccess(value: string): Promise<ResidentAccessPreviewResult> {
  const { supabase } = await securityClient();
  const token = parseResidentAccessQr(value);
  if (!token) return { error: "Scan a valid Movmak resident gate QR.", resident: null };
  const { data, error } = await supabase.rpc("preview_resident_access_by_qr", {
    p_token_hash: hashResidentAccessToken(token),
  });
  if (error || !data?.[0]) return { error: "This resident QR is invalid, expired, used, or unavailable.", resident: null };
  return { error: null, resident: data[0] };
}

export async function recordResidentAccess(input: {
  credentialId: string;
  direction: "entry" | "exit" | "denied";
  gateId: string;
  reviewNote?: string;
}): Promise<GateResult> {
  if (!input.credentialId || !input.gateId || !new Set(["entry", "exit", "denied"]).has(input.direction)) {
    return { error: "Choose a valid gate action.", message: null };
  }
  const { supabase } = await securityClient();
  const { data, error } = await supabase.rpc("record_resident_access", {
    p_credential_id: input.credentialId,
    p_direction: input.direction,
    p_gate_id: input.gateId,
    p_review_note: input.reviewNote?.trim() || undefined,
  });
  if (error || !data?.[0]) {
    const message = error?.message ?? "";
    return {
      error: message.includes("duplicate direction")
        ? "This resident's last recorded movement is the same. Add a review note of at least 10 characters to continue."
        : message.includes("restriction match")
          ? "A possible restriction match requires a review note of at least 10 characters."
          : message.includes("denial reason")
            ? "Enter a reason before denying access."
            : "This pass could not be used. It may have expired or already been used.",
      message: null,
    };
  }
  revalidatePath("/app/security/residents");
  revalidatePath("/app/admin/resident-access");
  return {
    error: null,
    message: input.direction === "entry"
      ? "Resident entry recorded."
      : input.direction === "exit"
        ? "Resident exit recorded."
        : "Access denial recorded.",
  };
}

export async function reviewResidentVehicle(_state: GateResult, formData: FormData): Promise<GateResult> {
  const vehicleId = formData.get("vehicleId")?.toString() ?? "";
  const decision = formData.get("decision")?.toString() ?? "";
  const note = formData.get("reviewNote")?.toString().trim() ?? "";
  if (!vehicleId || (decision !== "verified" && decision !== "rejected")) {
    return { error: "Choose a valid vehicle decision.", message: null };
  }
  if (decision === "rejected" && note.length < 3) return { error: "Enter a rejection reason.", message: null };
  const { supabase } = await securityClient();
  const { error } = await supabase.rpc("review_resident_vehicle", {
    p_vehicle_id: vehicleId,
    p_decision: decision,
    p_review_note: note || undefined,
  });
  if (error) return { error: "The vehicle decision could not be saved.", message: null };
  revalidatePath("/app/security/vehicles");
  revalidatePath("/app/resident/vehicles");
  revalidatePath("/app/admin/resident-access");
  return { error: null, message: decision === "verified" ? "Vehicle physically verified." : "Vehicle rejected." };
}

export async function correctResidentAccess(_state: GateResult, formData: FormData): Promise<GateResult> {
  const eventId = formData.get("eventId")?.toString() ?? "";
  const direction = formData.get("direction")?.toString() ?? "";
  const reason = formData.get("reason")?.toString().trim() ?? "";
  if (!eventId || (direction !== "entry" && direction !== "exit") || reason.length < 10) {
    return { error: "Choose the corrected movement and enter a reason of at least 10 characters.", message: null };
  }
  await requireActiveMembership(["admin", "security"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { error } = await supabase.rpc("correct_resident_access_event", {
    p_event_id: eventId,
    p_corrected_direction: direction,
    p_reason: reason,
  });
  if (error) return { error: "Only the latest uncorrected movement can be corrected.", message: null };
  revalidatePath("/app/security/residents");
  revalidatePath("/app/admin/resident-access");
  return { error: null, message: "Correction recorded without erasing the original event." };
}
