import type { IncomingMessage, ServerResponse } from "node:http";
import getDailyEnergySummary from "./energy.service.js";

export default async function getDailyEnergySummaryController(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (req.url === undefined) {
    res.statusCode = 400;
    res.end();
    return;
  }
  const url = new URL(req.url, "http://localhost");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");

  if (!from || !to) {
    res.statusCode = 400;
    res.end();
    return;
  }
  const dateFrom = new Date(from);
  const dateTo = new Date(to);

  if (Number.isNaN(dateFrom.getTime()) || Number.isNaN(dateTo.getTime())) {
    res.statusCode = 400;
    res.end();
    return;
  }
  if (dateFrom.getTime() >= dateTo.getTime()) {
    res.statusCode = 400;
    res.end();
    return;
  }
  try {
    const data = await getDailyEnergySummary(dateFrom, dateTo);
    res.setHeader("Content-Type", "application/json");
    res.statusCode = 200;
    res.end(JSON.stringify(data));
  } catch {
    res.setHeader("Content-Type", "application/json");
    res.statusCode = 502;
    res.end(JSON.stringify({ message: "An error occurred" }));
  }
}
