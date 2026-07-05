import {
  createClient,
  type SupabaseClient,
  type SupportedStorage,
} from "@supabase/supabase-js";
import type { AuthSession } from "../types";

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  /** Required on React Native so sessions survive navigation and app restarts. */
  authStorage?: SupportedStorage;
}

let clientInstance: SupabaseClient | null = null;
let clientConfig: SupabaseConfig | null = null;

export function createSupabaseClient(config: SupabaseConfig): SupabaseClient {
  if (clientInstance) {
    return clientInstance;
  }

  clientConfig = config;
  clientInstance = createClient(config.url, config.anonKey, {
    auth: {
      ...(config.authStorage ? { storage: config.authStorage } : {}),
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });

  return clientInstance;
}

/** Poll until setSession / bridge completes (used after OAuth before routing). */
export async function waitForSupabaseSession(
  timeoutMs = 10_000
): Promise<boolean> {
  const client = getSupabaseClient();
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const { data } = await client.auth.getSession();
    if (data.session) return true;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  return false;
}

export async function setSupabaseSession(
  session: AuthSession
): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  if (error) throw error;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  return clientConfig;
}

export function getSupabaseClient(): SupabaseClient {
  if (!clientInstance) {
    throw new Error(
      "Supabase client not initialized. Call createSupabaseClient first."
    );
  }
  return clientInstance;
}

export function resetSupabaseClient(): void {
  clientInstance = null;
  clientConfig = null;
}
