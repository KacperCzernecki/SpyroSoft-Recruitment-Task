import { describe, it, expect, vi, beforeEach } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { ChargingWindow } from "./charging.types.js";

vi.mock("./charging.service.js", () => ({
  default: vi.fn(),
}));

import getChargingWindows from "./charging.service.js";
import getChargingWindowsController from "./charging.controller.js";

const mockedGetChargingWindows = vi.mocked(getChargingWindows);

const chargingWindow: ChargingWindow = {
  from: "2026-12-20T10:00:00.000Z",
  to: "2026-12-20T13:00:00.000Z",
  average_clean_share: 85.5,
  duration: 3,
};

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

describe("getChargingWindowsController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return the best charging window with status 200", async () => {
    mockedGetChargingWindows.mockResolvedValue(chargingWindow);

    const req = createRequest(
      "/api/charging/best-window?from=2026-12-20T00:00:00.000Z&to=2026-12-23T00:00:00.000Z&duration=3",
    );
    const res = createResponse();

    await getChargingWindowsController(req, res as unknown as ServerResponse);

    expect(mockedGetChargingWindows).toHaveBeenCalledWith(
      3,
      new Date("2026-12-20T00:00:00.000Z"),
      new Date("2026-12-23T00:00:00.000Z"),
    );
    expect(res.statusCode).toBe(200);
    expect(res.setHeader).toHaveBeenCalledWith(
      "Content-Type",
      "application/json",
    );
    expect(JSON.parse(res.body)).toEqual(chargingWindow);
  });

  it("should return status 200 with null when no charging window is available", async () => {
    mockedGetChargingWindows.mockResolvedValue(null);

    const res = createResponse();

    await getChargingWindowsController(
      createRequest(
        "/api/charging/best-window?from=2026-12-20T00:00:00.000Z&to=2026-12-23T00:00:00.000Z&duration=3",
      ),
      res as unknown as ServerResponse,
    );

    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toBeNull();
  });

  it("should return status 400 when request URL is undefined", async () => {
    const res = createResponse();

    await getChargingWindowsController(
      createRequest(),
      res as unknown as ServerResponse,
    );

    expect(res.statusCode).toBe(400);
    expect(res.body).toBe("");
    expect(mockedGetChargingWindows).not.toHaveBeenCalled();
  });

  it.each([
    "/api/charging/best-window?to=2026-12-23T00:00:00.000Z&duration=3",
    "/api/charging/best-window?from=2026-12-20T00:00:00.000Z&duration=3",
    "/api/charging/best-window?from=2026-12-20T00:00:00.000Z&to=2026-12-23T00:00:00.000Z",
  ])(
    "should return status 400 when a required parameter is missing",
    async (url) => {
      const res = createResponse();

      await getChargingWindowsController(
        createRequest(url),
        res as unknown as ServerResponse,
      );

      expect(res.statusCode).toBe(400);
      expect(mockedGetChargingWindows).not.toHaveBeenCalled();
    },
  );

  it.each([
    "from=invalid&to=2026-12-23T00:00:00.000Z&duration=3",
    "from=2026-12-20T00:00:00.000Z&to=invalid&duration=3",
    "from=2026-12-23T00:00:00.000Z&to=2026-12-20T00:00:00.000Z&duration=3",
    "from=2026-12-20T00:00:00.000Z&to=2026-12-20T00:00:00.000Z&duration=3",
  ])("should return status 400 for invalid date ranges: %s", async (params) => {
    const res = createResponse();

    await getChargingWindowsController(
      createRequest(`/api/charging/best-window?${params}`),
      res as unknown as ServerResponse,
    );

    expect(res.statusCode).toBe(400);
    expect(mockedGetChargingWindows).not.toHaveBeenCalled();
  });

  it.each(["0", "7", "-1", "1.5", "abc", "NaN", "Infinity"])(
    "should return status 400 for invalid duration: %s",
    async (duration) => {
      const res = createResponse();

      await getChargingWindowsController(
        createRequest(
          `/api/charging/best-window?from=2026-12-20T00:00:00.000Z&to=2026-12-23T00:00:00.000Z&duration=${duration}`,
        ),
        res as unknown as ServerResponse,
      );

      expect(res.statusCode).toBe(400);
      expect(mockedGetChargingWindows).not.toHaveBeenCalled();
    },
  );

  it("should return status 502 when the charging service fails", async () => {
    mockedGetChargingWindows.mockRejectedValue(
      new Error("Energy service error"),
    );

    const res = createResponse();

    await getChargingWindowsController(
      createRequest(
        "/api/charging/best-window?from=2026-12-20T00:00:00.000Z&to=2026-12-23T00:00:00.000Z&duration=3",
      ),
      res as unknown as ServerResponse,
    );

    expect(res.statusCode).toBe(502);
    expect(JSON.parse(res.body)).toEqual({
      message: "An error occurred",
    });
  });
});
