import type { Database } from "@/types/database.types";

type PublicSchema = Database["public"];
type OrganizationTable = PublicSchema["Tables"]["organizations"];
type ProfileTable = PublicSchema["Tables"]["user_profiles"];
type MembershipTable = PublicSchema["Tables"]["organization_memberships"];
type InvitationTable = PublicSchema["Tables"]["invitation_credentials"];
type HostCodeTable = PublicSchema["Tables"]["host_verification_codes"];
type VisitTable = PublicSchema["Tables"]["visits"];

type InvitationsWithAuthorization = {
  Row: InvitationTable["Row"] & { purpose: string | null; max_companion_count: number | null; invitation_kind: string };
  Insert: InvitationTable["Insert"] & { purpose?: string | null; max_companion_count?: number | null; invitation_kind?: string };
  Update: InvitationTable["Update"] & { purpose?: string | null; max_companion_count?: number | null; invitation_kind?: string };
  Relationships: InvitationTable["Relationships"];
};

type HostCodesWithPurpose = {
  Row: HostCodeTable["Row"] & { purpose: string | null };
  Insert: HostCodeTable["Insert"] & { purpose?: string | null };
  Update: HostCodeTable["Update"] & { purpose?: string | null };
  Relationships: HostCodeTable["Relationships"];
};

type ResidentNotificationsTable = {
  Row: { id: string; organization_id: string; resident_membership_id: string; visit_id: string; event_type: string; message: string; read_at: string | null; created_at: string };
  Insert: { id?: string; organization_id: string; resident_membership_id: string; visit_id: string; event_type: string; message: string; read_at?: string | null; created_at?: string };
  Update: { read_at?: string | null };
  Relationships: [];
};

type OrganizationGatesTable = {
  Row: { id: string; organization_id: string; name: string; is_active: boolean; created_at: string; updated_at: string };
  Insert: { id?: string; organization_id: string; name: string; is_active?: boolean; created_at?: string; updated_at?: string };
  Update: { name?: string; is_active?: boolean; updated_at?: string };
  Relationships: [];
};

type OrganizationsWithWebsite = {
  Row: OrganizationTable["Row"] & { website_url: string | null; physical_address: string | null; address_country: string | null; address_state: string | null; address_lga: string | null; address_street: string | null; address_additional: string | null };
  Insert: OrganizationTable["Insert"] & { website_url?: string | null; physical_address?: string | null; address_country?: string | null; address_state?: string | null; address_lga?: string | null; address_street?: string | null; address_additional?: string | null };
  Update: OrganizationTable["Update"] & { website_url?: string | null; physical_address?: string | null; address_country?: string | null; address_state?: string | null; address_lga?: string | null; address_street?: string | null; address_additional?: string | null };
  Relationships: OrganizationTable["Relationships"];
};

type VisitsWithGates = {
  Row: VisitTable["Row"] & { check_in_gate_id: string | null; check_out_gate_id: string | null };
  Insert: VisitTable["Insert"] & { check_in_gate_id?: string | null; check_out_gate_id?: string | null };
  Update: VisitTable["Update"] & { check_in_gate_id?: string | null; check_out_gate_id?: string | null };
  Relationships: VisitTable["Relationships"];
};

type ProfilesWithAddress = {
  Row: ProfileTable["Row"] & { contact_email: string | null; address: string | null; occupancy_type: string | null; profile_photo_path: string | null; verified_phone_e164: string | null; phone_verified_at: string | null; resident_status: string | null; property_status: string | null; area_zone: string | null; house_number: string | null; flat_unit: string | null };
  Insert: ProfileTable["Insert"] & { contact_email?: string | null; address?: string | null; occupancy_type?: string | null; profile_photo_path?: string | null; verified_phone_e164?: string | null; phone_verified_at?: string | null; resident_status?: string | null; property_status?: string | null; area_zone?: string | null; house_number?: string | null; flat_unit?: string | null };
  Update: ProfileTable["Update"] & { contact_email?: string | null; address?: string | null; occupancy_type?: string | null; profile_photo_path?: string | null; verified_phone_e164?: string | null; phone_verified_at?: string | null; resident_status?: string | null; property_status?: string | null; area_zone?: string | null; house_number?: string | null; flat_unit?: string | null };
  Relationships: ProfileTable["Relationships"];
};

