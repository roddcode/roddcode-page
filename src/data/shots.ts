/** Every picture that opens in the viewer. Captions live in `pages.ts`. */
export const SHOTS = {
  soffia: { src: "/work/soffia-panel-redacted.webp", width: 1621, height: 970 },
  inbox: { src: "/work/soffia-inbox.webp", width: 1440, height: 900 },
  meteor: { src: "/work/meteor-crm-redacted.webp", width: 1808, height: 870 },
} as const satisfies Record<
  string,
  { src: string; width: number; height: number }
>;
export type ShotName = keyof typeof SHOTS;
