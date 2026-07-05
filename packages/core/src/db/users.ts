import { getSupabaseClient } from "../supabase/client";
import type { User, UserRole } from "../types";

export async function getUserById(id: string): Promise<User | null> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data as User;
}

/** Load the signed-in user row via auth.uid() (works with RLS). */
export async function getCurrentAuthUser(): Promise<User | null> {
  const {
    data: { user: authUser },
    error: authError,
  } = await getSupabaseClient().auth.getUser();

  if (authError || !authUser) return null;
  return getUserById(authUser.id);
}

/** Ensures the Supabase session matches the expected app user id (storage RLS). */
export async function requireAuthenticatedUserId(
  expectedUserId?: string
): Promise<string> {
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

export async function getUserByFirebaseUid(
  firebaseUid: string
): Promise<User | null> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select("*")
    .eq("firebase_uid", firebaseUid)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data as User;
}

export async function updateUserProfile(
  id: string,
  updates: Partial<Pick<User, "name" | "phone" | "role" | "email" | "avatar_url">>
): Promise<User> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data as User;
}

export async function updateNotificationPrefs(
  id: string,
  prefs: { push_enabled: boolean; sms_enabled: boolean; promo_enabled: boolean }
): Promise<User> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .update(prefs)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data as User;
}

export async function listUsersByRole(role: UserRole): Promise<User[]> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select("*")
    .eq("role", role);

  if (error) throw error;
  return (data ?? []) as User[];
}
