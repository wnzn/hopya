import { THEME_LIMITS, THEME_TOKEN_GROUPS, THEME_ALPHA_TOKENS } from "./theme-definitions";

const alphaTokens: readonly string[] = THEME_ALPHA_TOKENS;
const palette = {
  type: "object", additionalProperties: false,
  properties: Object.fromEntries(THEME_TOKEN_GROUPS.flatMap(group => group.tokens.map(token => [token, {
    type: "string", pattern: alphaTokens.includes(token) ? "^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$" : "^#[0-9a-fA-F]{6}$",
  }]))),
};

/** External authoring aid; the early runtime also enforces file/library and contrast limits. */
export const THEME_JSON_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Hopya theme version 1",
  description: "Styling tokens only. Core text/background pairs require 4.5:1 contrast; focus against paper/surface/sidebar requires 3:1. No arbitrary CSS, scripts, selectors, URLs or remote fonts.",
  type: "object", additionalProperties: false,
  required: ["format", "version", "id", "name", "layout", "palettes", "metrics"],
  properties: {
    format: { const: "hopya-theme" }, version: { const: 1 },
    id: { type: "string", pattern: "^[a-z][a-z0-9-]{0,47}$" },
    name: { type: "string", minLength: 1, maxLength: THEME_LIMITS.name, pattern: "\\S" },
    description: { type: "string", maxLength: THEME_LIMITS.description },
    author: { type: "string", maxLength: THEME_LIMITS.author },
    layout: { enum: ["classic", "next", "barebones"] },
    palettes: { type: "object", additionalProperties: false, required: ["light", "dark"], properties: { light: palette, dark: palette } },
    metrics: {
      type: "object", additionalProperties: false,
      properties: {
        controlRadius: { type: "integer", minimum: 0, maximum: 16 },
        panelRadius: { type: "integer", minimum: 0, maximum: 24 },
        popoverRadius: { type: "integer", minimum: 0, maximum: 24 },
        elevation: { enum: ["none", "subtle", "raised"] },
        font: { enum: ["system", "serif", "mono"] },
      },
    },
  },
};
