import { useEffect, useState } from "react";
import { BoltIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { getChargers } from "../services/chargerService";
import type { Charger } from "../types/charger";

export default function ChargingStations() {
  const [chargers, setChargers] = useState<Charger[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadChargers() {
      setLoading(true);
      setError(null);

      try {
        const data = await getChargers(controller.signal);
        setChargers(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError("Unable to load charging stations.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadChargers();

    return () => controller.abort();
  }, []);

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Charging Stations</h2>
        <p className="text-sm text-gray-500">
          Explore available charging stations.
        </p>
      </div>

      {loading && (
        <p className="rounded-xl bg-white p-5 text-gray-500">
          Loading charging stations...
        </p>
      )}

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
          {error}
        </p>
      )}

      {!loading && !error && chargers.length === 0 && (
        <p className="rounded-xl bg-white p-5 text-gray-500">
          No charging stations found.
        </p>
      )}

      {!loading && !error && chargers.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {chargers.map((charger) => (
            <article
              key={charger.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-green-100 p-3">
                  <BoltIcon className="h-6 w-6 text-green-700" />
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900">
                    {charger.name}
                  </h3>

                  <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
                    <MapPinIcon className="h-4 w-4 shrink-0" />
                    {charger.location}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-gray-100 pt-4">
                <p className="text-sm text-gray-500">Charging power</p>
                <p className="mt-1 text-3xl font-bold text-green-800">
                  {charger.power_kw} kW
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
