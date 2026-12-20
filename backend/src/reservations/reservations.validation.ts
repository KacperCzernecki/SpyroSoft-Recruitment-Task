import type { CreateReservationInput } from "./reservations.types.js";

export function isCreateReservationInput(
  input: unknown,
): input is CreateReservationInput {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (
    typeof input === "object" &&
    input !== null &&
    "charger_id" in input &&
    "start_time" in input &&
    "end_time" in input &&
    typeof input.charger_id === "string" &&
    typeof input.start_time === "string" &&
    typeof input.end_time === "string" &&
    uuidRegex.test(input.charger_id)
  ) {
    const endTime = new Date(input.end_time);
    const startTime = new Date(input.start_time);
    if (
      Number.isNaN(endTime.getTime()) ||
      Number.isNaN(startTime.getTime()) ||
      startTime.getUTCMinutes() % 30 !== 0 ||
      endTime.getUTCMinutes() % 30 !== 0 ||
      startTime.getUTCSeconds() !== 0 ||
      endTime.getUTCSeconds() !== 0 ||
      startTime.getUTCMilliseconds() !== 0 ||
      endTime.getUTCMilliseconds() !== 0
    ) {
      return false;
    }

    const timeDiff = endTime.getTime() - startTime.getTime();

    if (
      timeDiff < 3_600_000 ||
      timeDiff > 21_600_000 ||
      timeDiff % 3_600_000 !== 0
    ) {
      return false;
    }
    return true;
  }
  return false;
}
