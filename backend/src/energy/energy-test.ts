import getGenerationData from "./energy-api-client.js";
import getDailyEnergySummary from "./energy.service.js";
import getAvailableIntervals from "./energy-data.service.js";
import getChargingWindows from "../charging/charging.service.js";

const dateRange = {
  start: new Date("2018-05-20"),
  end: new Date("2018-05-23"),
};
const charging = getChargingWindows(2, dateRange.start, dateRange.end);
const result = await getDailyEnergySummary(dateRange.start, dateRange.end);
const intervals = await getAvailableIntervals(dateRange.start, dateRange.end);

console.dir(intervals, { depth: null });
