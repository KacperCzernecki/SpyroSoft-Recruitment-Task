import type {
  Reservation,
  CreateReservationPayload,
} from "../types/reservation";

export async function createReservation(
  payload: CreateReservationPayload,
): Promise<Reservation> {
  const response = await fetch("/api/reservations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error ?? "Unable to create reservation.");
  }

  return response.json();
}

export async function getReservations(
  signal?: AbortSignal,
): Promise<Reservation[]> {
  const response = await fetch("/api/reservations", { signal });

  if (!response.ok) {
    const data = await response.json().catch(() => null);

    if (response.status === 409) {
      throw new Error(
        "This charger is already reserved during the selected time.",
      );
    }

    throw new Error(
      data?.message ?? data?.error ?? "Unable to create reservation.",
    );
  }

  return response.json();
}

export async function deleteReservation(id: string): Promise<void> {
  const response = await fetch(`/api/reservations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);

    throw new Error(
      data?.message ?? data?.error ?? "Unable to cancel reservation.",
    );
  }
}
