import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./energy-api-client.js", () => ({
  default: vi.fn(),
}));

import getGenerationData from "./energy-api-client.js";
import getDailyEnergySummary from "./energy.service.js";

const mockedGetGenerationData = vi.mocked(getGenerationData);

describe("getDailyEnergySummary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("date validation", () => {
    it("should reject when start date is after end date", async () => {
      const startDate = new Date("2026-12-20T00:00:00.000Z");
      const endDate = new Date("2026-12-19T00:00:00.000Z");

      await expect(getDailyEnergySummary(startDate, endDate)).rejects.toThrow(
        "Invalid dates",
      );

      expect(mockedGetGenerationData).not.toHaveBeenCalled();
    });

    it("should reject when start date and end date are equal", async () => {
      const date = new Date("2026-12-20T00:00:00.000Z");

      await expect(getDailyEnergySummary(date, date)).rejects.toThrow(
        "Invalid dates",
      );

      expect(mockedGetGenerationData).not.toHaveBeenCalled();
    });

    it("should reject when start date is invalid", async () => {
      const startDate = new Date("invalid");
      const endDate = new Date("2026-12-20T00:00:00.000Z");

      await expect(getDailyEnergySummary(startDate, endDate)).rejects.toThrow(
        "Invalid dates",
      );

      expect(mockedGetGenerationData).not.toHaveBeenCalled();
    });
  });

  describe("energy calculations", () => {
    it("should correctly calculate average clean energy share and generation mix", async () => {
      mockedGetGenerationData.mockResolvedValue({
        data: [
          {
            from: "2026-12-20T00:00:00.000Z",
            to: "2026-12-20T00:30:00.000Z",
            generationmix: [
              { fuel: "biomass", perc: 10 },
              { fuel: "nuclear", perc: 30 },
              { fuel: "hydro", perc: 10 },
              { fuel: "wind", perc: 20 },
              { fuel: "solar", perc: 10 },
              { fuel: "gas", perc: 20 },
            ],
          },
          {
            from: "2026-12-20T00:30:00.000Z",
            to: "2026-12-20T01:00:00.000Z",
            generationmix: [
              { fuel: "biomass", perc: 20 },
              { fuel: "nuclear", perc: 30 },
              { fuel: "hydro", perc: 10 },
              { fuel: "wind", perc: 20 },
              { fuel: "solar", perc: 10 },
              { fuel: "gas", perc: 10 },
            ],
          },
        ],
      });

      const result = await getDailyEnergySummary(
        new Date("2026-12-20T00:00:00.000Z"),
        new Date("2026-12-21T00:00:00.000Z"),
      );

      expect(result).toHaveLength(1);

      const day = result[0]!;

      expect(day).toMatchObject({
        date: "2026-12-20",
        average_clean_share: 85,
        available_intervals: 2,
        is_data_complete: false,
      });

      expect(day.average_generation_mix).toEqual([
        { fuel: "biomass", perc: 15 },
        { fuel: "nuclear", perc: 30 },
        { fuel: "hydro", perc: 10 },
        { fuel: "wind", perc: 20 },
        { fuel: "solar", perc: 10 },
        { fuel: "gas", perc: 15 },
      ]);

      expect(mockedGetGenerationData).toHaveBeenCalledTimes(1);
    });

    it("should return null clean share when API returns no intervals", async () => {
      mockedGetGenerationData.mockResolvedValue({
        data: [],
      });

      const result = await getDailyEnergySummary(
        new Date("2026-12-20T00:00:00.000Z"),
        new Date("2026-12-21T00:00:00.000Z"),
      );

      expect(result).toHaveLength(1);

      const day = result[0]!;

      expect(day).toMatchObject({
        date: "2026-12-20",
        average_clean_share: null,
        average_generation_mix: [],
        available_intervals: 0,
        is_data_complete: false,
      });

      expect(mockedGetGenerationData).toHaveBeenCalledTimes(1);
    });
  });
});
