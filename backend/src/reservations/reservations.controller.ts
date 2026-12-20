import type { IncomingMessage, ServerResponse } from "node:http";
import { getOrCreateClientId } from "./client-cookie.js";
import { isCreateReservationInput } from "./reservations.validation.js";
import {
  getAvailableReservations,
  createReservation,
  deleteReservation,
} from "./reservations.service.js";

export async function getAvailableReservationsController(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const clientId = getOrCreateClientId(req, res);
  res.setHeader("Content-Type", "application/json");
  try {
    const reservations = await getAvailableReservations(clientId);
    res.statusCode = 200;
    res.end(JSON.stringify(reservations));
  } catch {
    res.statusCode = 500;
    res.end(JSON.stringify({ message: "An error occurred" }));
  }
}

export async function createReservationController(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const buffers: Buffer[] = [];
  res.setHeader("Content-Type", "application/json");
  try {
    let totalSize = 0;
    for await (const chunk of req) {
      totalSize += chunk.length;
      if (totalSize > 1024 * 1024) {
        res.statusCode = 413;
        res.end(JSON.stringify({ message: "Payload too large" }));
        return;
      }
      buffers.push(chunk);
    }
  } catch {
    res.statusCode = 400;
    res.end(
      JSON.stringify({
        message: "An error occurred while reading request body.",
      }),
    );
    return;
  }
  try {
    const parsedBody: unknown = JSON.parse(
      Buffer.concat(buffers).toString("utf-8"),
    );
    const isValid = isCreateReservationInput(parsedBody);
    if (!isValid) {
      res.statusCode = 400;
      res.end();
      return;
    }
    try {
      const clientId = getOrCreateClientId(req, res);
      const reservation = await createReservation(parsedBody, clientId);
      res.statusCode = 201;
      res.end(JSON.stringify(reservation));
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "23P01"
      ) {
        res.statusCode = 409;
        res.end(
          JSON.stringify({
            message:
              "This charging station is already reserved for this period.",
          }),
        );
        return;
      } else if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "23503"
      ) {
        res.statusCode = 404;
        res.end(
          JSON.stringify({
            message: "This charging station doesn't exist",
          }),
        );
        return;
      }
      res.statusCode = 500;
      res.end(
        JSON.stringify({
          message: "An internal server error occurred.",
        }),
      );
    }
  } catch {
    res.statusCode = 400;
    res.end(
      JSON.stringify({
        message: "An error occurred while trying to parse body",
      }),
    );
  }
}

export async function deleteReservationController(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  res.setHeader("Content-Type", "application/json");
  const url = new URL(req.url ?? "/", "http://localhost");
  const id = url.pathname.split("/")[3];
  if (!id) {
    res.statusCode = 404;
    res.end(JSON.stringify({ message: "Error: Id doesn't exist" }));
    return;
  }
  const clientId = getOrCreateClientId(req, res);
  try {
    const removedReservation = await deleteReservation(clientId, id);
    if (removedReservation === null) {
      res.statusCode = 404;
      res.end(JSON.stringify({ message: "Error: Id doesn't exist" }));
      return;
    }
    res.statusCode = 200;
    res.end(JSON.stringify(removedReservation));
  } catch {
    res.statusCode = 500;
    res.end(JSON.stringify({ message: "Internal server error" }));
  }
}
