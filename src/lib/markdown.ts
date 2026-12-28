import { answers, EVALS, race } from "../data/evidence";
import { getPages } from "../data/pages";
import { SHOTS, type ShotName } from "../data/shots";
import { SITE } from "../data/site";
import type { Locale } from "./i18n";

const table = (head: string[], rows: (string | number)[][]) =>
  [head, head.map(() => "---"), ...rows]
    .map((r) => `| ${r.join(" | ")} |`)
    .join("\n");

export const STRATEGY_NAMES: Record<string, Record<Locale, string>> = {
  "check-then-insert": {
    es: "Consultar y después guardar",
    en: "Check, then save",
  },
  "lock-conversation": {
    es: "Bloquear la conversación",
    en: "Lock the conversation",
  },
  "lock-professional": { es: "Bloquear al médico", en: "Lock the doctor" },
  serializable: {
    es: "Transacción SERIALIZABLE",
    en: "SERIALIZABLE transaction",
  },
  "exclusion-constraint": {
    es: "Una regla en la tabla",
    en: "A rule on the table",
  },
};

/**
 * What each interactive piece says, for a reader who cannot touch it. A piece
 * without an entry fails the build, so no page ships with a hole in it.
 */
const PIECES: Record<string, (es: boolean, props: string) => string> = {
  SoffiaDemo: (es) =>
    es
      ? "Lucía y Marco piden las 10:30 casi a la vez. La primera escritura ocupa el horario y la otra persona recibe alternativas. Si el mismo mensaje vuelve a llegar, el número de citas no cambia."
      : "Lucía and Marco ask for 10:30 almost at once. The first write takes the slot and the other person gets alternatives. If the same message arrives again, the number of bookings stays put.",
  BookingRace: (es) => {
    const names: Record<string, [string, string]> = {
      "check-then-insert": ["Consultar y después guardar", "Check, then save"],
      "lock-conversation": [
        "Bloquear la conversación",
        "Lock the conversation",
      ],
      "exclusion-constraint": [
        "Una restricción en la tabla",
        "A constraint on the table",
      ],
    };
    return `${table(
      es
        ? ["Estrategia", "Horarios con dos pacientes"]
        : ["Strategy", "Hours with two patients"],
      race.results.map((r) => [names[r.name][es ? 0 : 1], r.twice.length]),
    )}\n\n${race.attempts} ${es ? "intentos" : "attempts"}, ${race.connections} ${es ? "conexiones" : "connections"}, ${race.slots} ${es ? "horarios" : "slots"}, PostgreSQL ${race.postgres}.`;
  },
  Evals: (es) => {
    const lang = es ? "es" : "en",
      all = EVALS.cases.length * EVALS.runs;
    const total = (side: "before" | "after") => {
      const passed = EVALS.cases.reduce((sum, c) => sum + c[side], 0);
      return `${passed}/${all}, $${(EVALS[side].usd / all).toFixed(4)} ${es ? "por conversación" : "per conversation"}`;
    };
    return `${table(
      es
        ? ["Qué escribe el paciente", "Qué debe pasar", "Antes", "Después"]
        : ["What the patient writes", "What must happen", "Before", "After"],
      [
        ...EVALS.cases.map((c) => [
          c.ask[lang],
          c.must[lang],
          `${c.before}/${EVALS.runs}`,
          `${c.after}/${EVALS.runs}`,
        ]),
        ["Total", "", total("before"), total("after")],
      ],
    )}\n\n${EVALS.model}, PostgreSQL 17.`;
  },
  FareBar: (es) =>
    es
      ? "El motor envía $332: $320 de tarifa más $12 de cargo web. La aerolínea espera $320 y rechaza el pago. Sin el cargo web, lo acepta."
      : "The engine sends $332: a $320 fare plus a $12 web fee. The airline expects $320 and rejects the payment. Without the web fee, it accepts it.",
  OrdersTable: (es) =>
    es
      ? "En la página hay una demo que filtra pedidos por distrito, estado o número."
      : "The page has a demo that filters orders by district, status or number.",
  Minutes: (es) => {
    const [value, label] = getPages(es ? "es" : "en").minutes;
    return `**${value}** ${label}`;
  },
  NdcFlow: (es) =>
    getPages(es ? "es" : "en")
      .casePage.flow.map(([name, asks], i) => `${i + 1}. \`${name}\`: ${asks}`)
      .join("\n"),
  Parity: (es) => {
    const [value, label] = getPages(es ? "es" : "en").casePage.parity;
    return `**${value}** ${label}`;
  },
  Shot: (es, props) => {
    const of = props.match(/of="(\w+)"/)?.[1] as ShotName;
    return `![${getPages(es ? "es" : "en").casePage.shots[of]}](${SHOTS[of].src})`;
  },
  BookingGate: (es) =>
    es
      ? "El mismo «Sí, a las 10:30» significa tres cosas. Con la identidad sin verificar, reservar no es una acción válida. Con el horario disponible, se puede guardar. Con el horario ocupado, hay que ofrecer otra hora."
      : "The same “Yes, at 10:30” means three things. While identity is unchecked, booking is not a valid action. With the slot available, it can be saved. With the slot taken, another time has to be offered.",
  CommitFate: (es) =>
    es
      ? table(
          ["Qué pasó", "Lo que oyes", "Lo que quedó guardado"],
          [
            ["Todo bien", "`COMMIT`", "La cita está"],
            ["Falló algo antes", "`ROLLBACK`", "No hay cita"],
            ["Se cortó la conexión", "Nada", "No lo sabes"],
          ],
        )
      : table(
          ["What happened", "What you hear", "What was saved"],
          [
            ["All good", "`COMMIT`", "The appointment is there"],
            ["Something failed before", "`ROLLBACK`", "No appointment"],
            ["The connection dropped", "Nothing", "You don't know"],
          ],
        ),
  Outage: (es) =>
    es
      ? "Durante la caída, sin reintentos los mensajes se pierden. Con reintentos se salvan solo los últimos. Con reintentos y una cola llegan todos, algunos tarde."
      : "During the outage, without retries the messages are lost. With retries only the last ones survive. With retries and a queue they all arrive, some of them late.",
  Race: (es) =>
    es
      ? "Lucía consulta la hora y tarda ocho segundos en decidirse. Si Marco escribe antes de que ella guarde, consultar primero y bloquear la conversación terminan con dos citas. Bloquear al médico hace esperar a Marco. Una regla en la tabla lo rechaza al guardar."
      : "Lucía checks the hour and takes eight seconds to decide. If Marco writes before she saves, checking first and locking the conversation both end with two bookings. Locking the doctor makes Marco wait. A rule on the table turns him away when he saves.",
  Answers: (es, props) =>
    props.includes("gaps") || props.includes("crowds")
      ? table(
          (props.includes("gaps") ? 0 : 1)
            ? [
                es ? "Conexiones a la vez" : "Connections at once",
                es ? "Horas dobles, de 200" : "Double hours, out of 200",
              ]
            : es
              ? ["Pausa", "Horas con dos pacientes o más, de 200"]
              : ["Pause", "Hours with two patients or more, out of 200"],
          props.includes("gaps")
            ? answers.gaps.map((g) => [`${g.gap} ms`, g.twice])
            : answers.crowds.map((c) => [c.clients, c.twice]),
        )
      : table(
          es
            ? [
                "Estrategia",
                "Horas dobles",
                "Horas ocupadas",
                "Intentos por segundo",
              ]
            : [
                "Strategy",
                "Double hours",
                "Hours taken",
                "Attempts per second",
              ],
          answers.strategies.map((s) => [
            STRATEGY_NAMES[s.name][es ? "es" : "en"],
            s.twice,
            s.booked,
            s.perSecond,
          ]),
        ),
  Sixteen: (es) =>
    `\`\`\`text\n 0  8  2 10\n12  4 14  6\n 3 11  1  9\n15  7 13  5\n\`\`\`\n\n${es ? "Cada punto se enciende si la luz supera su número." : "Each dot turns on when the light is above its number."}`,
};

