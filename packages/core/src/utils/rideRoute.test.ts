import { describe, expect, it } from "vitest";
import {
  buildRideRouteDisplay,
  getRideRoutePhase,
  getRouteEndpoints,
  isOffRoute,
  shouldRefetchRoute,
  splitPolylineAtDriver,
  trimPolylineAheadOf,
} from "./rideRoute";

describe("getRideRoutePhase", () => {
  it("maps ride statuses to route phases", () => {
    expect(getRideRoutePhase("requested")).toBe("finding");
    expect(getRideRoutePhase("matched")).toBe("matched");
    expect(getRideRoutePhase("accepted")).toBe("approach");
    expect(getRideRoutePhase("in_progress")).toBe("trip");
    expect(getRideRoutePhase("completed")).toBe("done");
  });
});

describe("getRouteEndpoints", () => {
  const pickup = { lat: -1.28, lng: 36.82 };
  const dropoff = { lat: -1.3, lng: 36.84 };
  const driver = { lat: -1.29, lng: 36.83 };

  it("returns driver to pickup for approach and matched", () => {
    expect(getRouteEndpoints("approach", driver, pickup, dropoff)).toEqual({
      origin: driver,
      dest: pickup,
    });
    expect(getRouteEndpoints("matched", driver, pickup, dropoff)).toEqual({
      origin: driver,
      dest: pickup,
    });
  });

  it("returns driver to dropoff for trip", () => {
    expect(getRouteEndpoints("trip", driver, pickup, dropoff)).toEqual({
      origin: driver,
      dest: dropoff,
    });
  });

  it("returns null for finding without driver", () => {
    expect(getRouteEndpoints("finding", null, pickup, dropoff)).toBeNull();
  });
});

describe("trimPolylineAheadOf", () => {
  const polyline = [
    { lat: 0, lng: 0 },
    { lat: 0, lng: 1 },
    { lat: 0, lng: 2 },
    { lat: 0, lng: 3 },
  ];

  it("keeps points ahead of the driver", () => {
    const trimmed = trimPolylineAheadOf(polyline, { lat: 0, lng: 1.5 });
    expect(trimmed.length).toBeGreaterThanOrEqual(2);
    expect(trimmed[0].lng).toBeCloseTo(1.5, 1);
    expect(trimmed[trimmed.length - 1].lng).toBe(3);
  });
});

describe("splitPolylineAtDriver", () => {
  const polyline = [
    { lat: 0, lng: 0 },
    { lat: 0, lng: 2 },
    { lat: 0, lng: 4 },
  ];

  it("splits into completed and remaining segments", () => {
    const split = splitPolylineAtDriver(polyline, { lat: 0, lng: 1 });
    expect(split.completed.length).toBeGreaterThanOrEqual(2);
    expect(split.remaining.length).toBeGreaterThanOrEqual(2);
    expect(split.remaining[split.remaining.length - 1].lng).toBe(4);
  });
});

describe("isOffRoute", () => {
  const polyline = [
    { lat: 0, lng: 0 },
    { lat: 0, lng: 10 },
  ];

  it("detects when driver is far from the route", () => {
    expect(isOffRoute(polyline, { lat: 0, lng: 5 }, 40)).toBe(false);
    expect(isOffRoute(polyline, { lat: 0.01, lng: 5 }, 40)).toBe(true);
  });
});

describe("shouldRefetchRoute", () => {
  const origin = { lat: 0, lng: 0 };
  const dest = { lat: 1, lng: 1 };

  it("refetches when origin moves enough", () => {
    const last = { origin, dest, at: Date.now() };
    expect(
      shouldRefetchRoute(last, { lat: 0.001, lng: 0.001 }, dest, Date.now())
    ).toBe(true);
  });

  it("forces refetch when off route", () => {
    const last = { origin, dest, at: Date.now() };
    expect(shouldRefetchRoute(last, origin, dest, Date.now(), true)).toBe(true);
  });
});

describe("buildRideRouteDisplay", () => {
  it("returns context without splitting when no driver", () => {
    const route = [
      { lat: 0, lng: 0 },
      { lat: 0, lng: 2 },
    ];
    const context = [
      { lat: 0, lng: 0 },
      { lat: 0, lng: 4 },
    ];
    const display = buildRideRouteDisplay(route, null, context);
    expect(display.remaining).toEqual(route);
    expect(display.context).toEqual(context);
  });
});
