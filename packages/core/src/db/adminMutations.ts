import { getSupabaseClient } from "../supabase/client";
import type { DriverProfile, User } from "../types";
import { updateRideStatus } from "./rides";

/** Get the current admin's user ID from the auth session. */
async function getCurrentAdminId(): Promise<string | undefined> {
  try {
    const { data: { user } } = await getSupabaseClient().auth.getUser();
    return user?.id;
  } catch {
    return undefined;
  }
}

/**
 * Log an admin action to the audit trail.
 * Called from each admin mutation to record who did what to whom.
 */
export async function logAdminAction(
  adminId: string,
  action: string,
  targetType: string,
  targetId?: string,
  metadata?: Record<string, unknown>,
  ipAddress?: string
): Promise<void> {
  try {
    const { error } = await getSupabaseClient()
      .from("admin_audit_log")
      .insert({
        admin_id: adminId,
        action,
        target_type: targetType,
        target_id: targetId ?? null,
        metadata: metadata ?? {},
        ip_address: ipAddress ?? null,
      });
    if (error) {
      console.error("Failed to log admin action:", error.message);
    }
  } catch (err) {
    console.error("Failed to log admin action:", err);
  }
}

export async function approveAdminDriver(userId: string): Promise<DriverProfile> {
  const { data: profile, error: fetchError } = await getSupabaseClient()
    .from("driver_profiles")
    .select("vehicle_type")
    .eq("user_id", userId)
    .single();

  if (fetchError) throw fetchError;
  if (!profile?.vehicle_type) {
    throw new Error(
      "Cannot approve driver without a vehicle type. Set vehicle type on the Vehicles page first."
    );
  }

  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .update({
      status: "approved",
      rejection_reason: null,
      is_online: false,
    })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "approved_driver", "driver", userId);
  });
  return data as DriverProfile;
}

export async function rejectAdminDriver(
  userId: string,
  reason: string
): Promise<DriverProfile> {
  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .update({
      status: "pending",
      rejection_reason: reason.trim() || "Application rejected by admin.",
      is_online: false,
    })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "rejected_driver", "driver", userId, { reason });
  });
  return data as DriverProfile;
}

export async function requestChangesAdminDriver(
  userId: string,
  reason: string
): Promise<DriverProfile> {
  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .update({
      status: "needs_info",
      rejection_reason: reason.trim() || "Please update your application documents.",
      is_online: false,
    })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "request_driver_changes", "driver", userId, { reason });
  });
  return data as DriverProfile;
}

export async function suspendAdminDriver(userId: string): Promise<DriverProfile> {
  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .update({ status: "suspended", is_online: false })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "suspended_driver", "driver", userId);
  });
  return data as DriverProfile;
}

export async function reinstateAdminDriver(userId: string): Promise<DriverProfile> {
  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .update({ status: "approved", is_online: false })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "reinstate_driver", "driver", userId);
  });
  return data as DriverProfile;
}

export async function setAdminRiderSuspended(
  userId: string,
  suspended: boolean
): Promise<User> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .update({ is_suspended: suspended })
    .eq("id", userId)
    .eq("role", "rider")
    .select()
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, suspended ? "suspend_rider" : "unsuspend_rider", "rider", userId);
  });
  return data as User;
}

export async function cancelAdminRide(
  rideId: string,
  cancellationReason: string = "admin_cancelled"
): Promise<{ status: string }> {
  const adminId = await getCurrentAdminId();
  const client = getSupabaseClient();
  await client
    .from("rides")
    .update({
      cancellation_reason: cancellationReason,
      cancelled_by: adminId ?? null,
    })
    .eq("id", rideId);

  const result = await updateRideStatus(rideId, "cancel");
  if (adminId) void logAdminAction(adminId, "cancel_ride", "ride", rideId, { cancellationReason });
  return result;
}

export async function processAdminPayout(
  transactionId: string,
  action: "approve" | "reject"
): Promise<void> {
  const status = action === "approve" ? "success" : "failed";
  const { error } = await getSupabaseClient()
    .from("transactions")
    .update({ status })
    .eq("id", transactionId)
    .eq("type", "payout")
    .eq("status", "pending");

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) {
      void logAdminAction(adminId, action === "approve" ? "approve_payout" : "reject_payout", "transaction", transactionId);
    }
  });
}

