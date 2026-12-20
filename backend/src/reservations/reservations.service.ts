import type {
  Reservation,
  CreateReservationInput,
} from "./reservations.types.js";
import { dbpool } from "../database/db.js";

export async function getAvailableReservations(
  clientId: string,
): Promise<Reservation[]> {
  const query = await dbpool.query<Reservation>(
    "SELECT * FROM reservations WHERE client_id = $1",
    [clientId],
  );
  return query.rows;
}

export async function createReservation(
  reservationInput: CreateReservationInput,
  clientId: string,
): Promise<Reservation> {
  const query = await dbpool.query<Reservation>(
    "INSERT INTO reservations (charger_id, client_id, start_time, end_time) VALUES ($1, $2, $3, $4) RETURNING *",
    [
      reservationInput.charger_id,
      clientId,
      reservationInput.start_time,
      reservationInput.end_time,
    ],
  );
  const reservation = query.rows[0];
  if (query.rows.length === 0 || reservation === undefined) {
    throw new Error("An error occurred during reservation");
  }
  return reservation;
}

export async function deleteReservation(
  clientId: string,
  reservationId: string,
): Promise<Reservation | null> {
  const query = await dbpool.query<Reservation>(
    "DELETE FROM reservations WHERE client_id = $1 AND id = $2 RETURNING *",
    [clientId, reservationId],
  );
  if (!query.rows[0]) {
    return null;
  }
  return query.rows[0];
}
