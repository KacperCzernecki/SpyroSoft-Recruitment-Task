import { describe, it, expect, vi, beforeEach } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Day } from "./energy.types.js";

vi.mock("./energy.service.js", () => ({
  default: vi.fn(),
}));

import getDailyEnergySummary from "./energy.service.js";
import getDailyEnergySummaryController from "./energy.controller.js";

const mockedGetDailyEnergySummary = vi.mocked(getDailyEnergySummary);

const energyData: Day[] = [
  {
    date: "2026-12-20",
    average_generation_mix: [
      { fuel: "wind", perc: 40 },
      { fuel: "gas", perc: 60 },
    ],
    average_clean_share: 40,
    available_intervals: 48,
    is_data_complete: true,
  },
];

function createRequest(url?: string): IncomingMessage {
  return { url } as IncomingMessage;
}

function createResponse() {
  const response = {
    statusCode: 200,
    body: "",
    setHeader: vi.fn(),
    end: vi.fn((data?: string) => {
      response.body = data ?? "";
    }),
  };

  return response;
}

describe("getDailyEnergySummaryController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return energy data with status 200 for valid dates", async () => {
    mockedGetDailyEnergySummary.mockResolvedValue(energyData);

    const req = createRequest(
      "/api/energy/mix?from=2026-12-20T00:00:00.000Z&to=2026-12-21T00:00:00.000Z",
    );
    const res = createResponse();

    await getDailyEnergySummaryController(
      req,
      res as unknown as ServerResponse,
    );

    expect(mockedGetDailyEnergySummary).toHaveBeenCalledWith(
      new Date("2026-12-20T00:00:00.000Z"),
      new Date("2026-12-21T00:00:00.000Z"),
    );
    expect(res.statusCode).toBe(200);
    expect(res.setHeader).toHaveBeenCalledWith(
      "Content-Type",
      "application/json",
    );
    expect(JSON.parse(res.body)).toEqual(energyData);
  });

  it("should return status 400 when request URL is undefined", async () => {
    const res = createResponse();

    await getDailyEnergySummaryController(
      createRequest(),
      res as unknown as ServerResponse,
    );

    expect(res.statusCode).toBe(400);
    expect(res.body).toBe("");
    expect(mockedGetDailyEnergySummary).not.toHaveBeenCalled();
  });

  it("should return status 400 when the from parameter is missing", async () => {
    const res = createResponse();

    await getDailyEnergySummaryController(
      createRequest("/api/energy/mix?to=2026-12-21T00:00:00.000Z"),
      res as unknown as ServerResponse,
    );

    expect(res.statusCode).toBe(400);
    expect(mockedGetDailyEnergySummary).not.toHaveBeenCalled();
  });

  it("should return status 400 when the to parameter is missing", async () => {
    const res = createResponse();

    await getDailyEnergySummaryController(
      createRequest("/api/energy/mix?from=2026-12-20T00:00:00.000Z"),
      res as unknown as ServerResponse,
    );

    expect(res.statusCode).toBe(400);
    expect(mockedGetDailyEnergySummary).not.toHaveBeenCalled();
  });

  it("should return status 400 when dates are invalid", async () => {
    const res = createResponse();

    await getDailyEnergySummaryController(
      createRequest("/api/energy/mix?from=invalid&to=2026-12-21T00:00:00.000Z"),
      res as unknown as ServerResponse,
    );

    expect(res.statusCode).toBe(400);
    expect(mockedGetDailyEnergySummary).not.toHaveBeenCalled();
  });

  it("should return status 400 when from is equal to or later than to", async () => {
    const invalidRanges = [
      "from=2026-12-21T00:00:00.000Z&to=2026-12-20T00:00:00.000Z",
      "from=2026-12-20T00:00:00.000Z&to=2026-12-20T00:00:00.000Z",
    ];

    for (const range of invalidRanges) {
      const res = createResponse();

      await getDailyEnergySummaryController(
        createRequest(`/api/energy/mix?${range}`),
        res as unknown as ServerResponse,
      );

      expect(res.statusCode).toBe(400);
      expect(mockedGetDailyEnergySummary).not.toHaveBeenCalled();
    }
  });

  it("should return status 502 when the energy service fails", async () => {
    mockedGetDailyEnergySummary.mockRejectedValue(
      new Error("External API error"),
    );

    const res = createResponse();

    await getDailyEnergySummaryController(
      createRequest(
        "/api/energy/mix?from=2026-12-20T00:00:00.000Z&to=2026-12-21T00:00:00.000Z",
      ),
      res as unknown as ServerResponse,
    );

    expect(res.statusCode).toBe(502);
    expect(JSON.parse(res.body)).toEqual({
      message: "An error occurred",
    });
  });
});
