import type { RideStatus } from "../types";

/** Statuses where full driver identity is exposed to the rider via get_ride_driver_public. */
export const RIDE_DRIVER_PUBLIC_STATUSES: readonly RideStatus[] = [
  "accepted",
  "arriving",
  "in_progress",
  "completed",
];

/** Statuses where full rider identity is exposed to the driver via get_ride_rider_public. */
export const RIDE_RIDER_PUBLIC_STATUSES: readonly RideStatus[] = [
  "accepted",
  "arriving",
  "in_progress",
];

export function isRideDriverPublicStatus(status: RideStatus | string | null | undefined): boolean {
  return (
    status != null &&
    (RIDE_DRIVER_PUBLIC_STATUSES as readonly string[]).includes(status)
  );
}

export function isRideRiderPublicStatus(status: RideStatus | string | null | undefined): boolean {
  return (
    status != null &&
    (RIDE_RIDER_PUBLIC_STATUSES as readonly string[]).includes(status)
  );
}
