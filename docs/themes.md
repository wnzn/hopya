# Creating And Sharing Themes

Open **Account settings → Appearance**. Themes are styling documents, separate
from light/dark/system color mode and workspace data. They are stored in this
browser, not synchronized between devices or included in workspace backups.

## Create, Edit, Import And Export

- Select **Hopya Classic**, **Hopya Next** or **Hopya Barebones**. Classic preserves
  the original look; Next supplies the ObsidianUI shell and view styling;
  Barebones is a neutral, square-edged, shadow-free starting point.
- Select a built-in and click **Create a theme** to edit a copy. Built-ins cannot
  be overwritten or removed. Custom themes offer **Edit theme** and **Duplicate
  theme**. Names, descriptions, both palettes, radii, elevation and local font
  stacks can be edited without changing application code.
- Expand a color group and edit its hex value or use the color picker. Select
  **Light** or **Dark** to edit that palette independently. A blank value inherits
  its base layout. These editor controls do not change your color-mode choice.
- **Save and use theme** validates and applies the result without replacing
  task/editor components. Unsaved theme edits are not applied live. Cancel asks
  before discarding; failed saves leave the draft open. Unsaved theme drafts are
  held in tab memory only, so **Export draft** before navigating away. Draft
  exports preserve unfinished/invalid values as JSON without applying them;
  correct those values before importing the file. Saved-theme exports are valid
  portable documents.
- **Export theme** downloads a versioned `.theme.json` file, including both
  palettes and metadata. **Import theme JSON** validates one local file and adds
  it to the catalogue without activating it. Existing IDs—including built-in
  IDs—are copied to a new unique ID, never silently replaced.
- **Download barebones template** provides the actual built-in starting file at
  [`/themes/barebones.json`](../apps/web/src/pages/themes/barebones.json.ts).
  The authoring schema is available at `/themes/schema.json`. Both are public,
  application-owned JSON, with no account/workspace data.
- Keep at most **12 custom themes**, each at most **64 KiB**; the browser library
  is bounded to **256 KiB**. Export files are your backup and cross-device
  transfer mechanism. Removing an active custom theme selects Classic without
  changing color mode or tasks.

Open tabs update when the catalogue or selection changes. Saving an editor
draft checks its original document against current browser storage; detected
stale edits require exporting the draft or cancelling/reopening. This is a
best-effort browser preference guard, not a multi-user transactional service.
Unavailable/full storage does not pretend an import/save succeeded. Corrupt
saved libraries are left untouched and fall back to built-ins; the explicit
**Reset custom theme library** control requires confirmation and affects only
that browser's custom themes. Export any open draft first.

## Version 1 Document

```json
{
  "format": "hopya-theme",
  "version": 1,
  "id": "my-purple-theme",
  "name": "My purple theme",
  "description": "A minimal theme with a purple accent.",
  "layout": "barebones",
  "palettes": {
    "light": { "signal": "#7c3aed", "on-signal": "#ffffff" },
    "dark": { "signal": "#7c3aed", "on-signal": "#ffffff" }
  },
  "metrics": {
    "controlRadius": 4,
    "panelRadius": 8,
    "popoverRadius": 8,
    "elevation": "subtle",
    "font": "system"
  }
}
```

Required fields are `format`, `version`, `id`, `name`, `layout`, `palettes` and
`metrics`. Description and author are optional. IDs are 1–48 lowercase letters,
digits or hyphens, beginning with a letter. Name is at most 80 characters,
description 500 and author 120. Unknown fields and unsupported versions are
rejected; associate `/themes/schema.json` in your editor rather than adding an
unsupported `$schema` field to the document.

`layout` selects the application's trusted `classic`, `next` or `barebones`
structure. Palette objects are partial overrides; both `light` and `dark` must
be present, even when empty. Download Barebones or export a built-in to get a
complete palette instead of assembling one manually.

Supported token groups are **Accents**, **Surfaces and text**, **Sidebar**,
**Feedback and schedules**, **Default status indicators**, **Documents** and
**Next layout details**. The editor and JSON schema expose every supported key.
The canonical registry is
[`theme-definitions.ts`](../apps/web/src/lib/theme-definitions.ts).

Colors use `#rrggbb`. Only `scrim`, `sidebar-line`, `next-menu` and
`next-menu-highlight` also accept `#rrggbbaa`. Next-detail tokens are specific to
the Next layout. Core text pairs (`ink`/`surface`, `ink`/`paper`,
`ink-soft`/`surface`, `sidebar-ink`/`sidebar`, `on-signal`/`signal`) must have at
least **4.5:1** contrast in both resolved palettes. The focus token also needs
**3:1** against paper, surface and sidebar; custom skins use it for sidebar
focus as well. This is a minimum guard, not
a substitute for checking all states, images and actual rendered contrast.

Metrics are optional overrides inside the required `metrics` object:

| Setting | Allowed values |
| --- | --- |
| `controlRadius` | Integer 0–16 px |
| `panelRadius`, `popoverRadius` | Integer 0–24 px |
| `elevation` | `none`, `subtle`, `raised` |
| `font` | `system`, `serif`, `mono` (local stacks only) |

Themes cannot contain scripts, HTML, arbitrary CSS, selectors, font URLs,
external assets or executable extensions. Values are allowlisted before being
applied through CSS properties. Theme imports do not upload files or alter
permissions, task data, configured status/tag/option colors, calculations,
rendering bounds or the standalone public landing page.

## Extending The Application

For a new shipped palette, add a `ThemeDocument` to `BUILTIN_THEMES` in
`theme-definitions.ts`, using an existing layout. The picker, downloads,
early initializer and custom-theme validator use that registry—there is no
second picker list or per-palette CSS selector to update. Existing CSS retains
structural skins and no-JavaScript fallbacks; the shared token path paints both
built-in and imported palettes before hydration.

For a new token, add it to `THEME_TOKEN_GROUPS` and consume its `--token-name`
CSS variable in the relevant component styling. The editor, import allowlist
and JSON schema update from the same registry. New structural layouts require
reviewed application CSS/code, not an untrusted theme-file plugin. Keep focus,
selection, mobile targets and permission boundaries independent of theme data.

Current verification is non-browser: focused theme/storage/round-trip tests,
web typecheck and production output checks. Visual/editor interaction and
mobile behavior still require an owner-authorized browser check.
