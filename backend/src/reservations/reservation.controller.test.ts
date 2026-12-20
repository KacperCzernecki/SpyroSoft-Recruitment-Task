import { describe, it, expect, vi, beforeEach } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";

vi.mock("./client-cookie.js", () => ({
  getOrCreateClientId: vi.fn(),
}));

vi.mock("./reservations.validation.js", () => ({
  isCreateReservationInput: vi.fn(),
}));

vi.mock("./reservations.service.js", () => ({
  getAvailableReservations: vi.fn(),
  createReservation: vi.fn(),
  deleteReservation: vi.fn(),
}));

import { getOrCreateClientId } from "./client-cookie.js";
import { isCreateReservationInput } from "./reservations.validation.js";
import {
  getAvailableReservations,
  createReservation,
  deleteReservation,
} from "./reservations.service.js";
import {
  getAvailableReservationsController,
  createReservationController,
  deleteReservationController,
} from "./reservations.controller.js";
import type { Reservation } from "./reservations.types.js";

const mockedGetClientId = vi.mocked(getOrCreateClientId);
const mockedIsValid = vi.mocked(isCreateReservationInput);
const mockedGetReservations = vi.mocked(getAvailableReservations);
const mockedCreateReservation = vi.mocked(createReservation);
const mockedDeleteReservation = vi.mocked(deleteReservation);

const clientId = "11111111-1111-4111-8111-111111111111";
const reservationId = "22222222-2222-4222-8222-222222222222";
const chargerId = "33333333-3333-4333-8333-333333333333";

const reservation: Reservation = {
  id: reservationId,
  charger_id: chargerId,
  client_id: clientId,
  start_time: "2026-12-20T10:00:00.000Z",
  end_time: "2026-12-20T13:00:00.000Z",
};

const validBody = {
  charger_id: chargerId,
  start_time: reservation.start_time,
  end_time: reservation.end_time,
};

// Minimalne obiekty testowe imitujące IncomingMessage i ServerResponse.
function createResponse() {
  const headers: Record<string, string> = {};
  const response = {
    statusCode: 200,
    body: "",
    setHeader: vi.fn((name: string, value: string) => {
      headers[name] = value;
    }),
    end: vi.fn((data?: string) => {
      response.body = data ?? "";
    }),
  };

  return { response, headers };
}

function createRequest(body = "", url = "/api/reservations"): IncomingMessage {
  async function* chunks() {
    if (body) {
      yield Buffer.from(body);
    }
  }

  return {
    url,
    [Symbol.asyncIterator]: chunks,
  } as unknown as IncomingMessage;
}

