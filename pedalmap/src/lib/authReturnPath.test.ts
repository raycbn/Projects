import { describe, expect, it } from "vitest";
import { safeAuthReturnPath } from "@/lib/authReturnPath";

describe("safeAuthReturnPath", () => {
  it.each([
    ["/route-planner?mode=road#map", "/route-planner?mode=road#map"],
    ["/my-routes", "/my-routes"],
    ["https://attacker.example", null],
    ["//attacker.example/path", null],
    ["/\\\\attacker.example", null],
    ["/login", null],
    ["/auth/bridge?token=x", null],
    [null, null],
  ])("validates %s", (input, expected) => {
    expect(safeAuthReturnPath(input)).toBe(expected);
  });
});
