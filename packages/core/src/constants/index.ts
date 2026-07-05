import type { DriverApprovalStatus, RideStatus, TransactionType } from "../types";

export const RIDE_STATUSES: readonly RideStatus[] = [
  "requested",
  "matched",
  "accepted",
  "arriving",
  "in_progress",
  "completed",
  "cancelled",
  "no_driver_found",
] as const;

/** Live trip only — blocks concurrent booking (excludes no_driver_found). */
export const LIVE_RIDER_RIDE_STATUSES: readonly RideStatus[] = [
  "requested",
  "matched",
  "accepted",
  "arriving",
  "in_progress",
] as const;

/** Rider may resume an in-flight booking in these states */
export const ACTIVE_RIDER_RIDE_STATUSES: readonly RideStatus[] = [
  ...LIVE_RIDER_RIDE_STATUSES,
  "no_driver_found",
] as const;

/** Driver active trip states (excludes rider-only `requested`) */
export const ACTIVE_DRIVER_RIDE_STATUSES: readonly RideStatus[] = [
  "matched",
  "accepted",
  "arriving",
  "in_progress",
] as const;

export const DRIVER_APPROVAL_STATUSES: readonly DriverApprovalStatus[] = [
  "pending",
  "approved",
  "suspended",
] as const;

export const TRANSACTION_TYPES: readonly TransactionType[] = [
  "topup",
  "ride_payment",
  "payout",
  "driver_earning",
] as const;

/** Poll interval for nearby driver map markers (rider home / finding). */
export const NEARBY_DRIVERS_POLL_MS = 12_000;

/** Local emergency services number (Kenya). */
export const EMERGENCY_PHONE = "999";

/** Platform support hotline for in-trip safety issues. */
export const SUPPORT_PHONE = "+254700000000";

/** Max trusted contacts per user. */
export const MAX_TRUSTED_CONTACTS = 5;

/** Driver location update throttle during active ride (milliseconds) */
export const LOCATION_UPDATE_INTERVAL_MS = 4000;

/** Driver location heartbeat when online but idle (milliseconds) */
export const LOCATION_IDLE_INTERVAL_MS = 18_000;

/** Rider map shows reconnecting when driver location is older than this */
export const STALE_DRIVER_LOCATION_MS = 30_000;

export const DRIVER_MATCH_RADIUS_METERS = 5000;

/** Map dots may show slightly older GPS than dispatch matching. */
export const MAP_DRIVER_MAX_AGE_SEC = 300;

/**
 * Server-side offer TTL (seconds) — mirrored in dispatch RPCs.
 * Trial 30s only after driver offer UI gate + ride_events review (set DISPATCH_OFFER_TTL_SECONDS).
 */
export const OFFER_TTL_SECONDS = 60;

/** Rider sees pickup PIN only in these statuses (server-gated via RPC). */
export const RIDER_PIN_VISIBLE_STATUSES = ["arriving"] as const;

/** Ignore driver locations older than this when matching (aligned with server dispatch). */
export const DISPATCH_MATCH_LOCATION_AGE_SEC = MAP_DRIVER_MAX_AGE_SEC;

/** @deprecated Use DISPATCH_MATCH_LOCATION_AGE_SEC */
export const MAX_DRIVER_LOCATION_AGE_SEC = DISPATCH_MATCH_LOCATION_AGE_SEC;

/** Rider service tier → eligible driver vehicle types */
export const SERVICE_TIER_VEHICLE_TYPES = {
  economy: ["sedan", "suv"],
  premium: ["sedan", "suv"],
  xl: ["van", "suv"],
} as const;

export type ServiceTierId = keyof typeof SERVICE_TIER_VEHICLE_TYPES;

/** UI labels for rider tier selection (pricing comes from server quotes) */
export const SERVICE_TIERS = {
  economy: {
    label: "Economy",
    waitLabel: "Typical wait",
    defaultMultiplier: 1,
  },
  premium: {
    label: "Premium",
    waitLabel: "Priority match",
    defaultMultiplier: 1.4,
  },
  xl: {
    label: "AZeal XL",
    waitLabel: "Larger vehicle",
    defaultMultiplier: 1.75,
  },
} as const satisfies Record<
  ServiceTierId,
  { label: string; waitLabel: string; defaultMultiplier: number }
>;

export const SERVICE_TIER_IDS = Object.keys(SERVICE_TIERS) as ServiceTierId[];

export const DEFAULT_TIER_MULTIPLIERS: Record<ServiceTierId, number> = {
  economy: 1,
  premium: 1.4,
  xl: 1.75,
};

/** Tiers enabled in fare_config (positive multiplier in DB). */
export function getEnabledServiceTierIds(
  tierMultipliers?: Record<string, number> | null
): ServiceTierId[] {
  const multipliers = {
    ...DEFAULT_TIER_MULTIPLIERS,
    ...(tierMultipliers ?? {}),
  };
  return SERVICE_TIER_IDS.filter((id) => {
    const value = Number(multipliers[id]);
    return Number.isFinite(value) && value > 0;
  });
}

/** KES conversion: 100 units = 1 KES */
export const KES_UNIT = 100;

/** Alias used by KES utility helpers */
export const KES_MULTIPLIER = KES_UNIT;
