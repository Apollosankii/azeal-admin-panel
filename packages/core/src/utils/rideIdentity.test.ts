import { describe, expect, it } from "vitest";
import {
  isRideDriverPublicStatus,
  isRideRiderPublicStatus,
} from "./rideIdentity";

describe("ride identity gates", () => {
  it("denies driver public at matched", () => {
    expect(isRideDriverPublicStatus("matched")).toBe(false);
    expect(isRideDriverPublicStatus("accepted")).toBe(true);
  });

  it("denies rider public at matched", () => {
    expect(isRideRiderPublicStatus("matched")).toBe(false);
    expect(isRideRiderPublicStatus("accepted")).toBe(true);
    expect(isRideRiderPublicStatus("completed")).toBe(false);
  });
});
