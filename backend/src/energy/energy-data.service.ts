import getGenerationData from "./energy-api-client.js";
import type { Interval } from "./energy.types.js";

export default async function getAvailableIntervals(
  startDate: Date,
  endDate: Date,
): Promise<Interval[]> {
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
  return intervals;
}
