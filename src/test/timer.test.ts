import { describe, expect, it } from "vitest";

import { formatTime, getCrossedAlert, getProgress, normalizeDuration } from "@/lib/timer";

describe("pitch timer", () => {
  it("rounds the display up so a round never shows zero early", () => {
    expect(formatTime(60_000)).toBe("01:00");
    expect(formatTime(9_100)).toBe("00:10");
    expect(formatTime(0)).toBe("00:00");
  });

  it("tracks elapsed time as a percentage", () => {
    expect(getProgress(30_000, 60_000)).toBe(50);
    expect(getProgress(0, 60_000)).toBe(100);
  });

  it("crosses the halfway alert once", () => {
    expect(getCrossedAlert(30_100, 29_900, 60_000)).toBe("halfway");
    expect(getCrossedAlert(29_900, 29_800, 60_000)).toBeNull();
  });

  it("crosses the ten-second warning once", () => {
    expect(getCrossedAlert(10_100, 9_900, 60_000)).toBe("ten-seconds");
    expect(getCrossedAlert(9_900, 9_800, 60_000)).toBeNull();
  });

  it("prioritizes the time-up alert at zero", () => {
    expect(getCrossedAlert(100, 0, 60_000)).toBe("finished");
  });

  it("keeps custom rounds between fifteen seconds and thirty minutes", () => {
    expect(normalizeDuration(0, 2)).toBe(15);
    expect(normalizeDuration(2, 30)).toBe(150);
    expect(normalizeDuration(45, 0)).toBe(1800);
  });
});
