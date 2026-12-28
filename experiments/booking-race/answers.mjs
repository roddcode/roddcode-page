// Three follow-up questions, each answered with the median of five rounds:
// does the pause between asking and saving matter, does the number of people
// deciding at once, and what does each way of preventing the damage cost.
//   PG_BIN=/usr/lib/postgresql/17/bin node experiments/booking-race/answers.mjs
// Add `gaps`, `crowds` or `strategies` to repeat a single question.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { here, withCluster } from "./cluster.mjs";

const CLIENTS = 20,
  EACH = 100,
  ROUNDS = 5;
const GAPS = [0, 20, 50, 100, 200, 400];
const CROWDS = [1, 2, 5, 10, 20, 40, 80];
const STRATEGIES = [
  ["check-then-insert", "booking_open"],
  ["lock-conversation", "booking_open"],
  ["lock-professional", "booking_open"],
  ["serializable", "booking_open"],
  ["exclusion-constraint", "booking_guarded"],
];
const median = (list) => {
  const s = [...list].sort((a, b) => a - b),
    m = s.length / 2;
  return s.length % 2 ? s[m - 0.5] : (s[m - 1] + s[m]) / 2;
};

const file = join(here, "answers.json");
const before = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const report = withCluster(({ reset, sql, bench }) => {
  const race = (name, table, gap, clients = CLIENTS) => {
    const rounds = Array.from({ length: ROUNDS }, () => {
      reset();
      // prettier-ignore
      const out = bench(`${name}.sql`, ["-c", String(clients), "-t", String((CLIENTS * EACH) / clients), "-D", `gap=${gap}`]);
      // A figure that is not there is a broken measurement, not a zero.
      const number = (re) => {
        const found = out.match(re)?.[1];
        if (found === undefined)
          throw new Error(`pgbench did not report ${re}:\n${out}`);
        return Number(found);
      };
      return {
        twice: Number(
          sql(
            `SELECT count(*) FROM (SELECT 1 FROM ${table} GROUP BY during HAVING count(*) > 1) t`,
          ),
        ),
        booked: Number(sql(`SELECT count(DISTINCT during) FROM ${table}`)),
        refused: number(/number of failed transactions: (\d+)/),
        perSecond: number(/tps = ([\d.]+)/),
      };
    });
    const of = (key) => median(rounds.map((r) => r[key]));
    return {
      twice: of("twice"),
      least: Math.min(...rounds.map((r) => r.twice)),
      most: Math.max(...rounds.map((r) => r.twice)),
      booked: of("booked"),
      refused: of("refused"),
      perSecond: Math.round(of("perSecond")),
    };
  };
  const questions = {
    gaps: () =>
      GAPS.map((gap) => ({
        gap,
        ...race("check-then-insert", "booking_open", gap),
      })),
    crowds: () =>
      CROWDS.map((clients) => ({
        clients,
        ...race("check-then-insert", "booking_open", 20, clients),
      })),
    strategies: () =>
      STRATEGIES.map(([name, table]) => ({ name, ...race(name, table, 20) })),
  };
  const only = process.argv[2];
  return {
    ...before,
    postgres: sql("SHOW server_version"),
    connections: CLIENTS,
    attempts: CLIENTS * EACH,
    slots: 200,
    rounds: ROUNDS,
    ...Object.fromEntries(
      Object.entries(questions)
        .filter(([name]) => !only || name === only)
        .map(([name, ask]) => [name, ask()]),
    ),
  };
});
writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
