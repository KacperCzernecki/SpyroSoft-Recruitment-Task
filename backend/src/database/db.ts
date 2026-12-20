import "dotenv/config";
import { Pool } from "pg";

const dbUrl = process.env.DATABASE_URL;
if (dbUrl === undefined) {
  throw new Error("Wrong database connection string");
}
export const dbpool = new Pool({
  connectionString: dbUrl,
});
