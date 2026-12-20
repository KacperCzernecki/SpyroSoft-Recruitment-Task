import { useEffect, useState } from "react";
import {
  CalendarDaysIcon,
  ClockIcon,
  TrashIcon,
  ListBulletIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";

import type { Reservation } from "../types/reservation";
import type { Charger } from "../types/charger";

import {
  getReservations,
  deleteReservation,
} from "../services/reservationService";
import { getChargers } from "../services/chargerService";

type View = "list" | "calendar";

function getWeekDays(offset: number): Date[] {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date());

  const getPart = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);

  const monday = new Date(
    Date.UTC(getPart("year"), getPart("month") - 1, getPart("day")),
  );

  const day = monday.getUTCDay();

  monday.setUTCDate(
    monday.getUTCDate() - (day === 0 ? 6 : day - 1) + offset * 7,
  );

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setUTCDate(monday.getUTCDate() + index);
    return date;
  });
}

function isSameDay(first: Date, second: Date): boolean {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    timeZone: "Europe/London",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MyReservations() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [chargers, setChargers] = useState<Charger[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [view, setView] = useState<View>("list");
  const [weekOffset, setWeekOffset] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function fetchData() {
      try {
        const [reservationData, chargerData] = await Promise.all([
          getReservations(controller.signal),
          getChargers(controller.signal),
        ]);

        if (!active) return;

        setReservations(reservationData);
        setChargers(chargerData);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        if (active) {
          setError("Unable to load reservations.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchData();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  async function handleDelete(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this reservation?",
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

      await deleteReservation(id);

      setReservations((current) =>
        current.filter((reservation) => reservation.id !== id),
      );
    } catch {
      setError("Unable to cancel reservation.");
    } finally {
      setDeletingId(null);
    }
  }

  const weekDays = getWeekDays(weekOffset);

  if (loading) {
    return <p className="text-gray-500">Loading reservations...</p>;
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My reservations</h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage your charging reservations.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setView("list")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              view === "list"
                ? "bg-green-700 text-white"
                : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            <ListBulletIcon className="h-5 w-5" />
            List
          </button>

          <button
            type="button"
            onClick={() => setView("calendar")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              view === "calendar"
                ? "bg-green-700 text-white"
                : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            <CalendarDaysIcon className="h-5 w-5" />
            Calendar
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      {view === "list" ? (
        reservations.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center">
            <CalendarDaysIcon className="mx-auto h-10 w-10 text-gray-400" />
            <p className="mt-3 font-medium text-gray-700">
              No reservations yet
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Your reservations will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reservations.map((reservation) => {
              const charger = chargers.find(
                (item) => item.id === reservation.charger_id,
              );

              const start = new Date(reservation.start_time);
              const end = new Date(reservation.end_time);

              const duration = (end.getTime() - start.getTime()) / 3_600_000;

              return (
                <article
                  key={reservation.id}
                  className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {charger?.name ?? "Unknown charger"}
                      </h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {charger?.location ?? "Unknown location"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(reservation.id)}
                      disabled={deletingId === reservation.id}
                      className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      aria-label="Cancel reservation"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="mt-5 space-y-2 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <CalendarDaysIcon className="h-5 w-5" />
                      {formatDate(start)}
                    </div>

                    <div className="flex items-center gap-2">
                      <ClockIcon className="h-5 w-5" />
                      {formatTime(start)} – {formatTime(end)}
                    </div>

                    <p className="font-medium text-gray-700">
                      Duration: {duration} {duration === 1 ? "hour" : "hours"}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setWeekOffset((current) => current - 1)}
              className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm hover:bg-gray-50"
            >
              <ChevronLeftIcon className="h-4 w-4" />
              Previous
            </button>

            <p className="text-center text-sm font-semibold text-gray-800">
              {formatDate(weekDays[0])} – {formatDate(weekDays[6])}
            </p>

            <button
              type="button"
              onClick={() => setWeekOffset((current) => current + 1)}
              className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm hover:bg-gray-50"
            >
              Next
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {weekDays.map((day) => {
              const dayReservations = reservations.filter((reservation) =>
                isSameDay(new Date(reservation.start_time), day),
              );

              return (
                <div
                  key={day.toISOString()}
                  className="min-h-40 rounded-xl border border-gray-200 bg-white p-3"
                >
                  <p className="mb-3 text-sm font-semibold text-gray-800">
                    {day.toLocaleDateString("en-GB", {
                      timeZone: "Europe/London",
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </p>

                  <div className="space-y-2">
                    {dayReservations.map((reservation) => {
                      const charger = chargers.find(
                        (item) => item.id === reservation.charger_id,
                      );

                      const start = new Date(reservation.start_time);
                      const end = new Date(reservation.end_time);

                      return (
                        <article
                          key={reservation.id}
                          className="rounded-lg bg-green-50 p-2 text-xs"
                        >
                          <p className="font-semibold text-green-800">
                            {formatTime(start)} – {formatTime(end)}
                          </p>

                          <p className="mt-1 text-gray-600">
                            {charger?.name ?? "Unknown charger"}
                          </p>

                          <button
                            type="button"
                            onClick={() => handleDelete(reservation.id)}
                            disabled={deletingId === reservation.id}
                            className="mt-2 text-red-600 hover:underline disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </article>
                      );
                    })}

                    {dayReservations.length === 0 && (
                      <p className="text-xs text-gray-400">No reservations</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
