import { getSupabaseClient } from "../supabase/client";
import type { SavedPlace, SavedPlaceType } from "../types";

export interface SavedPlaceInput {
  label: string;
  address: string;
  lat: number;
  lng: number;
}

export async function listSavedPlaces(userId: string): Promise<SavedPlace[]> {
  const { data, error } = await getSupabaseClient()
    .from("saved_places")
    .select("*")
    .eq("user_id", userId)
    .order("place_type");

  if (error) throw error;

  return (data ?? []).map((row) => ({
    ...(row as SavedPlace),
    lat: Number(row.lat),
    lng: Number(row.lng),
  }));
}

export async function upsertSavedPlace(
  userId: string,
  placeType: SavedPlaceType,
  input: SavedPlaceInput
): Promise<SavedPlace> {
  const { data, error } = await getSupabaseClient()
    .from("saved_places")
    .upsert(
      {
        user_id: userId,
        place_type: placeType,
        label: input.label,
        address: input.address,
        lat: input.lat,
        lng: input.lng,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,place_type" }
    )
    .select()
    .single();

  if (error) throw error;

  return {
    ...(data as SavedPlace),
    lat: Number(data.lat),
    lng: Number(data.lng),
  };
}

export async function deleteSavedPlace(
  userId: string,
  placeType: SavedPlaceType
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("saved_places")
    .delete()
    .eq("user_id", userId)
    .eq("place_type", placeType);

  if (error) throw error;
}
