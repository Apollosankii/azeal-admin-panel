import { getSupabaseClient } from "../supabase/client";
import {
  DRIVER_MATCH_RADIUS_METERS,
  MAP_DRIVER_MAX_AGE_SEC,
} from "../constants";
import { roundDriverCoord, stableDriverMarkerId } from "../utils/nearbyDrivers";
import type {
  Coordinates,
  DriverApprovalStatus,
  DriverLocation,
  DriverProfile,
  DriverAccount,
  User,
  VehicleType,
} from "../types";

export const DRIVER_DOCUMENTS_BUCKET = "driver-documents";

export type DriverDocumentKind =
  | "license"
  | "profile"
  | "national_id"
  | "insurance"
  | "vehicle_front"
  | "vehicle_back";

export interface UpdateDriverProfileInput {
  vehicle_reg?: string;
  vehicle_type?: VehicleType;
  vehicle_year?: number;
  vehicle_color?: string;
  license_url?: string;
  profile_photo_url?: string;
  national_id_url?: string;
  insurance_url?: string;
  vehicle_front_url?: string;
  vehicle_back_url?: string;
  payout_phone?: string;
  service_city?: string;
  onboarding_step?: number;
}

export interface DriverProfileRow extends DriverProfile {
  users: Pick<User, "id" | "name" | "email" | "phone" | "created_at">;
}

export function isDriverOnboardingComplete(profile: DriverProfile | null): boolean {
  if (!profile) return false;
  return Boolean(
    profile.vehicle_reg?.trim() &&
      profile.license_url?.trim() &&
      profile.profile_photo_url?.trim() &&
      profile.national_id_url?.trim() &&
      profile.insurance_url?.trim() &&
      profile.vehicle_front_url?.trim() &&
      profile.payout_phone?.trim() &&
      profile.service_city?.trim()
  );
}

export function isDriverReadyToGoOnline(profile: DriverProfile | null): boolean {
  if (!profile) return false;
  return (
    profile.status === "approved" &&
    isDriverOnboardingComplete(profile) &&
    !profile.rejection_reason
  );
}

export type OnlineGateStatus =
  | "needs_registration"
  | "pending_approval"
  | "rejected"
  | "ready";

export function getOnlineGateStatus(profile: DriverProfile | null): OnlineGateStatus {
  if (!profile || !isDriverOnboardingComplete(profile)) {
    return "needs_registration";
  }
  if (profile.status === "pending") {
    return "pending_approval";
  }
  if (profile.status === "needs_info" || profile.rejection_reason) {
    return "rejected";
  }
  return "ready";
}

export async function getDriverProfile(
  userId: string
): Promise<DriverProfile | null> {
  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data as DriverProfile;
}

export async function getDriverAccount(
  firebaseUid: string
): Promise<DriverAccount | null> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select("*, driver_profiles(*)")
    .eq("firebase_uid", firebaseUid)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  const row = data as {
    driver_profiles: DriverProfile | DriverProfile[];
  } & Omit<DriverAccount, "driver_profile">;

  const driverProfile = Array.isArray(row.driver_profiles)
    ? row.driver_profiles[0] ?? null
    : row.driver_profiles ?? null;

  const { driver_profiles: _, ...user } = row;

  return {
    ...user,
    driver_profile: driverProfile,
  };
}

async function requireAuthUserId(expectedUserId?: string): Promise<string> {
  const {
    data: { user },
    error,
  } = await getSupabaseClient().auth.getUser();

  if (error || !user) {
    throw new Error("Not signed in. Sign out and sign in again.");
  }

  if (expectedUserId && user.id !== expectedUserId) {
    throw new Error("Session mismatch. Sign out and sign in again.");
  }

  return user.id;
}

export async function ensureDriverProfile(): Promise<void> {
  const { error } = await getSupabaseClient().rpc("ensure_driver_profile");
  if (error) throw error;
}

export async function updateDriverProfile(
  userId: string,
  input: UpdateDriverProfileInput
): Promise<DriverProfile> {
  const authUserId = await requireAuthUserId(userId);
  await ensureDriverProfile();

  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .upsert({ user_id: authUserId, ...input }, { onConflict: "user_id" })
    .select()
    .single();

  if (error) throw error;
  return data as DriverProfile;
}

export async function uploadDriverDocument(
  userId: string,
  localUri: string,
  kind: DriverDocumentKind
): Promise<string> {
  const authUserId = await requireAuthUserId(userId);
  const ext = localUri.split(".").pop()?.split("?")[0]?.toLowerCase() ?? "jpg";
  const storagePath = `${authUserId}/${kind}.${ext}`;
  const contentType =
    ext === "png"
      ? "image/png"
      : ext === "webp"
        ? "image/webp"
        : "image/jpeg";

  const response = await fetch(localUri);
  if (!response.ok) {
    throw new Error("Could not read the selected image.");
  }

  const arrayBuffer = await response.arrayBuffer();

  const { error } = await getSupabaseClient()
    .storage.from(DRIVER_DOCUMENTS_BUCKET)
    .upload(storagePath, arrayBuffer, { upsert: true, contentType });

  if (error) throw error;
  return storagePath;
}

export type DriverDocumentMediaKind = "image" | "pdf" | "unknown";

