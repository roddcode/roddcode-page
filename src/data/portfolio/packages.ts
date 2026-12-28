import type { Locale, Package } from "./types";

export function getPackages(locale: Locale): Package[] {
  const es = locale === "es";
  return [
    {
      name: "pi-antigravity-native",
      repo: "https://github.com/roddcode/pi-antigravity-native",
      npm: "https://www.npmjs.com/package/@roddcode/pi-antigravity-native",
      summary: es
        ? "Puente ACP entre Pi/Gentle Shell y Google Antigravity. Pi conserva las herramientas, los permisos y el historial; Gemini y Claude funcionan como backend de modelos."
        : "ACP bridge between Pi/Gentle Shell and Google Antigravity. Pi keeps tools, permissions and history; Gemini and Claude act as the model backend.",
    },
  ];
}
