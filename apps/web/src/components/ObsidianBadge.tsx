import type { ComponentProps } from "react";

/* Adapted from https://www.obsidianui.dev/r/badge.json (2026-10-10).
   Copyright (c) 2026 ObsidianUI — MIT; see THIRD_PARTY_NOTICES.md.
   Hopya keeps its configured, contrast-aware colors and existing classes.
   No Slot/asChild behavior is needed for these non-interactive badges. */
export function Badge(props: ComponentProps<"span">) {
  return <span data-slot="badge" {...props} />;
}
