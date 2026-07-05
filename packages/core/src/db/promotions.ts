import { getSupabaseClient } from "../supabase/client";

export interface UserPromotion {
  id: string;
  code: string;
  name: string;
  discount_pct: number | null;
  discount_kes: number | null;
  audience_type: "all" | "rider" | "driver";
  ends_at: string | null;
}

export async function listMyActivePromotions(
  userId: string,
  role: "rider" | "driver"
): Promise<UserPromotion[]> {
  const now = new Date().toISOString();

  const { data: globalRows, error: globalError } = await getSupabaseClient()
    .from("promo_codes")
    .select("id, code, name, discount_pct, discount_kes, audience_type, ends_at")
    .eq("is_active", true)
    .lte("starts_at", now)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .in("audience_type", ["all", role])
    .order("ends_at", { ascending: true, nullsFirst: false });
  if (globalError) throw globalError;

  const { data: assignmentRows, error: assignmentError } = await getSupabaseClient()
    .from("promo_assignments")
    .select("promo_id")
    .eq("user_id", userId)
    .eq("is_active", true);
  if (assignmentError) throw assignmentError;

  const assignedPromoIds = new Set((assignmentRows ?? []).map((r) => r.promo_id));

  return (globalRows ?? [])
    .filter((row) => {
      if (assignedPromoIds.size === 0) return true;
      return assignedPromoIds.has(row.id);
    })
    .map((row) => row as UserPromotion);
}