describe("reservations.controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetClientId.mockReturnValue(clientId);
  });

  describe("getAvailableReservationsController", () => {
    it("should return reservations with status 200", async () => {
      mockedGetReservations.mockResolvedValue([reservation]);

      const req = createRequest();
      const { response, headers } = createResponse();

      await getAvailableReservationsController(
        req,
        response as unknown as ServerResponse,
      );

      expect(mockedGetClientId).toHaveBeenCalledWith(req, response);
      expect(mockedGetReservations).toHaveBeenCalledWith(clientId);
      expect(response.statusCode).toBe(200);
      expect(headers["Content-Type"]).toBe("application/json");
      expect(JSON.parse(response.body)).toEqual([reservation]);
    });

    it("should return an empty array when there are no reservations", async () => {
      mockedGetReservations.mockResolvedValue([]);

      const { response } = createResponse();

      await getAvailableReservationsController(
        createRequest(),
        response as unknown as ServerResponse,
      );

      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.body)).toEqual([]);
    });

    it("should return status 500 when the service fails", async () => {
      mockedGetReservations.mockRejectedValue(new Error("Database error"));

      const { response } = createResponse();

      await getAvailableReservationsController(
        createRequest(),
        response as unknown as ServerResponse,
      );

      expect(response.statusCode).toBe(500);
      expect(JSON.parse(response.body)).toEqual({
        message: "An error occurred",
      });
    });
  });

  describe("createReservationController", () => {
    it("should create a reservation and return status 201", async () => {
      mockedIsValid.mockReturnValue(true);
      mockedCreateReservation.mockResolvedValue(reservation);

      const req = createRequest(JSON.stringify(validBody));
      const { response } = createResponse();

      await createReservationController(
        req,
        response as unknown as ServerResponse,
      );

      expect(mockedIsValid).toHaveBeenCalledWith(validBody);
      expect(mockedGetClientId).toHaveBeenCalledWith(req, response);
      expect(mockedCreateReservation).toHaveBeenCalledWith(validBody, clientId);
      expect(response.statusCode).toBe(201);
      expect(JSON.parse(response.body)).toEqual(reservation);
    });

    it("should return status 400 for invalid input", async () => {
      mockedIsValid.mockReturnValue(false);

      const { response } = createResponse();

      await createReservationController(
        createRequest(JSON.stringify(validBody)),
        response as unknown as ServerResponse,
      );

      expect(response.statusCode).toBe(400);
      expect(response.body).toBe("");
      expect(mockedCreateReservation).not.toHaveBeenCalled();
    });

    it("should return status 400 for invalid JSON", async () => {
      const { response } = createResponse();

      await createReservationController(
        createRequest("{invalid-json"),
        response as unknown as ServerResponse,
      );

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body)).toEqual({
        message: "An error occurred while trying to parse body",
      });
    });

    it("should return status 413 when the payload is too large", async () => {
      const largeBody = "a".repeat(1024 * 1024 + 1);
      const { response } = createResponse();

      await createReservationController(
        createRequest(largeBody),
        response as unknown as ServerResponse,
      );

      expect(response.statusCode).toBe(413);
      expect(JSON.parse(response.body)).toEqual({
        message: "Payload too large",
      });
    });

    it("should return status 409 when the reservation overlaps", async () => {
      mockedIsValid.mockReturnValue(true);
      mockedCreateReservation.mockRejectedValue({ code: "23P01" });

      const { response } = createResponse();

      await createReservationController(
        createRequest(JSON.stringify(validBody)),
        response as unknown as ServerResponse,
      );

      expect(response.statusCode).toBe(409);
      expect(JSON.parse(response.body)).toEqual({
        message: "This charging station is already reserved for this period.",
      });
    });

    it("should return status 404 when the charger does not exist", async () => {
      mockedIsValid.mockReturnValue(true);
      mockedCreateReservation.mockRejectedValue({ code: "23503" });

      const { response } = createResponse();

      await createReservationController(
        createRequest(JSON.stringify(validBody)),
        response as unknown as ServerResponse,
      );

      expect(response.statusCode).toBe(404);
      expect(JSON.parse(response.body)).toEqual({
        message: "This charging station doesn't exist",
      });
    });

    it("should return status 500 for unexpected service errors", async () => {
      mockedIsValid.mockReturnValue(true);
      mockedCreateReservation.mockRejectedValue(new Error("Database error"));

      const { response } = createResponse();

      await createReservationController(
        createRequest(JSON.stringify(validBody)),
        response as unknown as ServerResponse,
      );

      expect(response.statusCode).toBe(500);
      expect(JSON.parse(response.body)).toEqual({
        message: "An internal server error occurred.",
      });
    });
  });

  describe("deleteReservationController", () => {
    it("should delete a reservation and return status 200", async () => {
      mockedDeleteReservation.mockResolvedValue(reservation);

      const req = createRequest("", `/api/reservations/${reservationId}`);
      const { response } = createResponse();

      await deleteReservationController(
        req,
        response as unknown as ServerResponse,
      );

      expect(mockedDeleteReservation).toHaveBeenCalledWith(
        clientId,
        reservationId,
      );
      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.body)).toEqual(reservation);
    });

    it("should return status 404 when the reservation does not exist", async () => {
      mockedDeleteReservation.mockResolvedValue(null);

      const { response } = createResponse();

      await deleteReservationController(
        createRequest("", `/api/reservations/${reservationId}`),
        response as unknown as ServerResponse,
      );

      expect(response.statusCode).toBe(404);
    });

    it("should return status 404 when the reservation ID is missing", async () => {
      const { response } = createResponse();

      await deleteReservationController(
        createRequest("", "/api/reservations"),
        response as unknown as ServerResponse,
      );

      expect(response.statusCode).toBe(404);
      expect(mockedDeleteReservation).not.toHaveBeenCalled();
    });

    it("should return status 500 when deletion fails", async () => {
      mockedDeleteReservation.mockRejectedValue(new Error("Database error"));

      const { response } = createResponse();

      await deleteReservationController(
        createRequest("", `/api/reservations/${reservationId}`),
        response as unknown as ServerResponse,
      );

      expect(response.statusCode).toBe(500);
      expect(JSON.parse(response.body)).toEqual({
        message: "Internal server error",
      });
    });
  });
});
