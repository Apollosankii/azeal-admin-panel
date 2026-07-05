import { getSupabaseClient, getSupabaseConfig } from "../supabase/client";
import { callRideStatus } from "../supabase/functions";
import {
  ACTIVE_DRIVER_RIDE_STATUSES,
  ACTIVE_RIDER_RIDE_STATUSES,
  LIVE_RIDER_RIDE_STATUSES,
} from "../constants";
import type { Coordinates, KES, Ride } from "../types";

/** Columns for ride history lists (smaller payload than select *) */
export const RIDE_LIST_SELECT =
  "id, rider_id, driver_id, status, pickup_lat, pickup_lng, dropoff_lat, dropoff_lng, pickup_address, dropoff_address, fare_kes, distance_m, created_at, accepted_at, completed_at, matched_at, service_tier, rider_rating, driver_rating";

/** Full ride detail without sensitive pickup_pin (driver clients use verify RPC). */
export const RIDE_DETAIL_SELECT =
  `${RIDE_LIST_SELECT}, base_fare_kes, platform_fee_kes, driver_share_kes, driver_share_pct, tip_kes, bonus_kes, surge_multiplier, surge_zone_id, offer_expires_at, idempotency_key`;

export interface BookRideInput {
  riderId: string;
  pickup: Coordinates;
  dropoff: Coordinates;
  /** Sent for stale-quote detection; server computes authoritative fare */
  fareKes?: KES;
  pickupAddress?: string;
  dropoffAddress?: string;
  distanceM?: number;
  serviceTier?: string;
  idempotencyKey?: string;
  /** Optional promo code to apply to this ride */
  promoCode?: string;
  /** Optional intermediate waypoints for multi-stop trips */
  waypoints?: Array<{ lat: number; lng: number; order?: number }>;
}

export async function getRideById(id: string): Promise<Ride | null> {
  const { data, error } = await getSupabaseClient()
    .from("rides")
    .select(RIDE_DETAIL_SELECT)
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data as Ride;
}

