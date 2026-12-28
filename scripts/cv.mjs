// Builds both resumes in public/ from the text below, with a local Chrome.
//   node scripts/cv.mjs
// Set CHROME when the browser is not in the default Windows path.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const chrome =
  process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const out = fileURLToPath(new URL("../public/", import.meta.url));

const css = `
@page { size: A4; margin: 0 }
* { box-sizing: border-box }
body { margin: 0; color: #151515; font: 10.65pt/1.34 Arial }
main { width: 210mm; padding: 14mm 18mm 0 }
main + main { break-before: page; padding-top: 15mm; line-height: 1.42 }
main + main li { margin-bottom: 6pt }
header { text-align: center; font-size: 10pt }
h1 { font-size: 22pt; letter-spacing: -.6pt; margin: 0 }
.role { font-size: 12.5pt; margin: 1pt 0 6pt }
h2 { font-size: 11pt; text-transform: uppercase; border-bottom: 1pt solid; margin: 11pt 0 5pt; padding-bottom: 3pt }
main + main h2 { margin-top: 19pt }
h3 { font-size: 10.9pt; margin: 10pt 0 4pt; display: flex; justify-content: space-between; align-items: baseline }
main + main h3 { margin-top: 15pt }
main + main h2 + h3 { margin-top: 10pt }
main + main section:first-child h3 { margin-top: 0 }
time { font-size: 10pt; font-weight: 400 }
p { margin: 0 0 4pt }
.skill { margin: 0 0 3pt }
ul { padding-left: 14pt; margin: 0 }
li { padding-left: 1pt; margin-bottom: 4pt }
a { color: inherit; text-underline-offset: 2pt; text-decoration-style: dotted }
`;

const link = (href, text) => `<a href="${href}">${text}</a>`;
const job = ([title, date, ...items]) =>
  `<section><h3><span>${title}</span><time>${date}</time></h3><ul>${items
    .map((item) => `<li>${item}</li>`)
    .join("")}</ul></section>`;

