import type { Charger } from "../types/charger";

export async function getChargers(signal?: AbortSignal): Promise<Charger[]> {
  const response = await fetch("/api/chargers", { signal });

  if (!response.ok) {
    throw new Error("Unable to fetch charging stations");
  }

  return response.json();
}
