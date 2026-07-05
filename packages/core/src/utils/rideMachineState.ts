import type { Coordinates, Ride, RideStatus } from "../types";

export type RideMachineStatus =
  | "idle"
  | "finding"
  | "no_driver_found"
  | "matched"
  | "accepted"
  | "arriving"
  | "in_progress"
  | "completed"
  | "cancelled";

export function rideStatusToMachineStatus(
  rideStatus: RideStatus
): RideMachineStatus {
  switch (rideStatus) {
    case "requested":
      return "finding";
    case "no_driver_found":
      return "no_driver_found";
    case "matched":
      return "matched";
    case "accepted":
      return "accepted";
    case "arriving":
      return "arriving";
    case "in_progress":
      return "in_progress";
    case "completed":
      return "completed";
    case "cancelled":
      return "cancelled";
    default:
      return "finding";
  }
}

export interface RideMachineSnapshot {
  rideId: string;
  ride: Ride | null;
  driverLocation?: Coordinates | null;
}

export function deriveRideMachineStatus(
  snapshot: RideMachineSnapshot
): RideMachineStatus {
  if (!snapshot.rideId) return "idle";
  if (!snapshot.ride) return "finding";
  return rideStatusToMachineStatus(snapshot.ride.status);
}