export type SupportTicketPriority = "low" | "medium" | "high" | "urgent";
export type SupportTicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type PromotionKind = "surge" | "quest" | "coupon";

export interface CreateSupportTicketInput {
  subject: string;
  reporter_name: string;
  body?: string;
  priority?: SupportTicketPriority;
}

export interface UpdateSupportTicketInput {
  subject?: string;
  body?: string;
  priority?: SupportTicketPriority;
  status?: SupportTicketStatus;
  assignee_id?: string | null;
}

export interface CreateSurgeZoneInput {
  name: string;
  multiplier: number;
  center_lat?: number;
  center_lng?: number;
  radius_m?: number;
  active_until?: string | null;
  is_active?: boolean;
}

export interface UpdateSurgeZoneInput {
  name?: string;
  multiplier?: number;
  active_until?: string | null;
  is_active?: boolean;
}

export interface CreateDriverQuestInput {
  title: string;
  trip_goal: number;
  bonus_kes: number;
  starts_at?: string;
  ends_at: string;
  is_active?: boolean;
}

export interface UpdateDriverQuestInput {
  title?: string;
  trip_goal?: number;
  bonus_kes?: number;
  ends_at?: string;
  is_active?: boolean;
}

export interface CreatePromoCodeInput {
  code: string;
  name: string;
  audience_type?: "all" | "rider" | "driver";
  target_user_ids?: string[];
  discount_pct?: number;
  discount_kes?: number;
  max_uses?: number;
  ends_at?: string | null;
  is_active?: boolean;
}

export interface UpdatePromoCodeInput {
  name?: string;
  audience_type?: "all" | "rider" | "driver";
  target_user_ids?: string[];
  discount_pct?: number;
  discount_kes?: number;
  max_uses?: number;
  ends_at?: string | null;
  is_active?: boolean;
}

export interface UpdateAdminVehicleInput {
  vehicle_reg: string;
  vehicle_type: "sedan" | "suv" | "van";
}

async function publishPromoNotifications(promoId: string): Promise<void> {
  try {
    await getSupabaseClient().functions.invoke("promo-publish-notify", {
      body: { promo_id: promoId },
    });
  } catch {
    // Non-blocking notification fanout; promotion create/update should still succeed.
  }
}

async function syncPromoAssignments(
  promoId: string,
  audience: "all" | "rider" | "driver",
  targetUserIds: string[] | undefined
): Promise<void> {
  const normalized = [...new Set((targetUserIds ?? []).map((id) => id.trim()).filter(Boolean))];

  if (normalized.length === 0) {
    await getSupabaseClient()
      .from("promo_assignments")
      .update({ is_active: false })
      .eq("promo_id", promoId);
    return;
  }

  const { data: users, error: usersError } = await getSupabaseClient()
    .from("users")
    .select("id, role")
    .in("id", normalized);
  if (usersError) throw usersError;

  const userRows = users ?? [];
  if (userRows.length !== normalized.length) {
    throw new Error("Some target email addresses did not match an account.");
  }

  if (audience !== "all") {
    const mismatched = userRows.find((row) => row.role !== audience);
    if (mismatched) {
      throw new Error(`Target user is not a ${audience}. Check the email and audience type.`);
    }
  }

  const upserts = userRows.map((row) => ({
    promo_id: promoId,
    user_id: row.id,
    assigned_role: row.role,
    is_active: true,
  }));

  await getSupabaseClient()
    .from("promo_assignments")
    .update({ is_active: false })
    .eq("promo_id", promoId);

  const { error: upsertError } = await getSupabaseClient()
    .from("promo_assignments")
    .upsert(upserts, { onConflict: "promo_id,user_id" });
  if (upsertError) throw upsertError;
}

export interface CreateAdminRiderInput {
  name: string;
  phone?: string;
  email?: string;
}

const NAIROBI_CENTER = { lat: -1.2921, lng: 36.8219 };

/** Provisions a rider row; trigger creates wallet + rider_profile. */
export async function createAdminRider(input: CreateAdminRiderInput) {
  const name = input.name.trim();
  if (!name) throw new Error("Name is required");

  const { data, error } = await getSupabaseClient()
    .from("users")
    .insert({
      firebase_uid: `admin-provisioned-${crypto.randomUUID()}`,
      role: "rider",
      name,
      phone: input.phone?.trim() || null,
      email: input.email?.trim() || null,
    })
    .select("id")
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "create_rider", "rider", data.id, {
      name: input.name,
      has_phone: !!input.phone,
      has_email: !!input.email,
    });
  });
  return data;
}

