import type { BestChargingWindowResult } from "../types/charging";

export async function getBestChargingWindow(
  from: string,
  to: string,
  duration: number,
  signal?: AbortSignal,
): Promise<BestChargingWindowResult | null> {
  const params = new URLSearchParams({
    from: `${from}T00:00:00.000Z`,
    to: `${to}T00:00:00.000Z`,
    duration: String(duration),
  });

  const response = await fetch(
    `/api/charging/best-window?${params.toString()}`,
    { signal },
  );

  if (!response.ok) {
    throw new Error("Unable to fetch best charging window");
  }

  return response.json();
}
