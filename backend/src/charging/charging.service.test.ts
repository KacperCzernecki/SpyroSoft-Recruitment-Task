import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Interval } from "../energy/energy.types.js";

vi.mock("../energy/energy-data.service.js", () => ({
  default: vi.fn(),
}));

import getAvailableIntervals from "../energy/energy-data.service.js";
import getChargingWindows from "./charging.service.js";

const mockedGetAvailableIntervals = vi.mocked(getAvailableIntervals);

function createInterval(from: string, cleanShare: number): Interval {
  const end = new Date(new Date(from).getTime() + 30 * 60 * 1000).toISOString();

  return {
    from,
    to: end,
    generationmix: [
      { fuel: "wind", perc: cleanShare },
      { fuel: "gas", perc: 100 - cleanShare },
    ],
  };
}

function createIntervals(shares: number[]): Interval[] {
  const start = new Date("2026-12-20T00:00:00.000Z");

  return shares.map((share, index) => {
    const from = new Date(
      start.getTime() + index * 30 * 60 * 1000,
    ).toISOString();

    return createInterval(from, share);
  });
}

describe("getChargingWindows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("duration validation", () => {
    it.each([0, 7, 1.5, -1, NaN, Infinity])(
      "should reject invalid duration: %s",
      async (duration) => {
        await expect(
          getChargingWindows(
            duration,
            new Date("2026-12-20T00:00:00.000Z"),
            new Date("2026-12-21T00:00:00.000Z"),
          ),
        ).rejects.toThrow("Duration must be an integer between 1 and 6.");

        expect(mockedGetAvailableIntervals).not.toHaveBeenCalled();
      },
    );
  });

  describe("charging window calculation", () => {
    it("should return the window with the highest clean energy share", async () => {
      mockedGetAvailableIntervals.mockResolvedValue(
        createIntervals([20, 40, 80, 90, 30, 20]),
      );

      const result = await getChargingWindows(
        1,
        new Date("2026-12-20T00:00:00.000Z"),
        new Date("2026-12-21T00:00:00.000Z"),
      );

      expect(result).toEqual({
        from: "2026-12-20T01:00:00.000Z",
        to: "2026-12-20T02:00:00.000Z",
        average_clean_share: 85,
        duration: 1,
      });
    });

    it("should calculate the average clean energy share correctly", async () => {
      mockedGetAvailableIntervals.mockResolvedValue(createIntervals([60, 80]));

      const result = await getChargingWindows(
        1,
        new Date("2026-12-20T00:00:00.000Z"),
        new Date("2026-12-21T00:00:00.000Z"),
      );

      expect(result?.average_clean_share).toBe(70);
    });

    it("should consider only clean energy sources", async () => {
      mockedGetAvailableIntervals.mockResolvedValue([
        {
          from: "2026-12-20T00:00:00.000Z",
          to: "2026-12-20T00:30:00.000Z",
          generationmix: [
            { fuel: "wind", perc: 30 },
            { fuel: "nuclear", perc: 20 },
            { fuel: "gas", perc: 50 },
          ],
        },
        {
          from: "2026-12-20T00:30:00.000Z",
          to: "2026-12-20T01:00:00.000Z",
          generationmix: [
            { fuel: "wind", perc: 40 },
            { fuel: "nuclear", perc: 10 },
            { fuel: "gas", perc: 50 },
          ],
        },
      ]);

      const result = await getChargingWindows(
        1,
        new Date("2026-12-20T00:00:00.000Z"),
        new Date("2026-12-21T00:00:00.000Z"),
      );

      expect(result?.average_clean_share).toBe(50);
    });

    it("should return null when there are not enough intervals", async () => {
      mockedGetAvailableIntervals.mockResolvedValue(createIntervals([80]));

      const result = await getChargingWindows(
        1,
        new Date("2026-12-20T00:00:00.000Z"),
        new Date("2026-12-21T00:00:00.000Z"),
      );

      expect(result).toBeNull();
    });

    it("should return null when intervals are not continuous", async () => {
      mockedGetAvailableIntervals.mockResolvedValue([
        createInterval("2026-12-20T00:00:00.000Z", 90),
        createInterval("2026-12-20T01:00:00.000Z", 90),
      ]);

      const result = await getChargingWindows(
        1,
        new Date("2026-12-20T00:00:00.000Z"),
        new Date("2026-12-21T00:00:00.000Z"),
      );

      expect(result).toBeNull();
    });

    it("should sort intervals before calculating the best window", async () => {
      const intervals = createIntervals([80, 80]);

      mockedGetAvailableIntervals.mockResolvedValue([
        intervals[1]!,
        intervals[0]!,
      ]);

      const result = await getChargingWindows(
        1,
        new Date("2026-12-20T00:00:00.000Z"),
        new Date("2026-12-21T00:00:00.000Z"),
      );

      expect(result).not.toBeNull();
      expect(result?.from).toBe("2026-12-20T00:00:00.000Z");
      expect(result?.to).toBe("2026-12-20T01:00:00.000Z");
    });
  });
});