type MembershipsWithVerification = {
  Row: MembershipTable["Row"] & {
    approved_at: string | null;
    approved_by_membership_id: string | null;
    location_verified_at: string | null;
    location_verified_by_membership_id: string | null;
    profile_reapproval_required_at: string | null;
  };
  Insert: MembershipTable["Insert"] & {
    approved_at?: string | null;
    approved_by_membership_id?: string | null;
    location_verified_at?: string | null;
    location_verified_by_membership_id?: string | null;
    profile_reapproval_required_at?: string | null;
  };
  Update: MembershipTable["Update"] & {
    approved_at?: string | null;
    approved_by_membership_id?: string | null;
    location_verified_at?: string | null;
    location_verified_by_membership_id?: string | null;
    profile_reapproval_required_at?: string | null;
  };
  Relationships: MembershipTable["Relationships"];
};

type PendingFunctions = Omit<
  PublicSchema["Functions"],
  "create_organization_with_admin" | "preview_visit_by_qr" | "get_currently_inside" |
  "update_organization_settings" | "update_visit_companions" | "update_my_primary_resident_profile" |
  "list_pending_host_location_verifications" | "verify_pending_host_location"
  | "report_my_lost_phone" | "report_lost_phone_for_member"
  | "verify_and_restore_lost_phone_member" | "list_organization_lost_phone_verifications"
