import type { Locale } from "../lib/i18n";
import { SITE } from "./site";

type Text = Record<Locale, string>;

/** A "case" has its own page, a "link" points to its source, a "note" stands alone. */
export type WorkEntry = {
  as: "case" | "link" | "note";
  name: Text;
  what: Text;
  role: Text;
  when?: string;
  /** What changed, for cases. */
  result?: [Text, Text];
  /** Articles that tell more about it. */
  more?: string[];
  /** Case slug under /work, or an absolute URL for links. */
  to?: string;
};

const same = (text: string): Text => ({ es: text, en: text });

/** Newest first. Cases open the page; the rest goes in the list below them. */
export const WORK: WorkEntry[] = [
  {
    as: "case",
    name: same("SoffIA"),
    what: {
      es: "Contesta el WhatsApp de una clínica y agenda la cita. El modelo conversa; la última palabra la tiene la base de datos.",
      en: "Answers a clinic's WhatsApp and books the appointment. The model does the talking; the database has the last word.",
    },
    role: same("AI Engineer, CoreOS"),
    when: "2026",
    result: [
      { es: "47 min a <10 s", en: "47 min to <10 s" },
      { es: "en la primera respuesta", en: "to the first reply" },
    ],
    more: ["two-patients-one-slot", "db-fat-llm-light"],
    to: "soffia",
  },
  {
    as: "case",
    name: same("Air Europa"),
    what: {
      es: "Las agencias venden sus vuelos desde Expertia Travel. Detrás hay siete operaciones en XML que escribí a mano y cuatro repositorios que llevé a .NET 10.",
      en: "Travel agencies sell its flights from Expertia Travel. Behind that are seven XML operations I wrote by hand and four repositories I moved to .NET 10.",
    },
    role: same("Software Engineer, Tech-House"),
    when: "2026",
    result: [
      { es: "50 de 50", en: "50 of 50" },
      {
        es: "respuestas idénticas al migrar a .NET 10",
        en: "identical responses after moving to .NET 10",
      },
    ],
    more: ["ndc-payment-and-cancellation"],
    to: "ndc",
  },
  {
    as: "note",
    name: same("MoliPay"),
    what: {
      es: "Lo probaba antes que el cliente y coordinaba parte de la entrega.",
      en: "I tested it before the client did and coordinated part of the delivery.",
    },
    role: same("Technical Delivery Lead, ZeroCode"),
    when: "2026",
  },
  {
    as: "case",
    name: same("METEOR"),
    what: {
      es: "La cuenta Movistar pagaba 1000 dólares al mes por una pantalla. Hicimos la nuestra, y el proceso comercial bajó de 169 a 79 minutos.",
      en: "The Movistar account paid 1,000 dollars a month for a screen. We built our own, and the sales process went from 169 to 79 minutes.",
    },
    role: same("Full Stack Engineer, VML"),
    when: "2025",
    result: [
      { es: "30 a 5 min", en: "30 to 5 min" },
      {
        es: "para generar un reporte complejo",
        en: "to build a complex report",
      },
    ],
    to: "meteor",
  },
  {
    as: "note",
    name: { es: "Posgrado de la UNT", en: "UNT graduate admissions" },
    what: {
      es: "La web donde buscas tu programa, filtras por facultad y te inscribes.",
      en: "The site where you look for your program, filter by faculty and apply.",
    },
    role: same("Frontend Developer, Innotic"),
    when: "2025",
  },
  {
    as: "note",
    name: same("Viapase"),
    what: {
      es: "Pasé su interfaz a React y TypeScript, por partes.",
      en: "I moved their interface to React and TypeScript, one part at a time.",
    },
    role: same("Frontend Developer, Innotic"),
    when: "2025",
  },
  {
    as: "note",
    name: { es: "ERP logístico", en: "Logistics ERP" },
    what: {
      es: "Camiones, carga y aduanas en un ERP. Estuve desde la primera reunión hasta la entrega.",
      en: "Trucks, cargo and customs in one ERP. I was there from the first meeting to delivery.",
    },
    role: same("Full Stack Developer, ITAW Group"),
    when: "2024",
  },
  {
    as: "note",
    name: { es: "Sitios corporativos", en: "Corporate websites" },
    what: {
      es: "Arreglaba lo que fallaba y mantenía lo demás, en WordPress y Vue.",
      en: "I fixed what broke and looked after the rest, in WordPress and Vue.",
    },
    role: { es: "Practicante, Digital Búho", en: "Intern, Digital Búho" },
    when: "2024",
  },
  {
    as: "note",
    name: { es: "Mis primeros sitios", en: "My first websites" },
    what: {
      es: "Temas y plugins de WordPress en hosting compartido. Mi primer código en producción.",
      en: "WordPress themes and plugins on shared hosting. My first code in production.",
    },
    role: { es: "Practicante, WebemprendePE", en: "Intern, WebemprendePE" },
    when: "2023",
  },
  {
    as: "link",
    name: same("pi-antigravity-native"),
    what: {
      es: "Gemini y Claude dentro de Pi y Gentle Shell, con tu cuenta de Antigravity.",
      en: "Gemini and Claude inside Pi and Gentle Shell, using your Antigravity account.",
    },
    role: { es: "Extensión, npm", en: "Extension, npm" },
    to: `${SITE.github}/pi-antigravity-native`,
  },
];
