import { describe, expect, it } from "vitest";
import { rideStatusToMachineStatus } from "./rideMachineState";

describe("rideStatusToMachineStatus", () => {
  it("maps accepted to accepted, not matched", () => {
    expect(rideStatusToMachineStatus("accepted")).toBe("accepted");
    expect(rideStatusToMachineStatus("matched")).toBe("matched");
  });
});
