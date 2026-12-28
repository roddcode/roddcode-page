// Races 20 PostgreSQL connections for 200 slots with three ways of booking.
//   PG_BIN=/usr/lib/postgresql/17/bin node experiments/booking-race/run.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { here, withCluster } from "./cluster.mjs";

const CLIENTS = 20;
const EACH = 100;
const strategies = [
  ["check-then-insert", "booking_open"],
  ["lock-conversation", "booking_open"],
  ["exclusion-constraint", "booking_guarded"],
];

const report = withCluster(({ reset, sql, bench }) => ({
  postgres: sql("SHOW server_version"),
  connections: CLIENTS,
  attempts: CLIENTS * EACH,
  slots: 200,
  results: strategies.map(([name, table]) => {
    reset();
    bench(`${name}.sql`, [
      "-c",
      String(CLIENTS),
      "-t",
      String(EACH),
      "-D",
      "gap=2",
    ]);
    const saved = Number(sql(`SELECT count(*) FROM ${table}`));
    const twice = sql(
      `SELECT extract(epoch FROM lower(during) - '2026-01-01'::timestamptz)::int / 3600 FROM ${table} GROUP BY during HAVING count(*) > 1 ORDER BY 1`,
    );
    // Slot numbers, from 1 to 200, that ended with more than one patient.
    return { name, saved, twice: twice ? twice.split("\n").map(Number) : [] };
  }),
}));
writeFileSync(
  join(here, "result.json"),
  `${JSON.stringify(report, null, 2)}\n`,
);
console.log(JSON.stringify(report, null, 2));
