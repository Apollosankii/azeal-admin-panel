import { getSupabaseClient } from "../supabase/client";

export type DevicePlatform = "ios" | "android" | "web";

export async function upsertDeviceToken(
  userId: string,
  token: string,
  platform: DevicePlatform
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("device_tokens")
    .upsert(
      {
        user_id: userId,
        token,
        platform,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,platform" }
    );

  if (error) throw error;
}