export async function createAdminSupportTicket(input: CreateSupportTicketInput) {
  const { data, error } = await getSupabaseClient()
    .from("support_tickets")
    .insert({
      subject: input.subject.trim(),
      reporter_name: input.reporter_name.trim(),
      body: input.body?.trim() || null,
      priority: input.priority ?? "medium",
    })
    .select("id")
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "create_support_ticket", "support_ticket", data.id);
  });
  return data;
}

export async function updateAdminSupportTicket(
  ticketId: string,
  input: UpdateSupportTicketInput
) {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (input.subject !== undefined) patch.subject = input.subject.trim();
  if (input.body !== undefined) patch.body = input.body.trim() || null;
  if (input.priority !== undefined) patch.priority = input.priority;
  if (input.status !== undefined) patch.status = input.status;
  if (input.assignee_id !== undefined) patch.assignee_id = input.assignee_id;

  const { data, error } = await getSupabaseClient()
    .from("support_tickets")
    .update(patch)
    .eq("id", ticketId)
    .select("id")
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "update_support_ticket", "support_ticket", ticketId, { ...patch } as Record<string, unknown>);
  });
  return data;
}

export async function createAdminSurgeZone(input: CreateSurgeZoneInput) {
  const { data, error } = await getSupabaseClient()
    .from("surge_zones")
    .insert({
      name: input.name.trim(),
      multiplier: input.multiplier,
      center_lat: input.center_lat ?? NAIROBI_CENTER.lat,
      center_lng: input.center_lng ?? NAIROBI_CENTER.lng,
      radius_m: input.radius_m ?? 3000,
      active_until: input.active_until ?? null,
      is_active: input.is_active ?? true,
    })
    .select("id")
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "create_surge_zone", "surge_zone", data.id, { ...input } as unknown as Record<string, unknown>);
  });
  return data;
}

export async function updateAdminSurgeZone(
  id: string,
  input: UpdateSurgeZoneInput
) {
  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.multiplier !== undefined) patch.multiplier = input.multiplier;
  if (input.active_until !== undefined) patch.active_until = input.active_until;
  if (input.is_active !== undefined) patch.is_active = input.is_active;

  const { data, error } = await getSupabaseClient()
    .from("surge_zones")
    .update(patch)
    .eq("id", id)
    .select("id")
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "update_surge_zone", "surge_zone", id, patch);
  });
  return data;
}

export async function createAdminDriverQuest(input: CreateDriverQuestInput) {
  const { data, error } = await getSupabaseClient()
    .from("driver_quests")
    .insert({
      title: input.title.trim(),
      trip_goal: input.trip_goal,
      bonus_kes: input.bonus_kes,
      starts_at: input.starts_at ?? new Date().toISOString(),
      ends_at: input.ends_at,
      is_active: input.is_active ?? true,
    })
    .select("id")
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "create_driver_quest", "driver_quest", data.id, { ...input } as unknown as Record<string, unknown>);
  });
  return data;
}

export async function updateAdminDriverQuest(
  id: string,
  input: UpdateDriverQuestInput
) {
  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.trip_goal !== undefined) patch.trip_goal = input.trip_goal;
  if (input.bonus_kes !== undefined) patch.bonus_kes = input.bonus_kes;
  if (input.ends_at !== undefined) patch.ends_at = input.ends_at;
  if (input.is_active !== undefined) patch.is_active = input.is_active;

  const { data, error } = await getSupabaseClient()
    .from("driver_quests")
    .update(patch)
    .eq("id", id)
    .select("id")
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "update_driver_quest", "driver_quest", id, patch);
  });
  return data;
}

export async function createAdminPromoCode(input: CreatePromoCodeInput) {
  const audience = input.audience_type ?? "all";
  const { data, error } = await getSupabaseClient()
    .from("promo_codes")
    .insert({
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      audience_type: audience,
      discount_pct: input.discount_pct ?? null,
      discount_kes: input.discount_kes ?? null,
      max_uses: input.max_uses ?? null,
      ends_at: input.ends_at ?? null,
      is_active: input.is_active ?? true,
    })
    .select("id")
    .single();

  if (error) throw error;
  await syncPromoAssignments(data.id, audience, input.target_user_ids);
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "create_promo_code", "promotion", data.id, { ...input } as unknown as Record<string, unknown>);
  });
  if (input.is_active ?? true) {
    void publishPromoNotifications(data.id);
  }
  return data;
}