function page(lang) {
  const t = (es, en) => (lang === "es" ? es : en);
  const skills = [
    [
      t("Lenguajes y backend", "Languages & backend"),
      "TypeScript | C# | Node.js | .NET | ASP.NET Core | Python | REST APIs | SOAP/XML",
    ],
    [
      t("IA aplicada", "Applied AI"),
      `${t("LLMs | Orquestación de agentes | Tool calling | Guardrails | Evaluación de agentes", "LLMs | Agent orchestration | Tool calling | Guardrails | Agent evaluations")} | Vercel AI SDK | MCP | ACP`,
    ],
    [
      t("Ingeniería de sistemas", "Systems engineering"),
      t(
        "Control de concurrencia | Transacciones | Idempotencia | Máquinas de estados | Arquitectura orientada a eventos | Pruebas de integración",
        "Concurrency control | Transactions | Idempotency | State machines | Event-driven architecture | Integration testing",
      ),
    ],
    [t("Datos", "Data"), "PostgreSQL | SQL Server | Redis | MySQL | MongoDB"],
    [
      t("Cloud y DevOps", "Cloud & DevOps"),
      "Azure | AWS | Docker | GitHub Actions | Azure DevOps | CI/CD | Vercel",
    ],
    [
      t("Observabilidad", "Observability"),
      "OpenTelemetry | Langfuse | Grafana | Loki | Serilog",
    ],
    ["Frontend", "React | Next.js | Vue.js | Angular | Tailwind CSS"],
  ];
  const first = [
    [
      "AI Engineer | CoreOS · SoffIA",
      t("Ene 2026 - Dic 2026", "Jan 2026 - Dec 2026"),
      t(
        "Construí y desplegué una plataforma de IA multi-tenant para clínicas: un agente de WhatsApp, un CRM en tiempo real y un panel administrativo con TypeScript, Next.js y PostgreSQL.",
        "Built and deployed a multi-tenant AI platform for clinics: a WhatsApp agent, a real-time CRM and an admin dashboard, using TypeScript, Next.js and PostgreSQL.",
      ),
      t(
        "Diseñé el control del agente: herramientas habilitadas según el estado de la conversación, límites de pasos y tiempo, y criterios de parada. Las reservas simultáneas se resuelven dentro de una transacción en la base de datos.",
        "Designed the agent's controls: tools enabled by conversation state, step and time limits, and stopping criteria. Competing bookings are resolved inside a database transaction.",
      ),
      t(
        "Implementé el procesamiento asíncrono de mensajes con reintentos, idempotencia y bloqueo de respuestas obsoletas.",
        "Implemented asynchronous message processing with retries, idempotency and stale-reply prevention.",
      ),
      t(
        "Creé evaluaciones automatizadas por escenarios para detectar regresiones, y medí tokens, latencia y costo por generación con Langfuse y OpenTelemetry.",
        "Built automated scenario-based evaluations to catch regressions, and tracked tokens, latency and cost per generation with Langfuse and OpenTelemetry.",
      ),
      t(
        "En el piloto con dos clínicas, la primera respuesta pasó de 47 minutos a menos de 10 segundos y las inasistencias bajaron del 25 % al 12 %.",
        "In a pilot with two clinics, first response time fell from 47 minutes to under 10 seconds and no-shows dropped from 25% to 12%.",
      ),
    ],
    [
      `Software Engineer | Tech-House · Expertia Travel · ${t("Contrato", "Contract")}`,
      "Jun 2026 - Oct 2026",
      t(
        "Integré siete operaciones NDC 21.3 de Air Europa por SOAP/XML en un motor de reservas aéreas multiproveedor, entregadas en producción para agencias de viaje. Añadí trazabilidad por transacción con Serilog, Grafana, Loki y Azure Blob Storage.",
        "Integrated seven Air Europa NDC 21.3 operations over SOAP/XML into a multi-provider flight booking engine, shipped to production for travel agencies. Added per-transaction tracing with Serilog, Grafana, Loki and Azure Blob Storage.",
      ),
      t(
        "Fui el único ingeniero en la migración de cuatro repositorios de .NET Core 3.1 y .NET 6 a .NET 10. Entre .NET 6 y .NET 10, los 50 endpoints GET comparados respondieron idéntico byte a byte y pasaron las 17 pruebas de equivalencia funcional.",
        "Sole engineer on the migration of four repositories from .NET Core 3.1 and .NET 6 to .NET 10. Between .NET 6 and .NET 10, all 50 GET endpoints compared returned byte-for-byte identical responses and all 17 functional equivalence tests passed.",
      ),
      t(
        "Migré el módulo de agencias, usuarios, roles y permisos de PHP a Angular y .NET.",
        "Migrated the agencies, users, roles and permissions module from PHP to Angular and .NET.",
      ),
    ],
  ];
  const second = [
    [
      "Full Stack Engineer | VML (WPP) · Movistar",
      t("Dic 2024 - Dic 2025", "Dec 2024 - Dec 2025"),
      t(
        "Construí METEOR, el CRM que reemplazó a InConcert en la gestión de prospectos de Movistar. Fui el único desarrollador frontend, con búsqueda, filtros, reportes e incidencias en Vue.js, y construí APIs REST en C#/.NET sobre SQL Server.",
        "Built METEOR, the CRM that replaced InConcert for lead management at Movistar. Sole frontend developer, covering search, filters, reports and incident tracking in Vue.js, and built C#/.NET REST APIs on SQL Server.",
      ),
      t(
        "Con el equipo de la cuenta, el proceso comercial pasó de 169 a 79 minutos, la generación de reportes complejos bajó de 30 a 5 minutos por agente y se eliminaron USD 1000 mensuales en licencias.",
        "With the account team, cut the sales process from 169 to 79 minutes, reduced complex report generation from 30 to 5 minutes per agent, and eliminated USD 1,000 in monthly licensing costs.",
      ),
    ],
    [
      "Full Stack Developer | ITAW Group",
      "May 2024 - Nov 2024",
      t(
        "Llevé funcionalidades de punta a punta para logística, transporte, cargo y aduanas: desde la reunión con cada área hasta la entrega, en un CRM comercial y un ERP logístico basado en SINTAD.",
        "Delivered features end to end for logistics, transport, cargo and customs, from the first meeting with each team to release, across a sales CRM and a SINTAD-based logistics ERP.",
      ),
      t(
        "Desarrollé módulos en Angular y APIs REST en C#/.NET, automaticé reportes y procesos internos con Python y optimicé las consultas críticas en SQL Server y MySQL.",
        "Built Angular modules and C#/.NET REST APIs, automated reports and internal workflows with Python, and optimized critical queries in SQL Server and MySQL.",
      ),
    ],
    [
      `${t("Practicante de desarrollo web", "Web Development Intern")} | Digital Búho SAC`,
      t("Dic 2023 - May 2024", "Dec 2023 - May 2024"),
      t(
        "Mantuve sitios empresariales en WordPress y Vue.js y resolví incidencias en producción.",
        "Maintained business websites built with WordPress and Vue.js and resolved production issues.",
      ),
    ],
    [
      `${t("Practicante de desarrollo web", "Web Development Intern")} | WebemprendePE`,
      t("Ago 2023 - Dic 2023", "Aug 2023 - Dec 2023"),
      t(
        "Desarrollé temas y plugins de WordPress a medida y mejoré la carga de sitios en alojamiento compartido.",
        "Built custom WordPress themes and plugins and improved load times on shared hosting.",
      ),
    ],
  ];
  // Short commissions that overlap other jobs. They help in Peru and Latin
  // America, where the clients are known; abroad they only raise questions.
  const commissions =
    lang === "en"
      ? []
      : [
          [
            "Technical Delivery Lead | ZeroCode · MoliPay",
            "Nov 2026 - Dic 2026",
            "Ejecuté las pruebas funcionales y coordiné parte de la entrega al cliente.",
          ],
          [
            "Frontend Developer | Innotic · UNT y Viapase",
            "Jun 2025 - Sep 2025",
            "Desarrollé el frontend de admisión al posgrado de la UNT y migré Viapase por partes a React y TypeScript.",
          ],
        ];
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>Alejandro Alvarado | Software Engineer | Backend & Applied AI</title><style>${css}</style>
<main><header><h1>Alejandro Alvarado</h1><div class="role">Software Engineer | Backend & Applied AI</div>
Lima, ${t("Perú", "Peru")} · UTC-5 · ${link("mailto:roddcode.dev@gmail.com", "roddcode.dev@gmail.com")}<br>
${link("https://www.linkedin.com/in/alejandro-alvarado-roddcode/", "linkedin.com/in/alejandro-alvarado-roddcode")} · ${link("https://github.com/roddcode", "github.com/roddcode")} · ${link("https://www.roddcode.com/", "roddcode.com")}</header>
<h2>${t("Perfil profesional", "Summary")}</h2>
<p>${t("Ingeniero de software con más de tres años construyendo sistemas en producción: integraciones con aerolíneas, modernización de servicios .NET e IA aplicada. Conecto modelos de lenguaje con backends transaccionales, donde el modelo interpreta y las reglas, el control de concurrencia y la base de datos deciden qué se guarda. Trabajo con evaluaciones automatizadas, trazas y costos medidos.", "Software engineer with 3+ years building production systems: airline integrations, .NET modernization and applied AI. I connect language models to transactional backends, where the model interprets and deterministic rules, concurrency control and the database decide what gets saved. I work with automated evaluations, tracing and measured costs.")}</p>
<h2>${t("Habilidades técnicas", "Technical skills")}</h2>${skills.map(([k, v]) => `<p class="skill"><b>${k}:</b> ${v}</p>`).join("")}
<h2>${t("Experiencia profesional", "Professional experience")}</h2>${first.map(job).join("")}</main>
<main>${second.map(job).join("")}${commissions.length ? `<h2>Proyectos por encargo</h2>${commissions.map(job).join("")}` : ""}
<h2>${t("Código abierto", "Open source")}</h2>
<p><b>${link("https://github.com/roddcode/pi-antigravity-native", "pi-antigravity-native")}</b> · ${t("Extensión publicada en npm que conecta Google Antigravity con el agente Pi mediante ACP. Transmite el razonamiento en tiempo real, acepta imágenes y muestra las cuotas de uso del proveedor.", "Extension published on npm that connects Google Antigravity to the Pi coding agent over ACP. It streams reasoning, accepts image inputs and reports provider usage quotas.")}</p>
<h2>${t("Formación", "Education")}</h2>
<h3><span>${t("Profesional Técnico en Desarrollo de Software", "Professional Technical Diploma in Software Development")} | SENATI</span><time>Jul 2022 - Jun 2025</time></h3>
<p>${t("Formación dual. Tesina: METEOR, sistema de gestión comercial para Movistar.", "Dual vocational program. Graduation project: METEOR, a sales management system for Movistar.")}</p></main></html>`;
}

const temp = mkdtempSync(join(tmpdir(), "cv-"));
try {
  for (const [lang, suffix] of [
    ["es", ""],
    ["en", "-en"],
  ]) {
    const html = join(temp, `${lang}.html`);
    writeFileSync(html, page(lang));
    execFileSync(chrome, [
      "--headless=new",
      `--user-data-dir=${join(temp, "profile")}`,
      "--no-pdf-header-footer",
      `--print-to-pdf=${join(out, `cv-alejandro-alvarado-roddcode${suffix}.pdf`)}`,
      pathToFileURL(html).href,
    ]);
  }
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
}
