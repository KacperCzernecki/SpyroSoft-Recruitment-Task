import type { IncomingMessage, ServerResponse } from "node:http";

import getDailyEnergySummaryController from "./energy/energy.controller.js";
import getChargingWindowsController from "./charging/charging.controller.js";
import getAvailableChargersController from "./chargers/chargers.controller.js";

import {
  getAvailableReservationsController,
  createReservationController,
  deleteReservationController,
} from "./reservations/reservations.controller.js";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function app(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  res.setHeader("Content-Type", "application/json");

  const url = new URL(req.url ?? "/", "http://localhost");
  const pathParts = url.pathname.split("/");

  if (url.pathname === "/api/energy/mix" && req.method === "GET") {
    await getDailyEnergySummaryController(req, res);
  } else if (
    url.pathname === "/api/charging/best-window" &&
    req.method === "GET"
  ) {
    await getChargingWindowsController(req, res);
  } else if (url.pathname === "/api/chargers" && req.method === "GET") {
    await getAvailableChargersController(req, res);
  } else if (url.pathname === "/api/reservations" && req.method === "GET") {
    await getAvailableReservationsController(req, res);
  } else if (url.pathname === "/api/reservations" && req.method === "POST") {
    await createReservationController(req, res);
  } else if (
    pathParts.length === 4 &&
    pathParts[1] === "api" &&
    pathParts[2] === "reservations" &&
    uuidRegex.test(pathParts[3] ?? "") &&
    req.method === "DELETE"
  ) {
    await deleteReservationController(req, res);
  } else if (
    url.pathname === "/api/energy/mix" ||
    url.pathname === "/api/charging/best-window" ||
    url.pathname === "/api/chargers" ||
    url.pathname === "/api/reservations" ||
    (pathParts.length === 4 &&
      pathParts[1] === "api" &&
      pathParts[2] === "reservations" &&
      uuidRegex.test(pathParts[3] ?? ""))
  ) {
    let allowedMethods = "";

    if (
      url.pathname === "/api/energy/mix" ||
      url.pathname === "/api/charging/best-window" ||
      url.pathname === "/api/chargers"
    ) {
      allowedMethods = "GET";
    } else if (url.pathname === "/api/reservations") {
      allowedMethods = "GET, POST";
    } else {
      allowedMethods = "DELETE";
    }

    res.statusCode = 405;
    res.setHeader("Allow", allowedMethods);
    res.end(JSON.stringify({ message: "Method not allowed" }));
  } else {
    res.statusCode = 404;
    res.end(JSON.stringify({ message: "Not yet here" }));
  }
}
