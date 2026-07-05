import { getSupabaseClient } from "../supabase/client";
import type { KES, Transaction, Wallet } from "../types";

export async function getWallet(userId: string): Promise<Wallet | null> {
  const { data, error } = await getSupabaseClient()
    .from("wallets")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data as Wallet;
}

export async function getTransactions(userId: string): Promise<Transaction[]> {
  const { data, error } = await getSupabaseClient()
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Transaction[];
}

export async function getWalletBalance(userId: string): Promise<KES> {
  const wallet = await getWallet(userId);
  return (wallet?.balance_kes ?? 0) as KES;
}

export async function requestDriverPayout(
  userId: string,
  amountKes: number,
  mpesaPhone?: string
): Promise<string> {
  const { data, error } = await getSupabaseClient().rpc("request_driver_payout", {
    p_user_id: userId,
    p_amount_kes: amountKes,
    p_mpesa_phone: mpesaPhone ?? null,
  });

  if (error) throw error;
  return data as string;
}
