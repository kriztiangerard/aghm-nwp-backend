import "dotenv/config";
import fs from "fs";
import path from "path";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not configured.");
}

export const pool = new Pool({
  connectionString: databaseUrl,
  ssl:
    process.env.DB_SSL === "true"
      ? {
          // Verify the RDS certificate, as the engine does.
          ca: fs.readFileSync(path.resolve(__dirname, "../../global-bundle.pem"), "utf8"),
          rejectUnauthorized: true,
        }
      : undefined,
});