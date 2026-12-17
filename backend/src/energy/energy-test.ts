import getGenerationData from "./energy-api-client.js";
import getDailyEnergySummary from "./energy.service.js";

const result = await getDailyEnergySummary();

console.dir(result, { depth: null });
