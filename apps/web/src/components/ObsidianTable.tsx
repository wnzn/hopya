"use client";

import type { ComponentProps } from "react";

/* Adapted from https://www.obsidianui.dev/r/table.json (2026-10-10).
   Copyright (c) 2026 ObsidianUI — MIT; see THIRD_PARTY_NOTICES.md.
   Native props (including React 19 refs) pass through unchanged. Hopya owns the
   existing scroll containers; an extra upstream wrapper would break sticky
   spreadsheet gutters. Utility styles live in themes-views.css, Next-only. */
export function Table(props: ComponentProps<"table">) {
  return <table data-slot="table" {...props} />;
}
export function TableHeader(props: ComponentProps<"thead">) {
  return <thead data-slot="table-header" {...props} />;
}
export function TableBody(props: ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" {...props} />;
}
export function TableFooter(props: ComponentProps<"tfoot">) {
  return <tfoot data-slot="table-footer" {...props} />;
}
export function TableRow(props: ComponentProps<"tr">) {
  return <tr data-slot="table-row" {...props} />;
}
export function TableHead(props: ComponentProps<"th">) {
  return <th data-slot="table-head" {...props} />;
}
export function TableCell(props: ComponentProps<"td">) {
  return <td data-slot="table-cell" {...props} />;
}
