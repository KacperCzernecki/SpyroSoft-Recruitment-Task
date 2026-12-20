import { createServer } from "node:http";
import getDailyEnergySummaryController from "./energy/energy.controller.js";
import getChargingWindowsController from "./charging/charging.controller.js";
import getAvailableChargersController from "./chargers/chargers.controller.js";

const server = createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  const url = new URL(req.url ?? "/", "http://localhost");

  if (url.pathname === "/api/energy/mix" && req.method === "GET") {
    await getDailyEnergySummaryController(req, res);
  } else if (
    url.pathname === "/api/charging/best-window" &&
    req.method === "GET"
  ) {
    await getChargingWindowsController(req, res);
  } else if (url.pathname === "/api/chargers" && req.method === "GET") {
    await getAvailableChargersController(req, res);
  } else {
    res.statusCode = 404;
    res.end(JSON.stringify({ message: "Not yet here" }));
  }
});

const PORT = 3000;

server.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
