import { useEffect, useState } from "react";
import { getEnergyMix } from "../services/energyService";
import type { EnergyDay, EnergyMixProps } from "../types/energy";

const FUEL_COLORS: Record<string, string> = {
  biomass: "bg-lime-500",
  nuclear: "bg-blue-500",
  hydro: "bg-cyan-500",
  wind: "bg-emerald-500",
  solar: "bg-yellow-400",
  gas: "bg-orange-500",
  coal: "bg-gray-700",
  imports: "bg-purple-500",
  other: "bg-gray-400",
};

const FUEL_LABELS: Record<string, string> = {
  biomass: "Biomass",
  nuclear: "Nuclear",
  hydro: "Hydro",
  wind: "Wind",
  solar: "Solar",
  gas: "Gas",
  coal: "Coal",
  imports: "Imports",
  other: "Other",
};

function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00.000Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00.000Z`));
}

export default function EnergyMix({
  referenceDate,
  onReferenceDateChange,
}: EnergyMixProps) {
  const [energyDays, setEnergyDays] = useState<EnergyDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadEnergy() {
      setLoading(true);
      setError(null);

      try {
        const result = await getEnergyMix(
          referenceDate,
          addDays(referenceDate, 3),
          controller.signal,
        );

        setEnergyDays(result);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError("Unable to load energy data. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadEnergy();

    return () => controller.abort();
  }, [referenceDate]);

  const availableDays = energyDays.filter(
    (day) => day.average_clean_share !== null,
  );

  const cleanestShare =
    availableDays.length > 0
      ? Math.max(...availableDays.map((day) => day.average_clean_share!))
      : null;

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Energy Mix</h2>
          <p className="text-sm text-gray-500">
            Discover when electricity is the cleanest.
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="reference-date"
            className="text-sm font-medium text-gray-700"
          >
            Select reference date
          </label>
          <input
            id="reference-date"
            type="date"
            value={referenceDate}
            onChange={(event) => onReferenceDateChange(event.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
          />
        </div>
      </div>

      {loading && (
        <p className="rounded-xl bg-white p-5 text-gray-500">
          Loading energy data...
        </p>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && energyDays.length === 0 && (
        <p className="rounded-xl bg-white p-5 text-gray-500">
          No energy data available for the selected dates.
        </p>
      )}

      {!loading && !error && (
        <div className="grid gap-4 md:grid-cols-3">
          {energyDays.map((day, index) => {
            const isCleanest =
              day.average_clean_share !== null &&
              day.average_clean_share === cleanestShare;

            return (
              <article
                key={day.date}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">
                      {index === 0
                        ? "Selected day"
                        : index === 1
                          ? "Next day"
                          : "Day after next"}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {formatDate(day.date)}
                    </p>
                  </div>

                  {isCleanest && (
                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                      Cleanest
                    </span>
                  )}
                </div>

                <p className="mt-4 text-4xl font-bold text-green-800">
                  {day.average_clean_share === null
                    ? "N/A"
                    : `${day.average_clean_share.toFixed(1)}%`}
                </p>

                <p className="text-sm text-gray-500">Clean energy share</p>

                <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-gray-100">
                  {day.average_generation_mix.map((source) => (
                    <div
                      key={source.fuel}
                      className={FUEL_COLORS[source.fuel] ?? "bg-gray-300"}
                      style={{ width: `${source.perc}%` }}
                      title={`${source.fuel}: ${source.perc}%`}
                    />
                  ))}
                </div>

                <div className="mt-4 space-y-2">
                  {day.average_generation_mix.map((source) => (
                    <div
                      key={source.fuel}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="flex items-center gap-2 text-gray-600">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            FUEL_COLORS[source.fuel] ?? "bg-gray-300"
                          }`}
                        />
                        {FUEL_LABELS[source.fuel] ?? source.fuel}
                      </span>
                      <span className="font-medium">
                        {source.perc.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-t border-gray-100 pt-3">
                  <p className="text-xs text-gray-500">
                    {day.available_intervals}/48 intervals available
                  </p>

                  {!day.is_data_complete && (
                    <p className="mt-1 text-xs font-medium text-amber-600">
                      Incomplete data for this day
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
