import { getSupabaseClient } from "../supabase/client";
import type { RiderAccount, RideRiderPublic, User } from "../types";
import { requireAuthenticatedUserId, updateUserProfile } from "./users";
export async function getRiderAccount(
  firebaseUid: string
): Promise<RiderAccount | null> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select("*, rider_profiles(*)")
    .eq("firebase_uid", firebaseUid)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  const row = data as {
    rider_profiles: RiderAccount["rider_profile"] | RiderAccount["rider_profile"][];
  } & Omit<RiderAccount, "rider_profile">;

  const riderProfile = Array.isArray(row.rider_profiles)
    ? row.rider_profiles[0] ?? null
    : row.rider_profiles ?? null;

  const { rider_profiles: _, ...user } = row;

  return {
    ...user,
    rider_profile: riderProfile,
  };
}

export async function getRideRiderPublic(
  rideId: string
): Promise<RideRiderPublic | null> {
  const { data, error } = await getSupabaseClient().rpc("get_ride_rider_public", {
    p_ride_id: rideId,
  });

  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return row as RideRiderPublic;
}

const AVATARS_BUCKET = "avatars";

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function mimeTypeToExt(mimeType: string | null | undefined): string {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  return "jpg";
}

export interface UploadRiderAvatarOptions {
  base64?: string | null;
  mimeType?: string | null;
}

export async function uploadRiderAvatar(
  userId: string,
  localUri: string,
  options?: UploadRiderAvatarOptions
): Promise<string> {
  const authUserId = await requireAuthenticatedUserId(userId);

  let arrayBuffer: ArrayBuffer;
  let contentType: string;

  if (options?.base64) {
    arrayBuffer = base64ToArrayBuffer(options.base64);
    contentType = options.mimeType ?? "image/jpeg";
  } else {
    if (localUri.startsWith("content://")) {
      throw new Error(
        "Could not read the selected image. Try choosing a different photo."
      );
    }

    const response = await fetch(localUri);
    if (!response.ok) {
      throw new Error("Could not read the selected image.");
    }
    arrayBuffer = await response.arrayBuffer();
    contentType = response.headers.get("content-type") ?? options?.mimeType ?? "image/jpeg";
  }

  const ext =
    mimeTypeToExt(contentType) ||
    localUri.split(".").pop()?.split("?")[0]?.toLowerCase() ||
    "jpg";
  const storagePath = `${authUserId}/avatar.${ext}`;
  const normalizedContentType =
    ext === "png"
      ? "image/png"
      : ext === "webp"
        ? "image/webp"
        : "image/jpeg";

  const { error } = await getSupabaseClient()
    .storage.from(AVATARS_BUCKET)
    .upload(storagePath, arrayBuffer, { upsert: true, contentType: normalizedContentType });

  if (error) throw error;

  const { data } = getSupabaseClient().storage.from(AVATARS_BUCKET).getPublicUrl(storagePath);
  return `${data.publicUrl}?t=${Date.now()}`;
}

export function isRiderProfileComplete(account: RiderAccount | null | undefined): boolean {
  return !!account?.rider_profile?.profile_completed_at;
}

export interface CompleteRiderProfileInput {
  userId: string;
  name: string;
  email?: string | null;
  avatarUrl?: string | null;
}

export async function completeRiderProfile(
  input: CompleteRiderProfileInput
): Promise<RiderAccount> {
  const { userId, name, email, avatarUrl } = input;

  const userUpdates: Partial<Pick<User, "name" | "email" | "avatar_url">> = { name };
  if (email !== undefined) userUpdates.email = email;
  if (avatarUrl !== undefined) userUpdates.avatar_url = avatarUrl;

  await updateUserProfile(userId, userUpdates);

  const { error: profileError } = await getSupabaseClient()
    .from("rider_profiles")
    .update({ profile_completed_at: new Date().toISOString() })
    .eq("user_id", userId);

  if (profileError) throw profileError;

  const { data: userRow, error: userError } = await getSupabaseClient()
    .from("users")
    .select("firebase_uid")
    .eq("id", userId)
    .single();

  if (userError || !userRow?.firebase_uid) {
    throw new Error("Profile was saved but user could not be reloaded.");
  }

  const account = await getRiderAccount(userRow.firebase_uid);
  if (!account) {
    throw new Error("Profile was saved but could not be reloaded.");
  }

  return account;
}
