import { pool } from "../src/db/client";
import { additionalSources } from "./additional-pricing-sources";

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const expectedDb = process.argv
    .find((arg) => arg.startsWith("--database="))
    ?.slice("--database=".length);

  const client = await pool.connect();

  try {
    await client.query(
      apply ? "BEGIN" : "BEGIN READ ONLY"
    );

    const { rows: dbRows } = await client.query(
      "SELECT current_database() AS name"
    );

    const database = dbRows[0].name;

    console.log("Connected database:", database);
    console.log("Mode:", apply ? "APPLY" : "DRY RUN");

    if (apply && (
      database !== "qa_postgres" ||
      expectedDb !== database
    )) {
      throw new Error(
        "Insertion is restricted to explicitly confirmed qa_postgres."
      );
    }

    if (apply) {
      await client.query(
        "LOCK TABLE pricing_source IN SHARE ROW EXCLUSIVE MODE"
      );
    }

    const summary: Array<{
      vendor: string;
      distributor: string;
      url: string;
      result: string;
    }> = [];

    for (const source of additionalSources) {
      const base = {
        vendor: source.vendorName,
        distributor: source.distributorName,
        url: source.sourceUrl,
      };

      const { rows: vendors } = await client.query(
        "SELECT vendor_id FROM vendor WHERE name = $1",
        [source.vendorName]
      );

      if (vendors.length !== 1) {
        throw new Error(
          "Vendor not found or ambiguous: " + source.vendorName
        );
      }

      const vendorId = vendors[0].vendor_id;

      const { rows: existing } = await client.query(
        `SELECT ps.source_id, ps.is_active,
                d.name AS distributor
           FROM pricing_source ps
           JOIN distributor d
             ON d.distributor_id = ps.distributor_id
          WHERE ps.vendor_id = $1
            AND btrim(ps.source_url) = $2`,
        [vendorId, source.sourceUrl]
      );

      if (existing.length > 0) {
        summary.push({
          ...base,
          result: "ALREADY EXISTS",
        });
        continue;
      }

      if (source.status !== "verified") {
        summary.push({
          ...base,
          result: "SKIPPED - " + source.status.toUpperCase(),
        });
        continue;
      }

      if (!apply) {
        summary.push({
          ...base,
          result: "WOULD INSERT INACTIVE",
        });
        continue;
      }

      await client.query(
        `INSERT INTO distributor (name)
         VALUES ($1)
         ON CONFLICT (name) DO NOTHING`,
        [source.distributorName]
      );

      const { rows: distributors } = await client.query(
        "SELECT distributor_id FROM distributor WHERE name = $1",
        [source.distributorName]
      );

      const distributorId = distributors[0].distributor_id;

      const { rowCount } = await client.query(
        `INSERT INTO pricing_source
           (vendor_id, distributor_id, source_url, is_active)
         VALUES ($1, $2, $3, FALSE)
         ON CONFLICT
           (vendor_id, distributor_id, source_url)
         DO NOTHING`,
        [vendorId, distributorId, source.sourceUrl]
      );

      summary.push({
        ...base,
        result: rowCount === 1
          ? "INSERTED INACTIVE"
          : "ALREADY EXISTS",
      });
    }

    await client.query(apply ? "COMMIT" : "ROLLBACK");

    console.log("\n===== SOURCE REGISTRATION SUMMARY =====");
    console.table(summary.map(({ url, ...rest }) => rest));

    console.log("\n===== TOTALS =====");
    console.log("Candidates:", summary.length);
    console.log(
      "Already exists:",
      summary.filter(r => r.result === "ALREADY EXISTS").length
    );
    for (const status of [
      "HOLD",
      "CONDITIONAL",
      "BACKUP",
      "PENDING_VERIFICATION"
    ]) {
      console.log(
        "Skipped " + status.toLowerCase() + ":",
        summary.filter(
          r => r.result === "SKIPPED - " + status
        ).length
      );
    }
    console.log(
      "Would insert:",
      summary.filter(r => r.result === "WOULD INSERT INACTIVE").length
    );
    console.log(
      "Inserted:",
      summary.filter(r => r.result === "INSERTED INACTIVE").length
    );

    console.log(
      apply
        ? "Registration completed. New sources remain inactive."
        : "DRY RUN COMPLETE. No database changes made."
    );

  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : String(error)
  );
  process.exitCode = 1;
});
