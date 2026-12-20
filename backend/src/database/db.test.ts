import { dbpool } from "./db.js";

try {
  const query = await dbpool.query("SELECT version()");
  console.log(query.rows);
} catch (error) {
  console.error(error);
} finally {
  dbpool.end();
}
