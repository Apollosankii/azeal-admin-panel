import type { AuthBridgeResponse } from "../auth";
import type { Coordinates, PromoDiscount } from "../types";
import { getSupabaseClient } from "./client";

export interface CalculateFareResponse {
  fare_kes: number;
  distance_m: number;
  base_fare_kes?: number;
  tier_multiplier?: number;
  surge_multiplier?: number;
  surge_zone_id?: string | null;
  service_tier?: string;
}

export interface MatchDriverResponse {
  ride_id: string;
  driver_id: string | null;
  status: string;
}

export interface NearbyDriverMarker {
  id: string;
  driver_id: string;
  lat: number;
  lng: number;
  heading: number | null;
}

export interface NearbyDriversResponse {
  drivers: NearbyDriverMarker[];
  count: number;
}

export interface TierPickupEta {
  eta_min: number;
  distance_m: number;
}

export type TierPickupEtasResponse = {
  etas: Partial<Record<string, TierPickupEta>>;
};

export async function callAuthBridge(
  firebaseToken: string,
  role?: string
): Promise<AuthBridgeResponse | null> {
  const { data, error } = await getSupabaseClient().functions.invoke<AuthBridgeResponse>(
    "auth-bridge",
    {
      body: { firebaseToken, role },
    }
  );

  if (error || !data) return null;
  return data;
}

export async function callCalculateFare(
  pickup: Coordinates,
  dropoff: Coordinates,
  serviceTier?: string
): Promise<CalculateFareResponse | null> {
  const { data, error } =
    await getSupabaseClient().functions.invoke<CalculateFareResponse>(
      "calculate-fare",
      { body: { pickup, dropoff, service_tier: serviceTier } }
    );

  if (error || !data) return null;
  return data;
}

export async function callMatchDriver(
  rideId: string
): Promise<MatchDriverResponse> {
  const { data, error } =
    await getSupabaseClient().functions.invoke<MatchDriverResponse>(
      "match-driver",
      {
        body: { ride_id: rideId },
      }
    );

  if (error) {
    const ctx = (error as { context?: Response }).context;
    if (ctx) {
      try {
        const body = (await ctx.json()) as { error?: string; message?: string };
        const detail = body.error ?? body.message;
        if (detail) throw new Error(detail);
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message !== error.message) {
          throw parseErr;
        }
      }
    }
    throw new Error(error.message || "Match driver failed");
  }
  if (!data) throw new Error("Match driver failed");
  return data;
}

export async function callNearbyDrivers(
  pickup: Coordinates,
  options?: { serviceTier?: string | null; radiusM?: number; maxAgeSec?: number }
): Promise<NearbyDriversResponse | null> {
  const { data, error } =
    await getSupabaseClient().functions.invoke<NearbyDriversResponse>(
      "nearby-drivers",
      {
        body: {
          pickup,
          radius_m: options?.radiusM,
          max_age_sec: options?.maxAgeSec,
          service_tier: options?.serviceTier ?? null,
        },
      }
    );

  if (error) {
    const ctx = (error as { context?: Response }).context;
    if (ctx) {
      try {
        const body = (await ctx.json()) as { error?: string; message?: string };
        const detail = body.error ?? body.message;
        if (detail) throw new Error(detail);
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message !== error.message) {
          throw parseErr;
        }
      }
    }
    throw new Error(error.message || "Nearby drivers lookup failed");
  }
  if (!data) return null;
  return data;
}

export async function callTierPickupEtas(
  pickup: Coordinates,
  options?: { radiusM?: number }
): Promise<TierPickupEtasResponse | null> {
  const { data, error } =
    await getSupabaseClient().functions.invoke<TierPickupEtasResponse>(
      "tier-pickup-etas",
      {
        body: {
          pickup,
          radius_m: options?.radiusM,
        },
      }
    );

  if (error || !data) return null;
  return data;
}

export async function callRideStatus(
  rideId: string,
  action: "accept" | "decline" | "arrive" | "start" | "complete" | "cancel",
  options?: { driverId?: string; cancelReason?: string; pickupPin?: string }
): Promise<{ status: string }> {
  const { data, error } = await getSupabaseClient().functions.invoke<{
    status: string;
    error?: string;
    message?: string;
  }>("ride-status", {
    body: {
      ride_id: rideId,
      action,
      driver_id: options?.driverId,
      cancel_reason: options?.cancelReason,
      pickup_pin: options?.pickupPin,
    },
  });

  if (error) {
    const ctx = (error as { context?: Response }).context;
    if (ctx) {
      try {
        const body = (await ctx.json()) as { error?: string; message?: string };
        const detail = body.error ?? body.message;
        if (detail) throw new Error(detail);
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message !== error.message) {
          throw parseErr;
        }
      }
    }
    throw new Error(error.message || "Ride status update failed");
  }
  if (!data) throw new Error("Ride status update failed");
  if ("error" in data && data.error) {
    throw new Error(data.error);
  }
  return data;
}

