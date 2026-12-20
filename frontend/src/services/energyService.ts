import type { EnergyDay } from "../types/energy";

export async function getEnergyMix(
  from: string,
  to: string,
  signal?: AbortSignal,
): Promise<EnergyDay[]> {
  const params = new URLSearchParams({
    from: `${from}T00:00:00.000Z`,
    to: `${to}T00:00:00.000Z`,
  });

  const response = await fetch(`/api/energy/mix?${params}`, {
    signal,
  });

  if (!response.ok) {
    if (response.status >= 500) {
      throw new Error(
        "Energy data is temporarily unavailable. Please try again later.",
      );
    }

    throw new Error(
      "Unable to retrieve energy data. Please check your selected dates.",
    );
  }

  return response.json() as Promise<EnergyDay[]>;
}
