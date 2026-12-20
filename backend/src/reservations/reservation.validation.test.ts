import { describe, it, expect } from "vitest";
import { isCreateReservationInput } from "./reservations.validation.js";

const validReservation = {
  charger_id: "b142da5b-ffc1-433c-8c3c-6eeca001cd71",
  start_time: "2026-12-20T10:00:00.000Z",
  end_time: "2026-12-20T13:00:00.000Z",
};

describe("isCreateReservationInput", () => {
  describe("valid input", () => {
    it("should accept valid reservation data", () => {
      expect(isCreateReservationInput(validReservation)).toBe(true);
    });

    it("should accept reservation with 30-minute start and end times", () => {
      const reservation = {
        ...validReservation,
        start_time: "2026-12-20T10:30:00.000Z",
        end_time: "2026-12-20T13:30:00.000Z",
      };

      expect(isCreateReservationInput(reservation)).toBe(true);
    });

    it("should accept reservation with minimum duration of 1 hour", () => {
      const reservation = {
        ...validReservation,
        end_time: "2026-12-20T11:00:00.000Z",
      };

      expect(isCreateReservationInput(reservation)).toBe(true);
    });

    it("should accept reservation with maximum duration of 6 hours", () => {
      const reservation = {
        ...validReservation,
        end_time: "2026-12-20T16:00:00.000Z",
      };

      expect(isCreateReservationInput(reservation)).toBe(true);
    });
  });

  describe("input validation", () => {
    it.each([null, undefined, "", 123, true, []])(
      "should reject invalid input: %s",
      (input) => {
        expect(isCreateReservationInput(input)).toBe(false);
      },
    );

    it("should reject input with missing charger_id", () => {
      const { charger_id, ...reservation } = validReservation;

      expect(isCreateReservationInput(reservation)).toBe(false);
    });

    it("should reject input with missing start_time", () => {
      const { start_time, ...reservation } = validReservation;

      expect(isCreateReservationInput(reservation)).toBe(false);
    });

    it("should reject input with missing end_time", () => {
      const { end_time, ...reservation } = validReservation;

      expect(isCreateReservationInput(reservation)).toBe(false);
    });

    it("should reject invalid charger UUID", () => {
      const reservation = {
        ...validReservation,
        charger_id: "invalid-uuid",
      };

      expect(isCreateReservationInput(reservation)).toBe(false);
    });

    it("should reject non-string date values", () => {
      const reservation = {
        ...validReservation,
        start_time: 123,
      };

      expect(isCreateReservationInput(reservation)).toBe(false);
    });
  });

  describe("date validation", () => {
    it("should reject invalid start date", () => {
      const reservation = {
        ...validReservation,
        start_time: "invalid-date",
      };

      expect(isCreateReservationInput(reservation)).toBe(false);
    });

    it("should reject invalid end date", () => {
      const reservation = {
        ...validReservation,
        end_time: "invalid-date",
      };

      expect(isCreateReservationInput(reservation)).toBe(false);
    });

    it("should reject when end time is before start time", () => {
      const reservation = {
        ...validReservation,
        start_time: "2026-12-20T13:00:00.000Z",
        end_time: "2026-12-20T10:00:00.000Z",
      };

      expect(isCreateReservationInput(reservation)).toBe(false);
    });

    it("should reject when start and end times are equal", () => {
      const reservation = {
        ...validReservation,
        end_time: validReservation.start_time,
      };

      expect(isCreateReservationInput(reservation)).toBe(false);
    });
  });

  describe("duration validation", () => {
    it.each([
      ["30 minutes", "2026-12-20T10:30:00.000Z"],
      ["90 minutes", "2026-12-20T11:30:00.000Z"],
      ["7 hours", "2026-12-20T17:00:00.000Z"],
    ])("should reject reservation duration of %s", (_, endTime) => {
      const reservation = {
        ...validReservation,
        end_time: endTime,
      };

      expect(isCreateReservationInput(reservation)).toBe(false);
    });
  });

  describe("30-minute time increments", () => {
    it("should reject start time with minutes other than 00 or 30", () => {
      const reservation = {
        ...validReservation,
        start_time: "2026-12-20T10:15:00.000Z",
        end_time: "2026-12-20T13:15:00.000Z",
      };

      expect(isCreateReservationInput(reservation)).toBe(false);
    });

    it("should reject end time with minutes other than 00 or 30", () => {
      const reservation = {
        ...validReservation,
        start_time: "2026-12-20T10:00:00.000Z",
        end_time: "2026-12-20T13:15:00.000Z",
      };

      expect(isCreateReservationInput(reservation)).toBe(false);
    });
  });
});
