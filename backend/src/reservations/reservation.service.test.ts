import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../database/db.js", () => ({
  dbpool: {
    query: vi.fn(),
  },
}));

import { dbpool } from "../database/db.js";
import {
  getAvailableReservations,
  createReservation,
  deleteReservation,
} from "./reservations.service.js";
import type {
  Reservation,
  CreateReservationInput,
} from "./reservations.types.js";

const mockedQuery = vi.mocked(dbpool.query);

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

const reservationInput: CreateReservationInput = {
  charger_id: chargerId,
  start_time: reservation.start_time,
  end_time: reservation.end_time,
};

describe("reservations.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getAvailableReservations", () => {
    it("should return reservations belonging to the client", async () => {
      mockedQuery.mockResolvedValue({
        rows: [reservation],
      } as never);

      const result = await getAvailableReservations(clientId);

      expect(result).toEqual([reservation]);
      expect(mockedQuery).toHaveBeenCalledWith(
        "SELECT * FROM reservations WHERE client_id = $1",
        [clientId],
      );
    });

    it("should return an empty array when the client has no reservations", async () => {
      mockedQuery.mockResolvedValue({
        rows: [],
      } as never);

      const result = await getAvailableReservations(clientId);

      expect(result).toEqual([]);
    });
  });

  describe("createReservation", () => {
    it("should create a reservation and return it", async () => {
      mockedQuery.mockResolvedValue({
        rows: [reservation],
      } as never);

      const result = await createReservation(reservationInput, clientId);

      expect(result).toEqual(reservation);
      expect(mockedQuery).toHaveBeenCalledWith(
        "INSERT INTO reservations (charger_id, client_id, start_time, end_time) VALUES ($1, $2, $3, $4) RETURNING *",
        [
          chargerId,
          clientId,
          reservationInput.start_time,
          reservationInput.end_time,
        ],
      );
    });

    it("should throw an error when INSERT returns no rows", async () => {
      mockedQuery.mockResolvedValue({
        rows: [],
      } as never);

      await expect(
        createReservation(reservationInput, clientId),
      ).rejects.toThrow("An error occurred during reservation");
    });
  });

  describe("deleteReservation", () => {
    it("should delete a reservation belonging to the client", async () => {
      mockedQuery.mockResolvedValue({
        rows: [reservation],
      } as never);

      const result = await deleteReservation(clientId, reservationId);

      expect(result).toEqual(reservation);
      expect(mockedQuery).toHaveBeenCalledWith(
        "DELETE FROM reservations WHERE client_id = $1 AND id = $2 RETURNING *",
        [clientId, reservationId],
      );
    });

    it("should return null when the reservation does not exist or belong to the client", async () => {
      mockedQuery.mockResolvedValue({
        rows: [],
      } as never);

      const result = await deleteReservation(clientId, reservationId);

      expect(result).toBeNull();
    });
  });
});
