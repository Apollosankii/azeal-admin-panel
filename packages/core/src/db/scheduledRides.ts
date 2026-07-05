import { getSupabaseClient } from "../supabase/client";
import type { ScheduledRide } from "../types";

export async function getScheduledRidesForRider(
  riderId: string
): Promise<ScheduledRide[]> {
  const { data, error } = await getSupabaseClient()
    .from("scheduled_rides")
    .select("*")
    .eq("rider_id", riderId)
    .order("scheduled_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as ScheduledRide[];
}

export async function getPendingScheduledRides(): Promise<ScheduledRide[]> {
  const { data, error } = await getSupabaseClient()
    .from("scheduled_rides")
    .select("*")
    .eq("status", "pending")
    .order("scheduled_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as ScheduledRide[];
}

export async function cancelScheduledRide(
  rideId: string
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("scheduled_rides")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("id", rideId)
    .eq("status", "pending");

  if (error) throw error;
}
