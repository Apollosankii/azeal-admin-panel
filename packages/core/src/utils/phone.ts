/** Display-only mask — full number may still exist in API responses. */
export function maskPhoneLast4(phone: string | null | undefined): string | null {
  if (!phone?.trim()) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "••••";
  return `•••${digits.slice(-4)}`;
}
