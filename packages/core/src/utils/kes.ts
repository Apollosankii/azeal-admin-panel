import { KES_MULTIPLIER } from '../constants/index';

/** Convert KES decimal to integer storage (100 = 1 KES) */
export function toKesInteger(amount: number): number {
  return Math.round(amount * KES_MULTIPLIER);
}

/** Convert integer storage to KES decimal */
export function fromKesInteger(amount: number): number {
  return amount / KES_MULTIPLIER;
}

/** Format KES integer for display */
export function formatKes(amount: number): string {
  return `KES ${fromKesInteger(amount).toFixed(2)}`;
}
