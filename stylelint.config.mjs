// The design system as a rule: spacing, type, radii and colors come from
// src/styles/tokens.css. Product replicas copy other interfaces and are exempt.
const lengths = ["px", "rem", "em"];
const message = (what) => `Use a ${what} token from src/styles/tokens.css`;

/** @type {import("stylelint").Config} */
export default {
  ignoreFiles: ["src/styles/tokens.css", "src/styles/replicas.css"],
  reportNeedlessDisables: true,
  reportDescriptionlessDisables: true,
  rules: {
    "declaration-property-unit-disallowed-list": [
      {
        "/^(margin|padding|gap|row-gap|column-gap)/": lengths,
        "/^(font|font-size)$/": lengths,
        "/radius$/": lengths,
      },
      { message: message("spacing, type or radius") },
    ],
    "color-no-hex": [true, { message: message("color") }],
    "declaration-property-value-disallowed-list": [
      { "z-index": ["/^\\d{2,}/"] },
      { message: message("layer") },
    ],
    "declaration-block-no-duplicate-properties": true,
    "no-duplicate-selectors": null,
    "property-no-unknown": true,
    // A broken value is dropped in silence; this one stopped an animation.
    "declaration-property-value-no-unknown": true,
  },
};
