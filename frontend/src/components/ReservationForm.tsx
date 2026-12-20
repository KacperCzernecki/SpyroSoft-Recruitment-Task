import { useEffect, useState } from "react";
import { Temporal } from "@js-temporal/polyfill";
import {
  CalendarDaysIcon,
  ClockIcon,
  BoltIcon,
} from "@heroicons/react/24/outline";

import { getChargers } from "../services/chargerService";
import { createReservation } from "../services/reservationService";
import type { Charger } from "../types/charger";
import type { ReservationFormProps } from "../types/reservation";

function getTodayInLondon() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function londonTimeToISO(date: string, time: string) {
  const localDateTime = Temporal.PlainDateTime.from(`${date}T${time}:00`);

  return localDateTime
    .toZonedDateTime("Europe/London", {
      disambiguation: "reject",
    })
    .toInstant()
    .toString();
}

function isInvalidUKLocalTime(error: unknown): boolean {
  if (!(error instanceof RangeError)) {
    return false;
  }

  return true;
}

const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const hours = Math.floor(index / 2);
  const minutes = index % 2 === 0 ? "00" : "30";

  return `${String(hours).padStart(2, "0")}:${minutes}`;
});

export default function ReservationForm({
  onReservationCreated,
}: ReservationFormProps) {
  const [chargers, setChargers] = useState<Charger[]>([]);
  const [chargerId, setChargerId] = useState("");
  const [date, setDate] = useState(getTodayInLondon);
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("13:00");

  const [loadingChargers, setLoadingChargers] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function clearMessages() {
    setError(null);
    setSuccess(false);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadChargers() {
      try {
        const data = await getChargers(controller.signal);

        if (controller.signal.aborted) return;

        setChargers(data);

        if (data.length > 0) {
          setChargerId(data[0].id);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        if (!controller.signal.aborted) {
          setError("Unable to load charging stations. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingChargers(false);
        }
      }
    }

    void loadChargers();

    return () => controller.abort();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    clearMessages();

    if (!chargerId || !date || !startTime || !endTime) {
      setError("Please complete all fields.");
      return;
    }

    let start: string;
    let end: string;

    try {
      start = londonTimeToISO(date, startTime);
      end = londonTimeToISO(date, endTime);
    } catch (err) {
      if (isInvalidUKLocalTime(err)) {
        setError(
          "This time does not exist or is ambiguous due to the UK daylight saving time change. Please choose another time.",
        );
      } else {
        setError("Please enter a valid reservation date and time.");
      }
      return;
    }

    const duration =
      (Temporal.Instant.from(end).epochMilliseconds -
        Temporal.Instant.from(start).epochMilliseconds) /
      3_600_000;

    if (!Number.isInteger(duration) || duration < 1 || duration > 6) {
      setError("Reservation must last between 1 and 6 whole hours.");
      return;
    }

    try {
      setSubmitting(true);

      await createReservation({
        charger_id: chargerId,
        start_time: start,
        end_time: end,
      });

      onReservationCreated();

      setSuccess(true);
      setStartTime("10:00");
      setEndTime("13:00");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create reservation. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Create Reservation</h2>
        <p className="text-sm text-gray-500">
          Reserve a charging station for your vehicle.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        <div className="space-y-2">
          <label
            htmlFor="charger"
            className="flex items-center gap-2 text-sm font-medium text-gray-700"
          >
            <BoltIcon className="h-5 w-5" />
            Charging station
          </label>

          <select
            id="charger"
            value={chargerId}
            onChange={(event) => {
              setChargerId(event.target.value);
              clearMessages();
            }}
            disabled={loadingChargers || chargers.length === 0}
            required
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 focus:border-green-600 focus:outline-none"
          >
            <option value="" disabled>
              Select a charging station
            </option>

            {chargers.map((charger) => (
              <option key={charger.id} value={charger.id}>
                {charger.name} — {charger.location} ({charger.power_kw} kW)
              </option>
            ))}
          </select>

          {!loadingChargers && chargers.length === 0 && !error && (
            <p className="text-sm text-amber-700">
              No charging stations are currently available.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="reservation-date"
            className="flex items-center gap-2 text-sm font-medium text-gray-700"
          >
            <CalendarDaysIcon className="h-5 w-5" />
            Reservation date (UK time)
          </label>

          <input
            id="reservation-date"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              clearMessages();
            }}
            required
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-green-600 focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="start-time"
              className="flex items-center gap-2 text-sm font-medium text-gray-700"
            >
              <ClockIcon className="h-5 w-5" />
              Start time
            </label>

            <select
              id="start-time"
              value={startTime}
              onChange={(event) => {
                setStartTime(event.target.value);
                clearMessages();
              }}
              required
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 focus:border-green-600 focus:outline-none"
            >
              {TIME_OPTIONS.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="end-time"
              className="flex items-center gap-2 text-sm font-medium text-gray-700"
            >
              <ClockIcon className="h-5 w-5" />
              End time
            </label>

            <select
              id="end-time"
              value={endTime}
              onChange={(event) => {
                setEndTime(event.target.value);
                clearMessages();
              }}
              required
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 focus:border-green-600 focus:outline-none"
            >
              {TIME_OPTIONS.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Reservations must last between 1 and 6 whole hours. All times are
          interpreted as UK local time (GMT/BST).
        </p>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
          >
            Reservation created successfully!
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || loadingChargers || chargers.length === 0}
          className="w-full rounded-lg bg-green-700 px-5 py-3 font-semibold text-white transition-colors hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Creating reservation..." : "Reserve charging station"}
        </button>
      </form>
    </section>
  );
}
