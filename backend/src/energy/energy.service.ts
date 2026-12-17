import getGenerationData from "./energy-api-client.js";
import type { Day, Energy, Interval } from "./energy.types.js";

export default async function getDailyEnergySummary(): Promise<Day[]> {
  const averageGenerationMix: Energy[] = [];
  const dateToday = new Date(Date.now());
  dateToday.setUTCHours(0, 0, 0, 0);
  const startDate = new Date(dateToday);
  const endDate = new Date(dateToday);
  endDate.setUTCDate(endDate.getUTCDate() + 3);
  const data = await getGenerationData(
    startDate.toISOString(),
    endDate.toISOString(),
  );

  const intervals = data.data.filter((interval) => {
    const intervalStart = new Date(interval.from).getTime();
    const intervalEnd = new Date(interval.to).getTime();

    return (
      intervalStart >= startDate.getTime() && intervalEnd <= endDate.getTime()
    );
  });

  const intervalMap = new Map<string, Interval[]>();

  intervals.forEach((interval) => {
    const intervalDay = new Date(interval.from).toISOString().slice(0, 10);
    const extistingIntervals = intervalMap.get(intervalDay);

    if (extistingIntervals) {
      extistingIntervals.push(interval);
    } else {
      intervalMap.set(intervalDay, [interval]);
    }
  });

  for (const [date, dayIntervals] of intervalMap) {
    const energySums = new Map<string, number>();

    for (const interval of dayIntervals) {
      for (const energy of interval.generationmix) {
        const current = energySums.get(energy.fuel) ?? 0;
        energySums.set(energy.fuel, current + energy.perc);
      }
    }

    for (const [fuel, sum] of energySums) {
      const avg = sum / dayIntervals.length;
      averageGenerationMix.push({ fuel, perc: sum });
    }
  }

  console.dir(intervalMap, { depth: null });
  return [];
}
