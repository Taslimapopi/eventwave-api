import { Pool } from "pg";
import config from "./env.js";

export const pool = new Pool({
  connectionString: config.database_url,
});

export const initDb = async () => {
  try {
    await pool.query("SELECT 1");
    console.log("database connected successfully");
  } catch (error: any) {
    console.log("database failed", error);
  }
};