/** Article and case bodies as plain Markdown, for people and agents alike. */
export function toMarkdown(
  locale: Locale,
  { title, lead, body }: { title: string; lead: string[]; body: string },
) {
  const notes: string[] = [];
  const text = body
    .replace(/\s*<Note>([\s\S]*?)<\/Note>/g, (_, note) => {
      notes.push(note.trim().replace(/\s+/g, " "));
      return `[^${notes.length}]`;
    })
    .replace(/<([A-Z]\w+)([^>]*?)\/>/g, (_, name, props) => {
      const say = PIECES[name];
      if (!say) throw new Error(`No Markdown for <${name} />`);
      return say(locale === "es", props);
    })
    .replace(/<figure[\s\S]*?<\/figure>/g, (figure) => {
      const pick = (tag: string) =>
        [...figure.matchAll(new RegExp(`<${tag}>([^<]*)</${tag}>`, "g"))].map(
          (m) => m[1],
        );
      const values = pick("b");
      return [
        `${pick("figcaption")[0]}:`,
        "",
        ...pick("span").map((s, i) => `- ${s}: ${values[i]}`),
      ].join("\n");
    });
  return (
    [
      `# ${title}`,
      ...lead,
      text.trim(),
      notes.map((n, i) => `[^${i + 1}]: ${n}`).join("\n"),
    ]
      .filter(Boolean)
      .join("\n\n")
      // Relative links would break once the text is pasted elsewhere.
      .replace(/\]\((\/[^)]*)\)/g, `](${SITE.url}$1)`)
      .concat("\n")
  );
}
