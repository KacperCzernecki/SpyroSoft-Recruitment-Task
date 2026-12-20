import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ServerResponse } from "node:http";
import type { Charger } from "./chargers.types.js";

vi.mock("./chargers.service.js", () => ({
  default: vi.fn(),
}));

import getAvailableChargers from "./chargers.service.js";
import getAvailableChargersController from "./chargers.controller.js";

const mockedGetAvailableChargers = vi.mocked(getAvailableChargers);

const chargers: Charger[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "CHARGER A",
    location: "LONDON/GREENWICH",
    power_kw: 7.4,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "CHARGER B",
    location: "LONDON/BRENT",
    power_kw: 6.7,
  },
];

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

describe("getAvailableChargersController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return available chargers with status 200", async () => {
    mockedGetAvailableChargers.mockResolvedValue(chargers);

    const res = createResponse();

    await getAvailableChargersController(
      {} as never,
      res as unknown as ServerResponse,
    );

    expect(mockedGetAvailableChargers).toHaveBeenCalledOnce();
    expect(res.statusCode).toBe(200);
    expect(res.setHeader).toHaveBeenCalledWith(
      "Content-Type",
      "application/json",
    );
    expect(JSON.parse(res.body)).toEqual(chargers);
  });

  it("should return status 500 when the service fails", async () => {
    mockedGetAvailableChargers.mockRejectedValue(new Error("Database error"));

    const res = createResponse();

    await getAvailableChargersController(
      {} as never,
      res as unknown as ServerResponse,
    );

    expect(res.statusCode).toBe(500);
    expect(JSON.parse(res.body)).toEqual({
      message: "An error occurred",
    });
  });
});