/** Strip query/hash and optional bucket prefix so extension checks work on storage paths and signed URLs. */
export function normalizeDriverDocumentPath(storagePath: string): string {
  const trimmed = storagePath.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.split("?")[0]?.split("#")[0] ?? trimmed;
  }
  return trimmed
    .replace(/^driver-documents\//, "")
    .replace(/^\//, "")
    .split("?")[0]
    ?.split("#")[0] ?? trimmed;
}

export function getDriverDocumentMediaKind(pathOrUrl: string): DriverDocumentMediaKind {
  const path = normalizeDriverDocumentPath(pathOrUrl);
  if (/\.(jpg|jpeg|png|gif|webp|bmp|heic|heif)$/i.test(path)) return "image";
  if (/\.pdf$/i.test(path)) return "pdf";
  return "unknown";
}

export async function getDriverDocumentSignedUrl(
  storagePath: string,
  expiresInSeconds = 3600
): Promise<string> {
  const trimmedPath = storagePath.trim();
  if (/^https?:\/\//i.test(trimmedPath)) {
    return trimmedPath;
  }

  const objectPath = normalizeDriverDocumentPath(trimmedPath);
  const { data, error } = await getSupabaseClient()
    .storage.from(DRIVER_DOCUMENTS_BUCKET)
    .createSignedUrl(objectPath, expiresInSeconds);

  if (error) throw error;
  return data.signedUrl;
}

export interface RideDriverPublic {
  driver_id: string;
  name: string | null;
  phone: string | null;
  vehicle_reg: string | null;
  vehicle_type: string | null;
  rating: number | null;
  profile_photo_path: string | null;
}

export interface RideDriverPreview {
  vehicle_reg: string | null;
  vehicle_type: string | null;
  rating: number | null;
}

export async function getRideDriverPreview(
  rideId: string
): Promise<RideDriverPreview | null> {
  const { data, error } = await getSupabaseClient().rpc("get_ride_driver_preview", {
    p_ride_id: rideId,
  });

  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return row as RideDriverPreview;
}

export async function getRideDriverPublic(
  rideId: string
): Promise<RideDriverPublic | null> {
  const { data, error } = await getSupabaseClient().rpc("get_ride_driver_public", {
    p_ride_id: rideId,
  });

  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return row as RideDriverPublic;
}

export async function listDriverProfiles(
  status?: DriverApprovalStatus
): Promise<DriverProfileRow[]> {
  let query = getSupabaseClient()
    .from("driver_profiles")
    .select("*, users!inner(id, name, email, phone, created_at)");

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as DriverProfileRow[];
}

export async function updateDriverApprovalStatus(
  userId: string,
  status: DriverApprovalStatus
): Promise<DriverProfile> {
  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .update({ status })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  return data as DriverProfile;
}

export async function updateDriverOnlineStatus(
  userId: string,
  isOnline: boolean
): Promise<DriverProfile> {
  if (isOnline) {
    const { data: profile, error: fetchError } = await getSupabaseClient()
      .from("driver_profiles")
      .select("vehicle_type, status")
      .eq("user_id", userId)
      .single();

    if (fetchError) throw fetchError;
    if (profile?.status !== "approved") {
      throw new Error("Driver account must be approved before going online.");
    }
    if (!profile?.vehicle_type) {
      throw new Error(
        "Set your vehicle type in Account before going online."
      );
    }
  }

  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .update({ is_online: isOnline })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;
  return data as DriverProfile;
}

export async function updateDriverLocation(
  driverId: string,
  location: Coordinates & { heading?: number | null }
): Promise<DriverLocation> {
  const heading =
    location.heading != null && Number.isFinite(location.heading) && location.heading >= 0
      ? location.heading
      : null;

  const { data, error } = await getSupabaseClient()
    .from("driver_locations")
    .upsert({
      driver_id: driverId,
      lat: location.lat,
      lng: location.lng,
      heading,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return data as DriverLocation;
}

export async function getDriverLocation(
  driverId: string
): Promise<DriverLocation | null> {
  const { data, error } = await getSupabaseClient()
    .from("driver_locations")
    .select("*")
    .eq("driver_id", driverId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data as DriverLocation;
}

export async function listAvailableDrivers(): Promise<DriverProfile[]> {
  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .select("*")
    .eq("status", "approved")
    .eq("is_online", true);

  if (error) throw error;
  return (data ?? []) as DriverProfile[];
}

export interface MapDriverMarker {
  id: string;
  driver_id: string;
  lat: number;
  lng: number;
  heading: number | null;
}

/** Nearby online drivers for map display (not dispatch filtering). */
export async function listNearbyMapDrivers(
  pickup: Coordinates,
  options?: { radiusM?: number; maxAgeSec?: number; serviceTier?: string | null }
): Promise<MapDriverMarker[]> {
  const baseArgs = {
    pickup_lat: pickup.lat,
    pickup_lng: pickup.lng,
    radius_m: options?.radiusM ?? DRIVER_MATCH_RADIUS_METERS,
    max_age_sec: options?.maxAgeSec ?? MAP_DRIVER_MAX_AGE_SEC,
  };

  const { data, error } = await getSupabaseClient().rpc("list_nearby_map_drivers", baseArgs);

  if (error) throw error;

  return (data ?? []).map((row: {
    driver_id: string;
    lat: number;
    lng: number;
    heading: number | null;
  }) => ({
    id: stableDriverMarkerId(String(row.driver_id)),
    driver_id: String(row.driver_id),
    lat: roundDriverCoord(Number(row.lat)),
    lng: roundDriverCoord(Number(row.lng)),
    heading:
      row.heading != null && Number.isFinite(Number(row.heading))
        ? Number(row.heading)
        : null,
  }));
}
