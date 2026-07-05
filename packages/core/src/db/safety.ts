import { getSupabaseClient } from "../supabase/client";
import { MAX_TRUSTED_CONTACTS } from "../constants";
import type {
  Coordinates,
  Ride,
  SafetyIncidentType,
  SafetySosResponse,
  TrustedContact,
} from "../types";

export interface UpsertTrustedContactInput {
  id?: string;
  name: string;
  phone: string;
  relationship?: string | null;
  notify_on_sos?: boolean;
}

export async function getTrustedContacts(): Promise<TrustedContact[]> {
  const { data, error } = await getSupabaseClient()
    .from("trusted_contacts")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as TrustedContact[];
}

export async function upsertTrustedContact(
  input: UpsertTrustedContactInput
): Promise<TrustedContact> {
  const client = getSupabaseClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  if (!input.id) {
    const { count, error: countError } = await client
      .from("trusted_contacts")
      .select("id", { count: "exact", head: true });
    if (countError) throw countError;
    if ((count ?? 0) >= MAX_TRUSTED_CONTACTS) {
      throw new Error(`You can save up to ${MAX_TRUSTED_CONTACTS} trusted contacts`);
    }
  }

  const payload = {
    ...(input.id ? { id: input.id } : {}),
    user_id: user.id,
    name: input.name.trim(),
    phone: input.phone.trim(),
    relationship: input.relationship?.trim() || null,
    notify_on_sos: input.notify_on_sos ?? true,
  };

  const { data, error } = await client
    .from("trusted_contacts")
    .upsert(payload)
    .select()
    .single();

  if (error) throw error;
  return data as TrustedContact;
}

export async function deleteTrustedContact(contactId: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("trusted_contacts")
    .delete()
    .eq("id", contactId);

  if (error) throw error;
}

export function buildTripShareMessage(
  ride: Pick<
    Ride,
    | "status"
    | "pickup_address"
    | "dropoff_address"
    | "pickup_lat"
    | "pickup_lng"
    | "dropoff_lat"
    | "dropoff_lng"
  >,
  options?: {
    driverName?: string | null;
    pickupAddress?: string | null;
    dropoffAddress?: string | null;
    shareUrl?: string | null;
  }
): string {
  const pickup =
    options?.pickupAddress?.trim() ||
    ride.pickup_address?.trim() ||
    `${ride.pickup_lat}, ${ride.pickup_lng}`;
  const dropoff =
    options?.dropoffAddress?.trim() ||
    ride.dropoff_address?.trim() ||
    `${ride.dropoff_lat}, ${ride.dropoff_lng}`;
  const driverLine = options?.driverName ? `Driver: ${options.driverName}\n` : "";
  const shareLine = options?.shareUrl?.trim()
    ? `Track my trip: ${options.shareUrl.trim()}\n`
    : "";
  return (
    `I'm on an AZeal ride (${ride.status}).\n` +
    driverLine +
    `Pickup: ${pickup}\n` +
    `Drop-off: ${dropoff}\n` +
    shareLine
  );
}

export interface TripShareLinkResult {
  token: string;
  share_url: string | null;
  expires_at: string;
}

export async function createTripShareLink(
  rideId: string,
  shareBaseUrl?: string | null
): Promise<TripShareLinkResult> {
  const { data, error } = await getSupabaseClient().rpc("create_trip_share_token", {
    p_ride_id: rideId,
    p_share_base_url: shareBaseUrl ?? null,
  });

  if (error) throw error;
  if (!data || typeof data !== "object") {
    throw new Error("Could not create trip share link");
  }

  const payload = data as TripShareLinkResult;
  return payload;
}

export async function reportSafetyIncident(
  rideId: string,
  incidentType: SafetyIncidentType,
  coords?: Coordinates | null,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  const client = getSupabaseClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await client.from("safety_incidents").insert({
    ride_id: rideId,
    user_id: user.id,
    incident_type: incidentType,
    lat: coords?.lat ?? null,
    lng: coords?.lng ?? null,
    metadata,
  });

  if (error) throw error;
}

export async function callSafetySos(
  rideId: string,
  coords?: Coordinates | null
): Promise<SafetySosResponse | null> {
  const { data, error } = await getSupabaseClient().functions.invoke<SafetySosResponse>(
    "safety-sos",
    {
      body: {
        ride_id: rideId,
        lat: coords?.lat,
        lng: coords?.lng,
      },
    }
  );

  if (error || !data) return null;
  return data;
}
