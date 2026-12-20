import getChargingWindows from "./charging.service.js";
import type { IncomingMessage, ServerResponse } from "node:http";

export default async function getChargingWindowsController(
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
  const durationParam = url.searchParams.get("duration");

  if (!from || !to || durationParam === null) {
    res.statusCode = 400;
    res.end();
    return;
  }
  const dateFrom = new Date(from);
  const dateTo = new Date(to);
  const duration = Number(durationParam);
  if (
    Number.isNaN(dateFrom.getTime()) ||
    Number.isNaN(dateTo.getTime()) ||
    dateFrom.getTime() >= dateTo.getTime() ||
    duration > 6 ||
    duration < 1 ||
    Number.isNaN(duration) ||
    duration % 1 !== 0
  ) {
    res.statusCode = 400;
    res.end();
    return;
  }
  try {
    const data = await getChargingWindows(duration, dateFrom, dateTo);
    res.setHeader("Content-Type", "application/json");
    res.statusCode = 200;
    res.end(JSON.stringify(data));
  } catch {
    res.setHeader("Content-Type", "application/json");
    res.statusCode = 502;
    res.end(JSON.stringify({ message: "An error occurred" }));
  }
}
