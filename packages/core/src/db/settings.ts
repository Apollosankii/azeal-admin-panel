import { getSupabaseClient } from "../supabase/client";
import type { FareConfig, KES } from "../types";

export interface UpdateFareConfigInput {
  base_fare_kes: KES;
  per_km_kes: KES;
  min_fare_kes: KES;
  driver_share_pct: number;
}

export async function getFareConfig(): Promise<FareConfig> {
  const { data, error } = await getSupabaseClient()
    .from("fare_config")
    .select("*")
    .eq("id", 1)
    .single();

  if (error) throw error;
  return data as FareConfig;
}

export async function updateFareConfig(
  input: UpdateFareConfigInput
): Promise<FareConfig> {
  const { data, error } = await getSupabaseClient()
    .from("fare_config")
    .update({
      ...input,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1)
    .select()
    .single();

  if (error) throw error;
  return data as FareConfig;
}