export async function updateAdminPromoCode(
  id: string,
  input: UpdatePromoCodeInput
) {
  const { data: beforeRow } = await getSupabaseClient()
    .from("promo_codes")
    .select("is_active, audience_type")
    .eq("id", id)
    .maybeSingle();
  const wasActive = Boolean(beforeRow?.is_active);
  const audience = (input.audience_type ?? beforeRow?.audience_type ?? "all") as
    | "all"
    | "rider"
    | "driver";

  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.audience_type !== undefined) patch.audience_type = input.audience_type;
  if (input.discount_pct !== undefined) patch.discount_pct = input.discount_pct;
  if (input.discount_kes !== undefined) patch.discount_kes = input.discount_kes;
  if (input.max_uses !== undefined) patch.max_uses = input.max_uses;
  if (input.ends_at !== undefined) patch.ends_at = input.ends_at;
  if (input.is_active !== undefined) patch.is_active = input.is_active;

  const { data, error } = await getSupabaseClient()
    .from("promo_codes")
    .update(patch)
    .eq("id", id)
    .select("id")
    .single();

  if (error) throw error;
  if (input.target_user_ids !== undefined || input.audience_type !== undefined) {
    await syncPromoAssignments(id, audience, input.target_user_ids);
  }
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "update_promo_code", "promotion", id, patch);
  });

  const nowActive = input.is_active ?? wasActive;
  if (!wasActive && nowActive) {
    void publishPromoNotifications(id);
  }
  return data;
}

export async function updateAdminVehicle(
  driverId: string,
  input: UpdateAdminVehicleInput
) {
  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .update({
      vehicle_reg: input.vehicle_reg.trim(),
      vehicle_type: input.vehicle_type,
    })
    .eq("user_id", driverId)
    .select("user_id")
    .single();

  if (error) throw error;
  getCurrentAdminId().then((adminId) => {
    if (adminId) void logAdminAction(adminId, "update_vehicle", "vehicle", driverId, { ...input });
  });
  return data;
}

/* ---- Admin Refund Management ---- */

/**
 * Refund a completed transaction (topup or ride_payment).
 * Credits the user's wallet and creates a refund transaction record
 * linked to the original via refunded_transaction_id.
 */
export async function refundTransaction(
  txId: string,
  reason: string,
  adminId: string
): Promise<void> {
  const client = getSupabaseClient();

  // 1. Fetch original transaction
  const { data: original, error: fetchError } = await client
    .from("transactions")
    .select("*")
    .eq("id", txId)
    .single();

  if (fetchError || !original) throw new Error("Transaction not found");
  if (original.status !== "success") throw new Error("Can only refund successful transactions");
  if (!["topup", "ride_payment"].includes(original.type)) {
    throw new Error("Can only refund top-up or ride payment transactions");
  }

  // 2. Check no existing refund
  const { data: existingRefund } = await client
    .from("transactions")
    .select("id")
    .eq("refunded_transaction_id", txId)
    .maybeSingle();

  if (existingRefund) throw new Error("Transaction already refunded");

  const amount = Number(original.amount_kes);
  if (amount <= 0) throw new Error("Invalid transaction amount");

  // 3. Create refund transaction and credit wallet atomically via RPC
  const { data: refundTxId, error: creditError } = await client.rpc("credit_wallet", {
    p_user_id: original.user_id,
    p_amount_kes: amount,
    p_type: "refund",
    p_mpesa_ref: `refund-${txId.slice(0, 8)}`,
  });

  if (creditError) throw creditError;

  // 4. Link the refund to the original transaction
  const { error: linkError } = await client
    .from("transactions")
    .update({ refunded_transaction_id: txId })
    .eq("id", refundTxId);

  if (linkError) throw linkError;

  // 5. Audit log
  void logAdminAction(adminId, "refund_transaction", "transaction", txId, {
    reason,
    refund_amount: amount,
    refund_tx_id: refundTxId,
  });
}
