// A throwaway PostgreSQL cluster, so no experiment touches an existing database.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const here = fileURLToPath(new URL(".", import.meta.url));

export function withCluster(work) {
  const port = "54917";
  const data = mkdtempSync(join(tmpdir(), "booking-race-"));
  const bin = (name) =>
    process.env.PG_BIN ? join(process.env.PG_BIN, name) : name;
  const run = (name, args, stdio = ["ignore", "pipe", "inherit"]) =>
    execFileSync(bin(name), args, { encoding: "utf8", stdio });
  const at = ["-h", "127.0.0.1", "-p", port, "-U", "postgres"];
  // prettier-ignore
  run("initdb", ["-D", data, "-U", "postgres", "-A", "trust", "-E", "UTF8", "--no-locale"]);
  // pg_ctl hands its output handles to the server, so they must not be pipes.
  // prettier-ignore
  run("pg_ctl", ["-D", data, "-w", "-l", join(data, "server.log"), "-o", `-p ${port} -c listen_addresses=127.0.0.1`, "start"], "ignore");
  try {
    return work({
      // prettier-ignore
      reset: () => run("psql", [...at, "-qX", "-v", "ON_ERROR_STOP=1", "-f", join(here, "schema.sql")]),
      sql: (query) =>
        // prettier-ignore
        run("psql", [...at, "-qAtX", "-v", "ON_ERROR_STOP=1", "-c", query]).trim(),
      bench: (file, args) =>
        // prettier-ignore
        run("pgbench", [...at, "-n", "-j", "4", ...args, "-f", join(here, file), "postgres"], ["ignore", "pipe", "ignore"]),
    });
  } finally {
    run("pg_ctl", ["-D", data, "-w", "-m", "immediate", "stop"], "ignore");
    rmSync(data, { recursive: true, force: true });
  }
}