export async function callDeleteUserAccount(
  firebaseToken?: string,
  targetUserId?: string
): Promise<{ success: boolean; message: string; firebase_deleted: boolean }> {
  const { data, error } = await getSupabaseClient().functions.invoke<{
    success: boolean;
    message: string;
    firebase_deleted: boolean;
  }>("delete-user-account", {
    body: {
      firebase_token: firebaseToken,
      target_user_id: targetUserId,
    },
  });

  if (error) {
    const ctx = (error as { context?: Response }).context;
    if (ctx) {
      try {
        const body = (await ctx.json()) as { error?: string; message?: string };
        const detail = body.error ?? body.message;
        if (detail) throw new Error(detail);
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message !== error.message) {
          throw parseErr;
        }
      }
    }
    throw new Error(error.message || "Delete account failed");
  }
  if (!data || !data.success) {
    throw new Error(data?.message || "Delete account failed");
  }
  return data;
}

export async function callMpesaStkPush(
  amountKes: number,
  phone: string
): Promise<{ transaction_id: string; checkout_request_id: string } | null> {
  const { data, error } = await getSupabaseClient().functions.invoke<{
    transaction_id: string;
    checkout_request_id: string;
  }>("mpesa-stk-push", {
    body: { amount_kes: amountKes, phone },
  });

  if (error || !data) return null;
  return data;
}

export interface ValidatePromoResponse {
  valid: boolean;
  discount_kes?: number;
  promo_id?: string;
  error?: string;
}

export async function callValidatePromo(
  code: string,
  fareKes: number
): Promise<PromoDiscount | null> {
  const { data, error } =
    await getSupabaseClient().functions.invoke<ValidatePromoResponse>(
      "validate-promo",
      { body: { code, fare_kes: fareKes } }
    );

  if (error || !data || !data.valid) return null;
  return {
    code,
    discountKes: data.discount_kes ?? 0,
    promoId: data.promo_id ?? "",
  };
}

export interface CreateScheduledRideResponse {
  id: string;
  scheduled_at: string;
  fare_kes: number | null;
  distance_m: number | null;
}

export interface DirectionsStepResponse {
  instruction: string;
  distance_m: number;
  maneuver: string | null;
  end: Coordinates;
}

export interface DirectionsResponse {
  polyline: Coordinates[];
  distance_m: number;
  duration_min: number;
  steps: DirectionsStepResponse[];
}

/** Road route via server Directions API (avoids Android-restricted Maps SDK keys). */
export async function callDirections(
  origin: Coordinates,
  destination: Coordinates
): Promise<DirectionsResponse | null> {
  const { data, error } =
    await getSupabaseClient().functions.invoke<DirectionsResponse>(
      "directions",
      { body: { origin, destination } }
    );

  if (error || !data?.polyline || data.polyline.length < 2) return null;
  return data;
}

export async function callCreateScheduledRide(
  riderId: string,
  pickup: Coordinates,
  dropoff: Coordinates,
  scheduledAt: string,
  options?: {
    pickupAddress?: string;
    dropoffAddress?: string;
    serviceTier?: string;
    promoCode?: string;
    promoDiscountKes?: number;
  }
): Promise<CreateScheduledRideResponse | null> {
  const { data, error } =
    await getSupabaseClient().functions.invoke<CreateScheduledRideResponse>(
      "create-scheduled-ride",
      {
        body: {
          rider_id: riderId,
          pickup_lat: pickup.lat,
          pickup_lng: pickup.lng,
          dropoff_lat: dropoff.lat,
          dropoff_lng: dropoff.lng,
          pickup_address: options?.pickupAddress,
          dropoff_address: options?.dropoffAddress,
          service_tier: options?.serviceTier ?? "economy",
          scheduled_at: scheduledAt,
          promo_code: options?.promoCode ?? null,
          promo_discount_kes: options?.promoDiscountKes ?? null,
        },
      }
    );

  if (error || !data) return null;
  return data;
}
