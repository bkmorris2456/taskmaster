# Ursus frontend design

Taskmaster uses the Ursus v1.0 dark palette and typography across Big List, Categories, Date, the fallback page, and the PWA status surfaces. The desktop sidebar becomes a three-link strip below 768 CSS pixels. Both layouts expose all three routes.

## Tokens and typography

| Palette token   | Value     | Role                                                              |
| --------------- | --------- | ----------------------------------------------------------------- |
| Obsidian        | `#0B0F0E` | Canvas, fields, secondary action fill, browser and PWA theme      |
| Forest Charcoal | `#151C19` | Workspace and nested section surfaces                             |
| Graphite        | `#222B27` | Elevated sections, editing panels, selected and disabled surfaces |
| Nordic Green    | `#527D65` | Active navigation marker and card border accent                   |
| Sage            | `#80A98B` | Keyboard focus, interactive hover, spinner and status accents     |
| Silver          | `#D6D9D5` | Taskmaster wordmark                                               |
| Off-White       | `#E9EDE9` | Primary text                                                      |
| Cool Gray       | `#9AA6A0` | Secondary text and metadata                                       |
| Slate Green     | `#35433B` | Subtle borders and dividers                                       |

Semantic CSS properties map the palette to surfaces, text, controls and interactions. A future light theme can override those properties without redefining component styles. The primary control fill is `#466F58` for a 4.83:1 contrast ratio with Off-White. Hover uses Obsidian on Sage at 7.32:1. Cool Gray on Graphite is 5.78:1. The stronger `#697C71` control border achieves 3.27:1 against Graphite. The existing light red error color remains paired with error text and live alert semantics.

Clash Display Semibold sets the wordmark and headings. Satoshi Regular and Bold cover body text, metadata and controls. The three unmodified Fontshare WOFF2 files total about 66 kB. Vite serves them from the application origin with system fallbacks during loading. Workbox precaches them as public assets alongside the app shell.

Fontshare's [ITF Free Font License](https://www.fontshare.com/licenses/itf-ffl) permits self-hosting on the licensee's own application. The files are for Taskmaster's own use. Anyone reusing the source for another application should obtain their own copy from the foundry. [Clash Display](https://www.fontshare.com/fonts/clash-display) · [Satoshi](https://www.fontshare.com/fonts/satoshi)

## Components and interaction

- Shared CSS classes style primary and secondary actions, disabled controls, fields, native disclosures, section cards and task rows. Task rows use compact dividers and wrap text and actions on narrow screens. Category and date sections use elevated surfaces with a modest border and hover treatment.
- React Router owns Back and Forward, direct links and refresh. The route indicator follows `aria-current` in 220 ms. Entering a primary view fades and slides in over 240 ms while the existing route focus runs immediately. Filters, inline editors and disclosures remain local interactions. Native confirmation prompts retain their original triggers.
- Button feedback uses 150 ms and section hover uses 180 ms. The local workspace spinner rotates once per second while storage is opening and disappears as soon as loading resolves. Reduced motion disables the indicator, view and hover animations and leaves a static loading indicator with its status text.
- The standard build still shows the production isolation message. The existing synthetic preview remains explicitly labeled and continues to store task data and the outbox in IndexedDB. The public asset precache is the only service worker policy change. There are no new dependencies.

## Validation

- `npm run check` passed type checking, ESLint, Prettier, 180 Vitest tests and the standard production build.
- `npm run test:e2e` passed all 71 cases across desktop Chromium, mobile Chromium emulation and the standard production boundary. The suite builds both previews and covers local task and organization operations, query preferences, recurrence, IndexedDB rollback and restart, route and focus behavior, reduced motion, offline font loading, and exclusion of API responses from Cache Storage.
- Chromium screenshot and overflow checks covered populated Big List, Categories and Date at 320, 768 and 1440 CSS pixels. They also checked the fallback route and its recovery link. The visual check and the route regression collected no browser console errors.
- The first Playwright attempts hit loopback sandbox restrictions and missing NSPR/NSS libraries. The successful run used loopback permission and Ubuntu libraries extracted under `/tmp`. No system packages were installed.
- Firefox, WebKit, physical mobile devices and assistive-technology testing were outside this run. This frontend has no sign-in or Supabase API client. Production isolation was exercised in the browser. Native Supabase certification was outside the frontend redesign run because it creates database fixtures and the redesign leaves Auth and database code alone.
