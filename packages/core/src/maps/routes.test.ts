import { describe, expect, it } from "vitest";
import {
  getNextManeuver,
  parseGoogleDurationSeconds,
  straightLineRoute,
} from "./routes";

describe("parseGoogleDurationSeconds", () => {
  it("parses Google duration strings", () => {
    expect(parseGoogleDurationSeconds("120s")).toBe(120);
    expect(parseGoogleDurationSeconds("90.5s")).toBe(91);
    expect(parseGoogleDurationSeconds(undefined)).toBe(0);
    expect(parseGoogleDurationSeconds("invalid")).toBe(0);
  });
});

describe("getNextManeuver", () => {
  const steps = [
    {
      instruction: "Turn left on Main St",
      distanceM: 200,
      maneuver: "TURN_LEFT",
      end: { lat: 6.5, lng: 3.4 },
    },
    {
      instruction: "Continue straight",
      distanceM: 800,
      maneuver: "STRAIGHT",
      end: { lat: 6.51, lng: 3.41 },
    },
  ];

  it("returns null without driver or steps", () => {
    expect(getNextManeuver([], { lat: 6.5, lng: 3.4 })).toBeNull();
    expect(getNextManeuver(steps, null)).toBeNull();
  });

  it("picks the next step ahead of the driver", () => {
    const driver = { lat: 6.49, lng: 3.39 };
    const next = getNextManeuver(steps, driver);
    expect(next?.step.instruction).toBe("Turn left on Main St");
    expect(next?.distanceM).toBeGreaterThan(0);
  });

  it("returns the last step when the driver has passed earlier steps", () => {
    const driver = { lat: 6.5109, lng: 3.4109 };
    const next = getNextManeuver(steps, driver, 35);
    expect(next?.step.instruction).toBe("Continue straight");
  });
});

describe("straightLineRoute", () => {
  it("builds a minimal fallback route with one step", () => {
    const origin = { lat: 6.5, lng: 3.4 };
    const dest = { lat: 6.51, lng: 3.41 };
    const route = straightLineRoute(origin, dest);

    expect(route.polyline).toEqual([origin, dest]);
    expect(route.steps).toHaveLength(1);
    expect(route.durationMin).toBeGreaterThanOrEqual(1);
    expect(route.durationInTrafficMin).toBeNull();
  });
});