> & {
  create_organization_with_admin: {
    Args: { p_name: string; p_website_url: string; p_timezone?: string };
    Returns: { membership_id: string; organization_id: string }[];
  };
  create_organization_with_admin_v2: {
    Args: { p_name: string; p_website_url: string; p_physical_address: string; p_timezone?: string };
    Returns: { membership_id: string; organization_id: string }[];
  };
  preview_visit_by_qr: {
    Args: { p_qr_token_hash: string };
    Returns: {
      group_size: number;
      host_address: string | null;
      host_name: string;
      host_phone: string | null;
      purpose: string;
      visit_id: string;
      visit_reference: string;
      visit_status: PublicSchema["Enums"]["visit_status"];
      visitor_name: string;
      visitor_phone: string;
      authorization_source: "legacy" | "public_link" | "resident_direct" | "security_gate";
      authorized_companion_count: number;
      declared_companion_count: number;
      admitted_companion_count: number | null;
      possible_restriction_match: boolean;
    }[];
  };
  get_currently_inside: {
    Args: never;
    Returns: {
      checked_in_at: string;
      group_size: number;
      host_address: string | null;
      host_name: string;
      host_phone: string | null;
      purpose: string;
      visit_id: string;
      visit_reference: string;
      visitor_name: string;
      authorization_source: "legacy" | "public_link" | "resident_direct" | "security_gate";
      authorized_companion_count: number;
      declared_companion_count: number;
      admitted_companion_count: number | null;
    }[];
  };
  get_currently_inside_v2: {
    Args: never;
    Returns: {
      checked_in_at: string; group_size: number; host_address: string | null;
      host_name: string; host_phone: string | null; purpose: string; visit_id: string;
      visit_reference: string; visitor_name: string;
      authorization_source: "legacy" | "public_link" | "resident_direct" | "security_gate";
      authorized_companion_count: number; declared_companion_count: number;
      admitted_companion_count: number | null; check_in_gate_name: string | null;
    }[];
  };
  update_visit_companions: {
    Args: { p_companion_count: number; p_visit_id: string };
    Returns: number;
  };
  update_organization_settings: {
    Args: { p_logo_url: string | null; p_website_url: string };
    Returns: boolean;
  };
  update_organization_settings_v2: {
    Args: { p_logo_url: string | null; p_physical_address: string; p_website_url: string };
    Returns: boolean;
  };
  update_organization_settings_v3: {
    Args: { p_logo_url: string | null; p_website_url: string; p_address_country: string; p_address_state: string; p_address_lga: string; p_address_street: string; p_address_additional?: string | null };
    Returns: boolean;
  };
  update_organization_settings_v4: {
    Args: { p_name: string; p_logo_url: string | null; p_website_url: string; p_address_country: string; p_address_state: string; p_address_lga: string; p_address_street: string; p_address_additional?: string | null };
    Returns: boolean;
  };
  update_my_admin_contact_details: {
    Args: { p_contact_email: string | null; p_contact_phone: string | null };
    Returns: boolean;
  };
  get_organization_policies: {
    Args: never;
    Returns: { organization_timezone: string; emergency_contact_name: string | null; emergency_contact_phone: string | null; gate_instructions: string | null; max_visitor_companions: number; allowed_visitor_purposes: string[]; visitor_data_retention_days: number; updated_at: string }[];
  };
  update_organization_policies: {
    Args: { p_timezone: string; p_emergency_contact_name: string | null; p_emergency_contact_phone: string | null; p_gate_instructions: string | null; p_max_visitor_companions: number; p_allowed_visitor_purposes: string[]; p_visitor_data_retention_days: number };
    Returns: boolean;
  };
  list_my_admin_notifications: {
    Args: { p_filter?: string };
    Returns: { notification_id: string; notification_type: string; title: string; message: string; action_path: string; severity: string; created_at: string; read_at: string | null }[];
  };
  get_my_admin_notification_count: { Args: never; Returns: number };
  manage_my_admin_notification: { Args: { p_notification_id: string; p_action: "read" | "archive" }; Returns: boolean };
  mark_all_my_admin_notifications_read: { Args: never; Returns: number };
  register_invited_visit_idempotent: {
    Args: {
      p_full_name: string;
      p_group_size: number;
      p_idempotency_key_hash: string;
      p_input_fingerprint: string;
      p_invitation_token_hash: string;
      p_phone: string;
      p_purpose: string;
      p_qr_token_hash: string;
    };
    Returns: {
      registered_visit_id: string;
      registered_visit_reference: string;
      replayed: boolean;
    }[];
  };
  issue_host_credentials_v2: {
    Args: { p_invitation_token_hash: string; p_host_code_hash: string; p_purpose: string; p_max_companion_count: number };
    Returns: { invitation_expires_at: string; host_code_expires_at: string }[];
  };
  issue_resident_host_code: {
    Args: { p_code_hash: string; p_purpose: string };
    Returns: { host_code_expires_at: string }[];
  };
  issue_resident_invitation_link: {
    Args: { p_invitation_token_hash: string; p_purpose: string };
    Returns: { invitation_expires_at: string; max_companion_count: number }[];
  };
  verify_host_code_v2: {
    Args: { p_code_hash: string; p_organization_id: string };
    Returns: { verified_attempt_id: number; verified_host_membership_id: string; verified_host_name: string; verified_host_user_id: string; verified_purpose: string }[];
  };
  register_invited_visit_v2: {
    Args: { p_invitation_token_hash: string; p_full_name: string; p_phone: string; p_qr_token_hash: string; p_idempotency_key_hash: string; p_input_fingerprint: string; p_declared_companion_count: number };
    Returns: { registered_visit_id: string; registered_visit_reference: string; replayed: boolean }[];
  };
  register_resident_expected_visit_v2: {
    Args: { p_full_name: string; p_phone: string; p_purpose: string; p_qr_token_hash: string; p_idempotency_key_hash: string; p_input_fingerprint: string; p_companion_count: number };
    Returns: { registered_visit_id: string; registered_visit_reference: string; replayed: boolean }[];
  };
  record_visitor_arrival: { Args: { p_qr_token_hash: string }; Returns: boolean };
  decide_visit_by_qr: {
    Args: { p_qr_token_hash: string; p_decision: "allowed" | "denied" | "contact_resident"; p_admitted_companion_count?: number; p_reason_category?: string; p_confidential_note?: string };
    Returns: { decided_visit_id: string; decided_visit_reference: string; resulting_status: "expected" | "inside" | "left" | "denied" }[];
  };
  decide_visit_by_qr_v2: {
    Args: { p_qr_token_hash: string; p_decision: "allowed" | "denied" | "contact_resident"; p_admitted_companion_count?: number; p_reason_category?: string; p_confidential_note?: string; p_arrival_mode?: "on_foot" | "vehicle" };
    Returns: { decided_visit_id: string; decided_visit_reference: string; resulting_status: "expected" | "inside" | "left" | "denied" }[];
  };
  decide_visit_by_qr_v3: {
    Args: { p_qr_token_hash: string; p_decision: "allowed" | "denied" | "contact_resident"; p_admitted_companion_count?: number; p_reason_category?: string; p_confidential_note?: string; p_arrival_mode?: "on_foot" | "vehicle"; p_gate_id: string };
    Returns: { decided_visit_id: string; decided_visit_reference: string; resulting_status: "expected" | "inside" | "left" | "denied" }[];
  };
  check_out_visit_v2: {
    Args: { p_visit_id: string };
    Returns: { checked_out_visit_id: string; checked_out_visit_reference: string }[];
  };
  check_out_visit_v3: {
    Args: { p_visit_id: string; p_gate_id: string };
    Returns: { checked_out_visit_id: string; checked_out_visit_reference: string }[];
  };
  check_out_visit_by_qr: {
    Args: { p_qr_token_hash: string; p_gate_id: string };
    Returns: { checked_out_visit_id: string; checked_out_visit_reference: string }[];
  };
  list_access_restrictions: {
    Args: never;
    Returns: { restriction_id: string; full_name: string; normalized_phone: string | null; reason_category: string; confidential_note: string | null; restriction_status: string; starts_at: string; expires_at: string | null; created_at: string; created_by_name: string; approved_by_name: string | null }[];
  };
  create_access_restriction: {
    Args: { p_full_name: string; p_normalized_phone: string; p_reason_category: string; p_confidential_note: string; p_expires_at?: string };
    Returns: string;
  };
  update_access_restriction_status: { Args: { p_restriction_id: string; p_status: string }; Returns: boolean };
  sync_my_verified_phone: { Args: never; Returns: string };
  update_my_primary_resident_profile: {
    Args: {
      p_area_zone: string;
      p_contact_email: string | null;
      p_flat_unit?: string | null;
      p_full_name: string;
      p_house_number: string;
      p_property_status: string;
    };
    Returns: boolean;
  };
  update_my_member_personal_details: {
    Args: { p_contact_email: string | null; p_full_name: string; p_profile_photo_path?: string | null };
    Returns: boolean;
  };
  update_my_residence_details: {
    Args: { p_area_zone: string; p_flat_unit?: string | null; p_house_number: string; p_property_status: string };
    Returns: boolean;
  };
  create_family_invitation: {
    Args: { p_email: string; p_expires_at: string; p_full_name: string; p_token_hash: string };
    Returns: { household_id: string; invitation_id: string }[];
  };
  create_family_phone_invitation: {
    Args: { p_expires_at: string; p_full_name: string; p_phone_e164: string; p_token_hash: string };
    Returns: { household_id: string; invitation_id: string }[];
  };
  mark_family_invitation_delivery: {
    Args: { p_invitation_id: string; p_provider_code?: string | null; p_status: string };
    Returns: boolean;
  };
  list_my_family_invitations: {
    Args: never;
    Returns: { invitation_id: string; full_name: string; email: string; status: string; expires_at: string; created_at: string }[];
  };
  list_my_family_invitations_v2: {
    Args: never;
    Returns: { invitation_id: string; full_name: string; phone_e164: string | null; legacy_email: string | null; status: string; expires_at: string; created_at: string }[];
  };
  revoke_family_invitation: { Args: { p_invitation_id: string }; Returns: boolean };
  accept_family_invitation: { Args: { p_token_hash: string }; Returns: string };
  submit_resident_security_report: { Args: { p_category: string; p_details: string }; Returns: string };
  list_my_security_reports: { Args: never; Returns: { report_id: string; category: string; details: string; status: string; submitted_at: string; updated_at: string }[] };
  list_organization_security_reports: { Args: { p_status?: string | null }; Returns: { report_id: string; resident_name: string; category: string; details: string; status: string; submitted_at: string; updated_at: string }[] };
  update_security_report_status: { Args: { p_report_id: string; p_status: string }; Returns: boolean };
  report_my_lost_phone: { Args: { p_details: string }; Returns: string };
  report_lost_phone_for_member: { Args: { p_membership_id: string; p_details: string }; Returns: string };
  verify_and_restore_lost_phone_member: { Args: { p_report_id: string; p_verified_in_person: boolean }; Returns: boolean };
  list_organization_lost_phone_verifications: { Args: never; Returns: { report_id: string; verified_at: string; verified_by_name: string; access_restored: boolean }[] };
  register_resident_expected_visit: {
    Args: { p_full_name: string; p_phone: string; p_purpose: string; p_qr_token_hash: string; p_idempotency_key_hash: string; p_input_fingerprint: string; p_group_size: number };
    Returns: { registered_visit_id: string; registered_visit_reference: string; replayed: boolean }[];
  };
  register_gate_visit_idempotent: {
    Args: { p_host_membership_id: string; p_full_name: string; p_phone: string; p_phone_not_provided: boolean; p_purpose: string; p_group_size: number; p_host_code_attempt_id?: number; p_idempotency_key_hash: string; p_input_fingerprint: string };
    Returns: { registered_visit_id: string; registered_visit_reference: string; replayed: boolean }[];
  };
  register_gate_visit_idempotent_v2: {
    Args: { p_host_membership_id: string; p_full_name: string; p_phone: string; p_phone_not_provided: boolean; p_purpose: string; p_group_size: number; p_host_code_attempt_id?: number; p_idempotency_key_hash: string; p_input_fingerprint: string; p_arrival_mode: "on_foot" | "vehicle" };
    Returns: { registered_visit_id: string; registered_visit_reference: string; replayed: boolean }[];
  };
  register_gate_visit_idempotent_v3: {
    Args: { p_host_membership_id: string; p_full_name: string; p_phone: string; p_phone_not_provided: boolean; p_purpose: string; p_group_size: number; p_host_code_attempt_id?: number; p_idempotency_key_hash: string; p_input_fingerprint: string; p_arrival_mode: "on_foot" | "vehicle"; p_gate_id: string };
    Returns: { registered_visit_id: string; registered_visit_reference: string; replayed: boolean }[];
  };
  register_gate_visit_idempotent_v4: {
    Args: { p_host_membership_id: string; p_full_name: string; p_phone: string; p_phone_not_provided: boolean; p_purpose: string; p_group_size: number; p_host_code_attempt_id?: number; p_idempotency_key_hash: string; p_input_fingerprint: string; p_arrival_mode: "on_foot" | "vehicle"; p_gate_id: string };
    Returns: { registered_visit_id: string; registered_visit_reference: string; replayed: boolean }[];
  };
  get_authorized_visit_detail: {
    Args: { p_visit_id: string };
    Returns: {
      checked_in_at: string | null; checked_in_by_name: string | null;
      checked_out_at: string | null; checked_out_by_name: string | null;
      entry_method: PublicSchema["Enums"]["visit_entry_method"];
      group_size: number; host_address: string | null; host_name: string;
      host_occupancy_type: string | null; host_phone: string | null;
      purpose: string; registered_at: string; visit_id: string;
      visit_reference: string; visit_status: PublicSchema["Enums"]["visit_status"];
      visitor_name: string; visitor_phone: string | null;
    }[];
  };
  get_authorized_visit_detail_v2: {
    Args: { p_visit_id: string };
    Returns: {
      checked_in_at: string | null; checked_in_by_name: string | null;
      checked_out_at: string | null; checked_out_by_name: string | null;
      entry_method: PublicSchema["Enums"]["visit_entry_method"]; group_size: number;
      host_address: string | null; host_name: string; host_occupancy_type: string | null;
      host_phone: string | null; purpose: string; registered_at: string; visit_id: string;
      visit_reference: string; visit_status: PublicSchema["Enums"]["visit_status"];
      visitor_name: string; visitor_phone: string | null;
      check_in_gate_name: string | null; check_out_gate_name: string | null;
    }[];
  };
  get_pending_member_review_details: {
    Args: never;
    Returns: {
      address: string | null; full_name: string | null; location_verified_at: string | null;
      location_verified_by_name: string | null; occupancy_type: string | null;
      phone: string | null; profile_photo_path: string | null; request_id: string;
    }[];
  };
  list_pending_host_location_verifications: {
    Args: never;
    Returns: {
      address: string | null; area_zone: string | null; flat_unit: string | null;
      contact_email: string | null; full_name: string | null; host_user_id: string; house_number: string | null;
      location_verified_at: string | null; location_verified_by_name: string | null;
      occupancy_type: string | null; phone: string | null; profile_photo_path: string | null; property_status: string | null;
      requested_at: string; verification_target_id: string; verification_target_type: string;
    }[];
  };
  list_security_visit_history: {
    Args: { p_status?: PublicSchema["Enums"]["visit_status"] | null };
    Returns: {
      checked_in_at: string | null; checked_out_at: string | null; group_size: number;
      host_address: string | null; host_name: string; host_phone: string | null;
      purpose: string; registered_at: string; visit_id: string; visit_reference: string;
      visit_status: PublicSchema["Enums"]["visit_status"]; visitor_name: string; visitor_phone: string | null;
    }[];
  };
  preview_organization_join_branding: {
    Args: { p_token_hash: string };
    Returns: {
      organization_logo_url: string | null;
      organization_name: string;
      requested_role: PublicSchema["Enums"]["organization_role"];
    }[];
  };
  verify_pending_host_location: {
    Args: { p_area_zone: string; p_flat_unit: string | null; p_house_number: string; p_occupancy_type: string; p_target_id: string; p_target_type: string };
    Returns: boolean;
  };
  issue_resident_access_credential: {
    Args: { p_token_hash: string };
    Returns: { credential_id: string; expires_at: string }[];
  };
  check_my_resident_access_credential: {
    Args: { p_token_hash: string };
    Returns: { credential_id: string; expires_at: string }[];
  };
  preview_resident_access_by_qr: {
    Args: { p_token_hash: string };
    Returns: ResidentAccessPreview[];
  };
  list_organization_gates: {
    Args: never;
    Returns: { gate_id: string; gate_name: string; is_active: boolean }[];
  };
  manage_organization_gate: {
    Args: { p_gate_id: string | null; p_name: string; p_is_active?: boolean };
    Returns: string;
  };
  record_resident_access: {
    Args: { p_credential_id: string; p_direction: "entry" | "exit" | "denied"; p_gate_id: string; p_review_note?: string | null };
    Returns: { access_event_id: string; recorded_direction: string; recorded_at: string }[];
  };
  correct_resident_access_event: {
    Args: { p_event_id: string; p_corrected_direction: "entry" | "exit"; p_reason: string };
    Returns: string;
  };
  list_resident_access_inventory: {
    Args: never;
    Returns: { resident_membership_id: string; resident_name: string; member_kind: string; resident_address: string; recorded_entry_at: string; gate_name: string }[];
  };
  list_resident_access_history: {
    Args: { p_limit?: number };
    Returns: ResidentAccessHistory[];
  };
  save_my_resident_vehicle: {
    Args: { p_vehicle_id: string | null; p_plate: string; p_make: string; p_model: string; p_color: string; p_vehicle_type: string };
    Returns: string;
  };
  list_my_resident_vehicles: {
    Args: never;
    Returns: ResidentVehicle[];
  };
  change_my_resident_vehicle_status: {
    Args: { p_vehicle_id: string; p_status: "inactive" | "sold" | "stolen" };
    Returns: boolean;
  };
  list_resident_vehicle_inventory: {
    Args: { p_status?: string | null };
    Returns: ResidentVehicleInventory[];
  };
  get_admin_dashboard_counts: {
    Args: never;
    Returns: {
      pending_member_count: number;
      pending_vehicle_count: number;
      open_report_count: number;
      active_gate_count: number;
      first_active_gate_name: string | null;
      active_security_count: number;
    }[];
  };
  get_admin_recent_gate_activity: {
    Args: never;
    Returns: {
      visit_id: string;
      visitor_name: string;
      visit_reference: string;
      visit_status: PublicSchema["Enums"]["visit_status"];
      registered_at: string;
      checked_in_at: string | null;
      checked_out_at: string | null;
    }[];
  };
  get_security_notification_count: {
    Args: never;
    Returns: number;
  };
  review_resident_vehicle: {
    Args: { p_vehicle_id: string; p_decision: "verified" | "rejected"; p_review_note?: string | null };
    Returns: boolean;
  };
};

