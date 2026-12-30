import type { APIRoute } from "astro";
import { THEME_JSON_SCHEMA } from "../../lib/theme-schema";

export const GET: APIRoute = () => new Response(JSON.stringify(THEME_JSON_SCHEMA, null, 2) + "\n", {
  headers: { "Content-Type": "application/schema+json; charset=utf-8", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" },
});