export async function getRidesByRider(riderId: string): Promise<Ride[]> {
  const { data, error } = await getSupabaseClient()
    .from("rides")
    .select(RIDE_LIST_SELECT)
    .eq("rider_id", riderId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Ride[];
}

export async function getRidesByDriver(driverId: string): Promise<Ride[]> {
  const { data, error } = await getSupabaseClient()
    .from("rides")
    .select(RIDE_LIST_SELECT)
    .eq("driver_id", driverId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Ride[];
}

export async function getActiveRideForRider(
  riderId: string
): Promise<Ride | null> {
  const { data, error } = await getSupabaseClient()
    .from("rides")
    .select("*")
    .eq("rider_id", riderId)
    .in("status", [...ACTIVE_RIDER_RIDE_STATUSES])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return (data as Ride | null) ?? null;
}

/** Live trip only (excludes no_driver_found) — use to block concurrent booking. */
export async function getLiveRideForRider(
  riderId: string
): Promise<Ride | null> {
  const { data, error } = await getSupabaseClient()
    .from("rides")
    .select("*")
    .eq("rider_id", riderId)
    .in("status", [...LIVE_RIDER_RIDE_STATUSES])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return (data as Ride | null) ?? null;
}

export async function getActiveRideForDriver(
  driverId: string
): Promise<Ride | null> {
  const { data, error } = await getSupabaseClient()
    .from("rides")
    .select("*")
    .eq("driver_id", driverId)
    .in("status", [...ACTIVE_DRIVER_RIDE_STATUSES])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return (data as Ride | null) ?? null;
}

export async function getMatchedRidesForDriver(
  driverId: string
): Promise<Ride[]> {
  const { data, error } = await getSupabaseClient()
    .from("rides")
    .select("*")
    .eq("driver_id", driverId)
    .eq("status", "matched")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Ride[];
}

export async function getActiveRides(): Promise<Ride[]> {
  const { data, error } = await getSupabaseClient()
    .from("rides")
    .select("*")
    .in("status", [
      "requested",
      "matched",
      "accepted",
      "arriving",
      "in_progress",
    ]);

  if (error) throw error;
  return (data ?? []) as Ride[];
}

export type RideStatusAction =
  | "accept"
  | "decline"
  | "arrive"
  | "start"
  | "complete"
  | "cancel";

/**
 * Update ride status via the ride-status Edge Function (server-authoritative).
 */
export async function updateRideStatus(
  rideId: string,
  action: RideStatusAction,
  options?: { driverId?: string; cancelReason?: string; pickupPin?: string }
): Promise<{ status: string }> {
  const result = await callRideStatus(rideId, action, options);
  if (!result) throw new Error("Ride status update failed");
  return result;
}

export async function getRidePickupPinForRider(
  rideId: string
): Promise<string | null> {
  const { data, error } = await getSupabaseClient().rpc(
    "get_ride_pickup_pin_for_rider",
    { p_ride_id: rideId }
  );
  if (error) throw error;
  return (data as string | null) ?? null;
}

/** Thrown when the rider already has a live trip; UI should resume `rideId`. */
export class ActiveRideExistsError extends Error {
  readonly rideId: string;
  readonly status: string | null;

  constructor(rideId: string, status?: string | null) {
    super("You already have an active ride");
    this.name = "ActiveRideExistsError";
    this.rideId = rideId;
    this.status = status ?? null;
  }
}

/**
 * Book a ride via the match-ride Edge Function (server-authoritative matching).
 */
export async function bookRide(
  input: BookRideInput,
  supabaseUrl: string,
  accessToken?: string
): Promise<{ rideId: string }> {
  const config = getSupabaseConfig();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (config?.anonKey) {
    headers.apikey = config.anonKey;
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  } else {
    const { data } = await getSupabaseClient().auth.getSession();
    if (data.session?.access_token) {
      headers.Authorization = `Bearer ${data.session.access_token}`;
    }
  }

  const response = await fetch(`${supabaseUrl}/functions/v1/match-ride`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      rider_id: input.riderId,
      pickup_lat: input.pickup.lat,
      pickup_lng: input.pickup.lng,
      dropoff_lat: input.dropoff.lat,
      dropoff_lng: input.dropoff.lng,
      fare_kes: input.fareKes,
      pickup_address: input.pickupAddress,
      dropoff_address: input.dropoffAddress,
      distance_m: input.distanceM,
      service_tier: input.serviceTier,
      idempotency_key: input.idempotencyKey,
      promo_code: input.promoCode,
      waypoints: input.waypoints,
    }),
  });

  if (!response.ok) {
    type BookRideErrorBody = {
      error?: string;
      ride_id?: string;
      status?: string;
      message?: string;
    };
    let body: BookRideErrorBody | null = null;
    try {
      body = (await response.json()) as BookRideErrorBody;
    } catch {
      // non-JSON error body
    }

    if (response.status === 409 && body?.ride_id) {
      throw new ActiveRideExistsError(body.ride_id, body.status);
    }
    if (response.status === 409) {
      throw new Error(
        body?.error ?? body?.message ?? "Fare quote expired — refresh and try again"
      );
    }
    throw new Error(
      `Book ride failed: ${body?.error ?? body?.message ?? response.statusText}`
    );
  }

  const data = (await response.json()) as { ride_id: string };
  return { rideId: data.ride_id };
}

export async function submitRideRating(
  rideId: string,
  rating: number
): Promise<Ride> {
  if (rating < 1 || rating > 5) {
    throw new Error("Rating must be between 1 and 5");
  }

  const { data: existing, error: fetchError } = await getSupabaseClient()
    .from("rides")
    .select("status, rider_rating")
    .eq("id", rideId)
    .single();

  if (fetchError) throw fetchError;
  if (existing.status !== "completed") {
    throw new Error("Only completed rides can be rated");
  }
  if (existing.rider_rating != null) {
    throw new Error("This ride has already been rated");
  }

  const { data, error } = await getSupabaseClient()
    .from("rides")
    .update({ rider_rating: rating })
    .eq("id", rideId)
    .select()
    .single();

  if (error) throw error;
  return data as Ride;
}

export async function submitDriverRating(
  rideId: string,
  rating: number
): Promise<Ride> {
  if (rating < 1 || rating > 5) {
    throw new Error("Rating must be between 1 and 5");
  }

  const { data, error } = await getSupabaseClient()
    .from("rides")
    .update({ driver_rating: rating })
    .eq("id", rideId)
    .select()
    .single();

  if (error) throw error;
  return data as Ride;
}

/** Publish rider GPS during an active trip (admin map / safety). */
export async function upsertRideLocation(
  rideId: string,
  riderId: string,
  location: Coordinates
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("ride_locations")
    .upsert(
      {
        ride_id: rideId,
        rider_id: riderId,
        lat: location.lat,
        lng: location.lng,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "ride_id" }
    );

  if (error) throw error;
}
