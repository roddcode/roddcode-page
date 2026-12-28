import type { Locale, Project } from "./types";

type LocalCopy = Pick<
  Project,
  "title" | "category" | "summary" | "scope" | "availability" | "highlights"
>;
type Definition = Omit<Project, keyof LocalCopy> & Record<Locale, LocalCopy>;

// Shared facts live once. Translations describe the same contribution and scope.
const projects: Definition[] = [
  {
    slug: "soffia",
    period: "2026",
    role: "AI Engineer",
    status: "published",
    featured: true,
    stack: ["TypeScript", "Next.js", "PostgreSQL", "Vercel AI SDK", "Redis"],
    relatedPosts: [
      "db-fat-llm-light",
      "network-asymmetry",
      "fourth-time-fsm-library",
    ],
    es: {
      title: "SoffIA",
      category: "IA aplicada · Reservas",
      summary:
        "El paciente escribe por WhatsApp, el agente le responde y la cita queda en la agenda de la clínica. Lo construí completo en CoreOS.",
      scope:
        "Producto de CoreOS: aplicación, orquestación y conexión con operaciones de reservas.",
      availability: "Usado por clínicas.",
    },
    en: {
      title: "SoffIA",
      category: "Applied AI · Booking",
      summary:
        "The patient writes on WhatsApp, the agent answers, and the appointment lands in the clinic's calendar. I built all of it at CoreOS.",
      scope:
        "CoreOS product: application, orchestration and connection to booking operations.",
      availability: "Used by clinics.",
    },
  },
  {
    slug: "ndc",
    period: "2026",
    role: "Software Engineer",
    status: "published",
    featured: true,
    stack: ["C#/.NET", "SOAP/XML", "PostgreSQL", "Serilog", "Azure DevOps"],
    delivery: { ndcOperations: 7, migratedRepositories: 4 },
    relatedPosts: ["ndc-payment-and-cancellation"],
    es: {
      title: "Motor de vuelos: integración NDC y migración .NET",
      category: "Backend · Integraciones y migración",
      summary:
        "Las agencias de Expertia Travel buscan, reservan y pagan vuelos de Air Europa con la integración que hice en Tech-House. También migré el motor a .NET 10.",
      scope:
        "Integración en un motor multiproveedor existente y responsabilidad individual sobre la migración de cuatro repositorios críticos.",
      availability: "Operaciones entregadas en producción para agencias.",
    },
    en: {
      title: "Flight engine: NDC integration and .NET migration",
      category: "Backend · Integrations and migration",
      summary:
        "Expertia Travel's agencies search, book and pay for Air Europa flights through the integration I built at Tech-House. I also moved the engine to .NET 10.",
      scope:
        "Integration within an existing multi-provider engine and sole responsibility for migrating four critical repositories.",
      availability: "Operations delivered to production for travel agencies.",
    },
  },
  {
    slug: "meteor",
    period: "2024–2025",
    role: "Full Stack Engineer",
    status: "published",
    featured: true,
    stack: ["Vue.js", "C#/.NET", "SQL Server", "Tailwind CSS"],
    es: {
      title: "METEOR CRM",
      category: "Fullstack · Proceso comercial",
      summary:
        "Pedidos, prospectos y reportes de la cuenta Movistar en un solo lugar. Lo construí en VML: el frontend en Vue.js, APIs en C#/.NET y SQL Server.",
      scope:
        "Único desarrollador frontend del proyecto, dentro de un equipo más amplio de la cuenta; participación fullstack.",
      availability:
        "Trabajo realizado entre diciembre de 2024 y diciembre de 2025.",
      highlights: [
        {
          label: "El proceso comercial pasó de",
          value: "169 a 79 minutos",
          context: "según la medición interna de METEOR.",
        },
      ],
    },
    en: {
      title: "METEOR CRM",
      category: "Fullstack · Sales operations",
      summary:
        "Orders, leads and reports for the Movistar account in one place. I built it at VML: the frontend in Vue.js, APIs in C#/.NET and SQL Server.",
      scope:
        "The project's sole frontend developer, within a larger account team, with fullstack contributions.",
      availability: "Work carried out between December 2024 and December 2025.",
      highlights: [
        {
          label: "The sales process went from",
          value: "169 to 79 minutes",
          context: "according to METEOR’s internal measurement.",
        },
      ],
    },
  },
];

export function getProjects(locale: Locale): Project[] {
  return projects
    .filter((project) => project.status === "published")
    .map(({ es, en, ...facts }) => ({
      ...facts,
      ...(locale === "es" ? es : en),
    }));
}
