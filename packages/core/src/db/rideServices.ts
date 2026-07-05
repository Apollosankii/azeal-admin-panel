import { getSupabaseClient } from "../supabase/client";

export interface RideServiceRow {
  id: string;
  slug: string;
  display_name: string;
  description: string;
  icon_key: string;
  sort_order: number;
  is_active: boolean;
  price_multiplier: number;
  vehicle_types: string[];
  min_seats: number | null;
  max_seats: number | null;
  market: string | null;
  created_at: string;
  updated_at: string;
}

export type RideServiceInput = {
  slug: string;
  display_name: string;
  description?: string;
  icon_key?: string;
  sort_order?: number;
  is_active?: boolean;
  price_multiplier: number;
  vehicle_types: string[];
  min_seats?: number | null;
  max_seats?: number | null;
  market?: string | null;
};

export type RideServiceUpdateInput = Partial<
  Omit<RideServiceInput, "slug">
>;

export async function listRideServices(options?: {
  activeOnly?: boolean;
}): Promise<RideServiceRow[]> {
  const activeOnly = options?.activeOnly ?? true;

  if (activeOnly) {
    const { data: rpcData, error: rpcError } = await getSupabaseClient().rpc(
      "list_active_ride_services"
    );
    if (!rpcError && rpcData?.length) {
      return rpcData as RideServiceRow[];
    }
  }

  let query = getSupabaseClient()
    .from("ride_services")
    .select("*")
    .order("sort_order", { ascending: true });

  if (activeOnly) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as RideServiceRow[];
}

export async function getRideService(slug: string): Promise<RideServiceRow | null> {
  const { data, error } = await getSupabaseClient()
    .from("ride_services")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  return (data as RideServiceRow | null) ?? null;
}

export async function createRideService(input: RideServiceInput): Promise<RideServiceRow> {
  const { data, error } = await getSupabaseClient()
    .from("ride_services")
    .insert({
      slug: input.slug,
      display_name: input.display_name,
      description: input.description ?? "",
      icon_key: input.icon_key ?? "car",
      sort_order: input.sort_order ?? 0,
      is_active: input.is_active ?? true,
      price_multiplier: input.price_multiplier,
      vehicle_types: input.vehicle_types,
      min_seats: input.min_seats ?? null,
      max_seats: input.max_seats ?? null,
      market: input.market ?? null,
    })
    .select()
    .single();

  if (error) throw error;
  return data as RideServiceRow;
}

export async function updateRideService(
  id: string,
  input: RideServiceUpdateInput
): Promise<RideServiceRow> {
  const { data, error } = await getSupabaseClient()
    .from("ride_services")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data as RideServiceRow;
}

export async function deleteRideService(id: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("ride_services")
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw error;
}

export async function searchAdminStaff(query: string): Promise<
  Array<{ id: string; name: string | null; email: string | null; role: string }>
> {
  const term = query.trim();
  if (!term) return [];

  const client = getSupabaseClient();
  const { data: users, error } = await client
    .from("users")
    .select("id, name, email, role")
    .eq("role", "admin")
    .or(`email.ilike.%${term}%,name.ilike.%${term}%`)
    .limit(20);

  if (error) throw error;
  if (!users?.length) return [];

  const ids = users.map((u) => u.id);
  const { data: perms } = await client
    .from("admin_permissions")
    .select("user_id, role")
    .in("user_id", ids);

  const roleByUser = new Map(
    (perms ?? []).map((p) => [p.user_id as string, p.role as string])
  );

  return users.map((u) => ({
    id: u.id as string,
    name: u.name as string | null,
    email: u.email as string | null,
    role: roleByUser.get(u.id as string) ?? "pending",
  }));
}

export async function inviteAdminStaff(input: {
  email: string;
  name: string;
  role: "super_admin" | "admin" | "support" | "analyst";
}): Promise<{ user_id: string; email: string }> {
  const { data, error } = await getSupabaseClient().functions.invoke<{
    user_id: string;
    email: string;
  }>("invite-admin-staff", { body: input });

  if (error) throw error;
  if (!data?.user_id) throw new Error("Invite failed");
  return data;
}
