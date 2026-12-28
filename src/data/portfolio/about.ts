import type { Locale, PortfolioContent } from "./types";

type About = PortfolioContent["about"];
export function getAbout(locale: Locale): About {
  const es = locale === "es";
  return {
    intro: es
      ? "Trabajo en backend, integraciones e IA aplicada. Mi experiencia también incluye las interfaces y los procesos que conectan ese trabajo con sus usuarios."
      : "I work on backend, integrations and applied AI. My experience also includes the interfaces and processes that connect that work to its users.",
    paragraphs: es
      ? [
          "Soy Alejandro Alvarado, desarrollador de software en Lima. Empecé construyendo sitios web y después trabajé en aplicaciones empresariales, integraciones y agentes de IA.",
          "En un ERP logístico llevé funcionalidades desde el pedido de un área hasta su entrega. En VML trabajé en un CRM para la cuenta Movistar. Más adelante implementé una integración aérea y desarrollé SoffIA, un producto de CoreOS de atención y reservas.",
          "La física me apasiona y me acercó a la programación. Sigo interesado en entender las reglas de un sistema, pero también en observar qué pasa cuando una herramienta se encuentra con la forma de trabajar de las personas. También di dos charlas en Tech-House.",
        ]
      : [
          "I'm Alejandro Alvarado, a software developer in Lima. I started by building websites, then worked on enterprise applications, integrations and AI agents.",
          "In a logistics ERP, I took features from a department's request through delivery. At VML I worked on a CRM for the Movistar account. Later I implemented an airline integration and developed SoffIA, a CoreOS support and booking product.",
          "I'm passionate about physics, and it brought me to programming. I remain interested in understanding a system's rules, and in observing what happens when a tool meets the way people work. I also gave two talks at Tech-House.",
        ],
    education: es
      ? "Desarrollo de Software en SENATI, modalidad dual. METEOR formó parte de mi trabajo de tesina."
      : "Software Development at SENATI, in its dual education programme. METEOR was part of my thesis project.",
    method: es
      ? [
          "Divido el trabajo en tareas concretas y uso IA para avanzar sobre ellas. Antes de empezar defino qué necesito y cómo voy a comprobarlo; después reviso el código y ejecuto las pruebas.",
          "Extraigo librerías cuando un problema se repite y puedo definir un contrato pequeño. En cada proyecto reviso qué resuelve el paquete y qué debe seguir validando la aplicación.",
          "Mantengo ejemplos, pruebas y notas sobre las decisiones del proyecto. En Writing cuento algunos de los problemas que encontré y cómo cambió mi forma de resolverlos.",
        ]
      : [
          "I split the work into concrete tasks and use AI to help with them. Before starting, I define what I need and how I will check it; then I review the code and run the tests.",
          "I extract libraries when a problem recurs and I can define a small contract. For each project I review what the package handles and what the application must still validate.",
          "I maintain examples, tests and notes on project decisions. In Writing, I describe some of the problems I encountered and how my approach changed.",
        ],
    timeline: [
      {
        period: "Nov–Dec 2026",
        role: "Technical Delivery Lead",
        organization: "ZeroCode · MoliPay",
        detail: es
          ? "QA funcional del sistema y coordinación parcial de la entrega al cliente: criterios de aceptación, seguimiento de pruebas, bloqueos y comunicación técnica."
          : "Functional QA and partial delivery coordination for the client: acceptance criteria, test tracking, blockers and technical communication.",
        stack: [],
      },
      {
        period: "2026",
        role: "Software Engineer",
        organization: es
          ? "Tech-House · Cliente: Expertia Travel"
          : "Tech-House · Client: Expertia Travel",
        detail: es
          ? "Integración NDC de Air Europa, contratos XML y trazabilidad. Como único ingeniero a cargo de la migración, entregué cuatro repositorios críticos del motor validados en producción."
          : "Air Europa NDC integration, XML contracts and traceability. As the sole engineer responsible for the migration, I delivered four critical engine repositories validated in production.",
        stack: ["C#/.NET", "SOAP/XML", "PostgreSQL", "Azure"],
      },
      {
        period: "2026",
        role: "AI Engineer",
        organization: "CoreOS · SoffIA",
        detail: es
          ? "Producto de CoreOS: atención y reservas por WhatsApp con orquestación, reglas de negocio, PostgreSQL y aplicación de gestión."
          : "CoreOS product: WhatsApp support and bookings with orchestration, business rules, PostgreSQL and a management application.",
        stack: ["TypeScript", "Next.js", "PostgreSQL"],
      },
      {
        period: "2025",
        role: "Frontend Developer",
        organization: "Innotic · Viapase + UNT",
        detail: es
          ? "Contrato por obra o servicio. Desarrollé el frontend del sistema de posgrados de la UNT (listado de programas, filtros por facultad y formulario de inscripción) y trabajé en la migración progresiva de Viapase a React y TypeScript."
          : "Contract work. I built the frontend for UNT's graduate admissions system (program listing, faculty filters and application form) and worked on the progressive migration of Viapase to React and TypeScript.",
        stack: ["React", "TypeScript"],
      },
      {
        period: "2024–2025",
        role: "Full Stack Engineer",
        organization: es
          ? "VML (WPP) · Cuenta Movistar"
          : "VML (WPP) · Movistar account",
        detail: es
          ? "METEOR CRM para leads y reportes. Único frontend del proyecto dentro de un equipo, con participación fullstack."
          : "METEOR CRM for leads and reporting. The project's sole frontend developer within a team, with fullstack contributions.",
        stack: ["Vue.js", "C#/.NET", "SQL Server"],
      },
      {
        period: "2024",
        role: "Fullstack Developer",
        organization: "ITAW Group",
        detail: es
          ? "Funcionalidades de CRM y ERP logístico para áreas de logística, transporte, cargo y aduanas: requisitos, APIs, datos e interfaces."
          : "CRM and logistics ERP features for logistics, transport, cargo and customs departments: requirements, APIs, data and interfaces.",
        stack: ["C#/.NET", "Angular", "SQL Server", "MySQL"],
      },
      {
        period: "2023–2024",
        role: es ? "Practicante de desarrollo web" : "Web development intern",
        organization: "Digital Búho SAC",
        detail: es
          ? "Sitios corporativos, mantenimiento e incidencias con WordPress y Vue."
          : "Corporate websites, maintenance and issue handling with WordPress and Vue.",
        stack: ["WordPress", "Vue.js"],
      },
      {
        period: "2023",
        role: es ? "Practicante web" : "Web intern",
        organization: "WebemprendePE",
        detail: es
          ? "Primer trabajo en producción: sitios web, personalización de temas y plugins."
          : "First production work: websites, theme customisation and plugins.",
        stack: ["WordPress", "PHP", "JavaScript"],
      },
    ],
  };
}
