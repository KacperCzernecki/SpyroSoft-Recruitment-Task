import type { IncomingMessage, ServerResponse } from "node:http";
import app from "../dist/app.js";

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  try {
    await app(req, res);
  } catch (error) {
    console.error("Unhandled function error:", error);

    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
    }

    if (!res.writableEnded) {
      res.end(JSON.stringify({ message: "Internal server error" }));
    }
  }
}
