import type { AuthSession } from "../types";

export interface AuthBridgeResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user_id: string;
  is_new_user: boolean;
}

export interface AuthBridgeConfig {
  supabaseUrl: string;
  role?: "rider" | "driver" | "admin";
}

/**
 * Exchange a Firebase ID token for a Supabase JWT via the auth-bridge Edge Function.
 */
export async function exchangeFirebaseToken(
  firebaseToken: string,
  config: AuthBridgeConfig
): Promise<AuthSession> {
  const response = await fetch(`${config.supabaseUrl}/functions/v1/auth-bridge`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${firebaseToken}`,
    },
    body: JSON.stringify({
      firebaseToken,
      ...(config.role ? { role: config.role } : {}),
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Auth bridge failed: ${error}`);
  }

  const data = (await response.json()) as AuthBridgeResponse;

  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + data.expires_in * 1000,
    user_id: data.user_id,
    is_new_user: data.is_new_user,
  };
}
