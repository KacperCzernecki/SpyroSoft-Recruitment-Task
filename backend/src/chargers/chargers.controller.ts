import getAvailableChargers from "./chargers.service.js";
import type { IncomingMessage, ServerResponse } from "node:http";

export default async function getAvailableChargersController(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  res.setHeader("Content-Type", "application/json");
  try {
    const data = await getAvailableChargers();
    res.statusCode = 200;
    res.end(JSON.stringify(data));
  } catch {
    res.statusCode = 500;
    res.end(JSON.stringify({ message: "An error occurred" }));
  }
}
