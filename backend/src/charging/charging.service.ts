import getAvailableIntervals from "../energy/energy-data.service.js";
import type { ChargingWindow } from "./charging.types.js";

export default async function getChargingWindows(
  duration: number,
  startDate: Date,
  endDate: Date,
): Promise<ChargingWindow | null> {
  if (
    duration < 1 ||
    duration > 6 ||
    duration % 1 !== 0 ||
    !Number.isFinite(duration)
  ) {
    throw new RangeError("Duration must be an integer between 1 and 6.");
  }

  const intervals = duration * 2;
  const data = await getAvailableIntervals(startDate, endDate);
  const cleanSources = ["biomass", "nuclear", "hydro", "wind", "solar"];
  let bestWindow: ChargingWindow | null = null;

  data.sort((a, b) => new Date(a.from).getTime() - new Date(b.from).getTime());

  for (let i = 0; i <= data.length - intervals; i++) {
    const window = data.slice(i, i + intervals);
    let isContinuous = true;
    let cleanShareSum = 0;
    for (let j = 0; j < window.length - 1; j++) {
      const current = window[j];
      const next = window[j + 1];
      if (!current || !next || current.to !== next.from) {
        isContinuous = false;
        break;
      }
    }
    if (!isContinuous) {
      continue;
    }
    for (let k = 0; k < window.length; k++) {
      const interval = window[k];
      if (!interval) {
        isContinuous = false;
        break;
      }
      for (let l = 0; l < interval.generationmix.length; l++) {
        const energy = interval.generationmix[l];
        if (!energy) continue;

        if (cleanSources.includes(energy.fuel)) {
          cleanShareSum += energy.perc;
        }
      }
    }
    if (!isContinuous) {
      continue;
    }

    const avgCleanShare = cleanShareSum / window.length;

    if (bestWindow === null || avgCleanShare > bestWindow.average_clean_share) {
      const firstInterval = data[i];
      const lastInterval = data[i + intervals - 1];

      if (!firstInterval || !lastInterval) continue;
      bestWindow = {
        from: firstInterval.from,
        to: lastInterval.to,
        average_clean_share: Math.round(avgCleanShare * 100) / 100,
        duration: duration,
      };
    }
  }
  return bestWindow;
}
