import { useEffect, useState } from "react";
import { getBestChargingWindow } from "../services/chargingServices";
import type { BestChargingWindowResult } from "../types/charging";

type Props = {
  referenceDate: string;
};

function formatTime(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(date));
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(date));
}

export default function BestChargingWindow({ referenceDate }: Props) {
  const [duration, setDuration] = useState(3);
  const [result, setResult] = useState<BestChargingWindowResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadWindow() {
      setLoading(true);
      setError(null);
      setResult(null);

      const endDate = new Date(`${referenceDate}T00:00:00.000Z`);
      endDate.setUTCDate(endDate.getUTCDate() + 3);
      const to = endDate.toISOString().slice(0, 10);

      try {
        const data = await getBestChargingWindow(
          referenceDate,
          to,
          duration,
          controller.signal,
        );

        setResult(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError("Unable to find the best charging window.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadWindow();

    return () => controller.abort();
  }, [referenceDate, duration]);

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Best Charging Window - {referenceDate}
        </h2>
        <p className="text-sm text-gray-500">
          Find the cleanest time to charge your electric vehicle.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="charging-duration"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Charging duration
        </label>

        <select
          id="charging-duration"
          value={duration}
          onChange={(event) => setDuration(Number(event.target.value))}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 sm:w-48"
        >
          {[1, 2, 3, 4, 5, 6].map((hours) => (
            <option key={hours} value={hours}>
              {hours} {hours === 1 ? "hour" : "hours"}
            </option>
          ))}
        </select>

        <div className="mt-6 border-t border-gray-100 pt-5">
          {loading && <p className="text-gray-500">Finding the best time...</p>}

          {error && <p className="text-sm text-red-600">{error}</p>}

          {!loading && !error && !result && (
            <p className="text-gray-500">
              No suitable charging window found for this period.
            </p>
          )}

          {!loading && !error && result && (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">
                  Average clean energy share
                </p>
                <p className="text-4xl font-bold text-green-800">
                  {result.average_clean_share.toFixed(1)}%
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-green-50 p-4">
                  <p className="text-sm text-gray-500">Start</p>
                  <p className="text-xl font-semibold text-gray-900">
                    {formatTime(result.from)}
                  </p>
                  <p className="text-sm text-gray-500">
                    {formatDate(result.from)}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-sm text-gray-500">End</p>
                  <p className="text-xl font-semibold text-gray-900">
                    {formatTime(result.to)}
                  </p>
                  <p className="text-sm text-gray-500">
                    {formatDate(result.to)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
