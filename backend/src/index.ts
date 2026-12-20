import { createServer } from "node:http";
import getDailyEnergySummaryController from "./energy/energy.controller.js";

const server = createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  const url = new URL(req.url ?? "/", "http://localhost");

  if (url.pathname === "/api/energy/mix" && req.method === "GET") {
    await getDailyEnergySummaryController(req, res);
  } else {
    res.statusCode = 404;
    res.end(JSON.stringify({ message: "Not yet here" }));
  }
});

const PORT = 3000;

server.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
