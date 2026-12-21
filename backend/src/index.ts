import "dotenv/config";
import { createServer } from "node:http";
import app from "./app.js";

const server = createServer(async (req, res) => {
  try {
    await app(req, res);
  } catch (error) {
    console.error("Unhandled server error:", error);

    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
    }

    if (!res.writableEnded) {
      res.end(JSON.stringify({ message: "Internal server error" }));
    }
  }
});

const PORT = Number(process.env.PORT) || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is running on port ${PORT}`);
});