type ResidentAccessPreview = {
  credential_id: string;
  resident_membership_id: string;
  resident_name: string;
  member_kind: string;
  resident_address: string;
  expires_at: string;
  last_direction: string | null;
  last_event_at: string | null;
  possible_restriction_match: boolean;
};

type ResidentAccessHistory = {
  access_event_id: string;
  resident_membership_id: string;
  resident_name: string;
  member_kind: string;
  resident_address: string;
  direction: string;
  gate_name: string;
  recorded_by_name: string;
  occurred_at: string;
  review_note: string | null;
  possible_restriction_match: boolean;
  corrects_event_id: string | null;
};

type ResidentVehicle = {
  vehicle_id: string;
  plate_display: string;
  make: string;
  model: string;
  color: string;
  vehicle_type: string;
  vehicle_status: string;
  review_note: string | null;
  updated_at: string;
};

type ResidentVehicleInventory = ResidentVehicle & {
  resident_name: string;
  resident_address: string;
  verified_by_name: string | null;
  verified_at: string | null;
};

export type DatabaseWithPendingOnboarding = Omit<Database, "public"> & {
  public: Omit<PublicSchema, "Tables" | "Functions"> & {
    Tables: Omit<PublicSchema["Tables"], "organizations" | "organization_memberships" | "user_profiles" | "invitation_credentials" | "host_verification_codes" | "visits"> & {
      organizations: OrganizationsWithWebsite;
      organization_memberships: MembershipsWithVerification;
      user_profiles: ProfilesWithAddress;
      invitation_credentials: InvitationsWithAuthorization;
      host_verification_codes: HostCodesWithPurpose;
      visits: VisitsWithGates;
      resident_notifications: ResidentNotificationsTable;
      organization_gates: OrganizationGatesTable;
    };
    Functions: PendingFunctions;
  };
};
