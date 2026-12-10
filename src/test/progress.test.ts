import { describe, expect, it } from "vitest";
import { defaultProgress, jumpProgress } from "../lib/progress";

describe("jumping to a level", () => {
  const at30 = jumpProgress(defaultProgress(), 30, { route: "kal", track: "disc" });

  it("applies the picks and marks both forks chosen", () => {
    expect(at30.route).toBe("kal");
    expect(at30.track).toBe("disc");
    expect(at30.decided).toEqual({ route: true, track: true });
  });

  it("keeps the choices when going back to the fork or above", () => {
    expect(jumpProgress(at30, 17).decided).toEqual({ route: true, track: true });
    expect(jumpProgress(at30, 20, { route: "east" }).route).toBe("east");
  });

  it("clears the choices when going back below the fork", () => {
    const at10 = jumpProgress(at30, 10);
    expect(at10.decided).toEqual({ route: false, track: false });
    expect(at10.checked).not.toContain("lvl:11");
  });

  it("keeps a choice made early when jumping forward below the fork", () => {
    const early = { ...defaultProgress(), decided: { route: true, track: false } };
    expect(jumpProgress(early, 10).decided).toEqual({ route: true, track: false });
  });
});
