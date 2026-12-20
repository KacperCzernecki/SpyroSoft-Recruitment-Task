import getGenerationData from "./energy-api-client.js";
import type { Day, Energy, Interval } from "./energy.types.js";

export default async function getDailyEnergySummary(
  startDate: Date,
  endDate: Date,
): Promise<Day[]> {
  const utcStart = new Date(startDate);
  const utcEnd = new Date(endDate);
  utcEnd.setUTCHours(0, 0, 0, 0);
  utcStart.setUTCHours(0, 0, 0, 0);
  const cleanSources = ["biomass", "nuclear", "hydro", "wind", "solar"];

  if (
    startDate.getTime() >= endDate.getTime() ||
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime())
  ) {
    throw new Error("Invalid dates");
  }
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  const numberOfDays = Math.max(
    1,
    Math.ceil((endDate.getTime() - utcStart.getTime()) / millisecondsPerDay),
  );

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
    const existingIntervals = intervalMap.get(intervalDay);

    if (existingIntervals) {
      existingIntervals.push(interval);
    } else {
      intervalMap.set(intervalDay, [interval]);
    }
  });

  const days: Day[] = [];
  for (let i = 0; i < numberOfDays; i++) {
    const currentDate = new Date(utcStart);
    currentDate.setUTCDate(currentDate.getUTCDate() + i);
    const dateKey = currentDate.toISOString().slice(0, 10);
    const dayIntervals = intervalMap.get(dateKey) ?? [];
    let cleanShareSum = 0;
    const averageGenerationMix: Energy[] = [];
    const energySums = new Map<string, number>();

    if (dayIntervals.length === 0) {
      days.push({
        date: dateKey,
        average_generation_mix: [],
        average_clean_share: null,
        available_intervals: 0,
        is_data_complete: false,
      });
      continue;
    }
    for (const interval of dayIntervals) {
      for (const energy of interval.generationmix) {
        const current = energySums.get(energy.fuel) ?? 0;
        if (cleanSources.includes(energy.fuel)) {
          cleanShareSum += energy.perc;
        }
        energySums.set(energy.fuel, current + energy.perc);
      }
    }
    const avgCleanShare = cleanShareSum / dayIntervals.length;
    for (const [fuel, sum] of energySums) {
      const avg = sum / dayIntervals.length;
      averageGenerationMix.push({ fuel, perc: Math.round(avg * 100) / 100 });
    }
    days.push({
      date: dateKey,
      average_generation_mix: averageGenerationMix,
      average_clean_share: Math.round(avgCleanShare * 100) / 100,
      available_intervals: dayIntervals.length,
      is_data_complete: dayIntervals.length === 48,
    });
  }

  return days;
}
