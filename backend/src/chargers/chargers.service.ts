import type { Charger } from "./chargers.types.js";
import { dbpool } from "../database/db.js";

export default async function getAvailableChargers(): Promise<Charger[]> {
  const query = await dbpool.query<Charger>("SELECT * FROM Chargers");
  return query.rows;
}
