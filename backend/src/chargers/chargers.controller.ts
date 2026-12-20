import getAvailableChargers from "./chargers.service.js";
import type { IncomingMessage, ServerResponse } from "node:http";

export default async function getAvailableChargersController(
  req: IncomingMessage,
  res: ServerResponse,
) {
  if (req.url === undefined) {
    res.statusCode = 400;
    res.end();
    return;
  }

  try {
    const data = await getAvailableChargers();
    res.setHeader("Content-Type", "application/json");
    res.statusCode = 200;
    res.end(JSON.stringify(data));
  } catch {
    res.setHeader("Content-Type", "application/json");
    res.statusCode = 500;
    res.end(JSON.stringify({ message: "An error occurred" }));
  }
}
