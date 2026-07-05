import {
  approveAdminDriver,
  callMatchDriver,
  cancelAdminRide,
  createAdminDriverQuest,
  createAdminPromoCode,
  createAdminSupportTicket,
  createAdminRider,
  createAdminSurgeZone,
  refundTransaction as coreRefundTransaction,
  rejectAdminDriver,
  reinstateAdminDriver,
  setAdminRiderSuspended,
  suspendAdminDriver,
  updateAdminDriverQuest,
  updateAdminPromoCode,
  updateAdminSupportTicket,
  updateAdminSurgeZone,
  updateAdminVehicle,
  type CreateDriverQuestInput,
  type CreatePromoCodeInput,
  type CreateSupportTicketInput,
  type CreateAdminRiderInput,
  type CreateSurgeZoneInput,
  type PromotionKind,
  type UpdateAdminVehicleInput,
  type UpdateDriverQuestInput,
  type UpdatePromoCodeInput,
  type UpdateSupportTicketInput,
  type UpdateSurgeZoneInput,
  requestChangesAdminDriver,
  processAdminPayout,
} from "@ride-hailing/core";

export async function approveDriver(driverId: string) {
  await approveAdminDriver(driverId);
}

export async function rejectDriver(driverId: string, reason: string) {
  await rejectAdminDriver(driverId, reason);
}

export async function suspendDriver(driverId: string) {
  await suspendAdminDriver(driverId);
}

export async function reinstateDriver(driverId: string) {
  await reinstateAdminDriver(driverId);
}

export async function suspendRider(riderId: string) {
  await setAdminRiderSuspended(riderId, true);
}

export async function reinstateRider(riderId: string) {
  await setAdminRiderSuspended(riderId, false);
}

export async function cancelRide(rideId: string, cancellationReason = "admin_cancelled") {
  await cancelAdminRide(rideId, cancellationReason);
}

export async function rematchRide(rideId: string) {
  await callMatchDriver(rideId);
}

export async function createSupportTicket(input: CreateSupportTicketInput) {
  await createAdminSupportTicket(input);
}

export async function createRider(input: CreateAdminRiderInput) {
  await createAdminRider(input);
}

export async function updateSupportTicket(
  ticketId: string,
  input: UpdateSupportTicketInput
) {
  await updateAdminSupportTicket(ticketId, input);
}

export type CreatePromotionInput =
  | ({ kind: "surge" } & CreateSurgeZoneInput)
  | ({ kind: "quest" } & CreateDriverQuestInput)
  | ({ kind: "coupon" } & CreatePromoCodeInput);

export type UpdatePromotionInput =
  | { kind: "surge"; id: string; patch: UpdateSurgeZoneInput }
  | { kind: "quest"; id: string; patch: UpdateDriverQuestInput }
  | { kind: "coupon"; id: string; patch: UpdatePromoCodeInput };

export async function createPromotion(input: CreatePromotionInput) {
  switch (input.kind) {
    case "surge":
      await createAdminSurgeZone(input);
      break;
    case "quest":
      await createAdminDriverQuest(input);
      break;
    case "coupon":
      await createAdminPromoCode(input);
      break;
  }
}

export async function updatePromotion(input: UpdatePromotionInput) {
  switch (input.kind) {
    case "surge":
      await updateAdminSurgeZone(input.id, input.patch);
      break;
    case "quest":
      await updateAdminDriverQuest(input.id, input.patch);
      break;
    case "coupon":
      await updateAdminPromoCode(input.id, input.patch);
      break;
  }
}

export async function updateVehicle(
  driverId: string,
  input: UpdateAdminVehicleInput
) {
  await updateAdminVehicle(driverId, input);
}

export async function refundTransaction(
  txId: string,
  reason: string,
  adminId: string
) {
  await coreRefundTransaction(txId, reason, adminId);
}

export async function requestChangesDriver(driverId: string, reason: string) {
  await requestChangesAdminDriver(driverId, reason);
}

export async function processPayout(transactionId: string, action: "approve" | "reject") {
  await processAdminPayout(transactionId, action);
}

export type { PromotionKind };
