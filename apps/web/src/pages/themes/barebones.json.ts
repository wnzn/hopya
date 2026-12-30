import type { APIRoute } from "astro";
import { BUILTIN_THEMES } from "../../lib/theme-definitions";

// Public, developer-owned template only. Never includes browser/account data.
export const GET: APIRoute = () => new Response(JSON.stringify(BUILTIN_THEMES.find(theme => theme.id === "barebones"), null, 2) + "\n", {
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Disposition": 'attachment; filename="hopya-barebones.theme.json"',
    "Cache-Control": "public, max-age=3600",
    "X-Content-Type-Options": "nosniff",
  },
});
