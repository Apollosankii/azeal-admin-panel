import {
  getCurrentAuthUser,
  getSupabaseClient,
  type User,
} from "@ride-hailing/core";

export class AdminAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminAuthError";
  }
}

async function syncAdminJwtMetadata(): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.functions.invoke("sync-admin-metadata");
  if (error) {
    console.warn("sync-admin-metadata failed:", error.message);
    return;
  }
  await client.auth.refreshSession();
}

export async function signInAdmin(
  email: string,
  password: string
): Promise<User> {
  const client = getSupabaseClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new AdminAuthError(error.message);

  const user = await getCurrentAuthUser();
  if (!user || user.role !== "admin") {
    await client.auth.signOut();
    throw new AdminAuthError("This account does not have admin access.");
  }

  await syncAdminJwtMetadata();

  return user;
}

/** Ensure JWT app_metadata.role matches users.role for RLS (private.is_admin). */
export async function ensureAdminJwtMetadata(): Promise<void> {
  const client = getSupabaseClient();
  const {
    data: { session },
  } = await client.auth.getSession();
  if (!session) return;

  const jwtRole = session.user.app_metadata?.role as string | undefined;
  if (jwtRole === "admin") return;

  const user = await getCurrentAuthUser();
  if (!user || user.role !== "admin") return;

  await syncAdminJwtMetadata();
}

export async function signOutAdmin(): Promise<void> {
  const { error } = await getSupabaseClient().auth.signOut();
  if (error) throw error;
}

export async function getAdminSessionUser(): Promise<User | null> {
  const {
    data: { session },
  } = await getSupabaseClient().auth.getSession();
  if (!session) return null;

  const user = await getCurrentAuthUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function checkApiConnection(): Promise<boolean> {
  try {
    const { error } = await getSupabaseClient().from("users").select("id").limit(1);
    return !error;
  } catch {
    return false;
  }
}
