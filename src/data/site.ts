export const SITE = {
  description:
    "Agentes de IA, APIs e integraciones para procesos empresariales.",
  url: "https://www.roddcode.com",
  author: "Alejandro Alvarado",
  location: "Lima, PE",
  email: "roddcode.dev@gmail.com",
  whatsapp: "",
  github: "https://github.com/roddcode",
  linkedin: "https://www.linkedin.com/in/alejandro-alvarado-roddcode/",
} as const;

export const CV = "/cv-alejandro-alvarado-roddcode.pdf";

export const cvFor = (locale: "es" | "en") =>
  locale === "en" ? "/cv-alejandro-alvarado-roddcode-en.pdf" : CV;
