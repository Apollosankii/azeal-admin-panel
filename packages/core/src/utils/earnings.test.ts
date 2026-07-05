import { describe, expect, it } from "vitest";
import { kes } from "../types";
import { summarizeDriverEarnings } from "./earnings";

describe("summarizeDriverEarnings", () => {
  it("sums successful driver_earning transactions in period", () => {
    const now = new Date();
    const summary = summarizeDriverEarnings(
      [
        {
          id: "tx-1",
          ride_id: "ride-1",
          user_id: "driver-1",
          type: "driver_earning",
          amount_kes: kes(8000),
          mpesa_ref: null,
          status: "success",
          created_at: now.toISOString(),
        },
      ],
      [
        {
          id: "ride-1",
          rider_id: "rider-1",
          driver_id: "driver-1",
          status: "completed",
          pickup_lat: 0,
          pickup_lng: 0,
          dropoff_lat: 1,
          dropoff_lng: 1,
          pickup_address: null,
          dropoff_address: null,
          fare_kes: kes(10000),
          distance_m: 1000,
          created_at: now.toISOString(),
          accepted_at: null,
          completed_at: now.toISOString(),
          rider_rating: null,
          driver_rating: null,
        },
      ],
      "today"
    );

    expect(summary.totalKes).toBe(8000);
    expect(summary.ridesCount).toBe(1);
    expect(summary.transactions).toHaveLength(1);
  });
});
