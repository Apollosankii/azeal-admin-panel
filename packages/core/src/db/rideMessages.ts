import { getSupabaseClient } from "../supabase/client";
import type { RideMessage, SendMessageInput } from "../types";

export async function fetchRideMessages(
  rideId: string
): Promise<RideMessage[]> {
  const { data, error } = await getSupabaseClient()
    .from("ride_messages")
    .select("*")
    .eq("ride_id", rideId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as RideMessage[];
}

export async function sendRideMessage(
  input: SendMessageInput
): Promise<RideMessage> {
  const { data, error } = await getSupabaseClient()
    .from("ride_messages")
    .insert({
      ride_id: input.rideId,
      sender_id: input.senderId,
      sender_role: input.senderRole,
      body: input.body,
    })
    .select()
    .single();

  if (error) throw error;
  return data as RideMessage;
}
