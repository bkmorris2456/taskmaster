# Ursus frontend design

Taskmaster uses the Ursus v1.0 dark palette and typography across Big List, Categories, Date, the fallback page, and the PWA status surfaces. A centered, single-column workspace places the wordmark and quick capture above the three view segments and shared task panel at every viewport width.

## Tokens and typography

| Palette token   | Value     | Role                                                          |
| --------------- | --------- | ------------------------------------------------------------- |
| Obsidian        | `#0B0F0E` | Canvas, fields, secondary action fill, browser and PWA theme  |
| Forest Charcoal | `#151C19` | Task panel and task dialog                                    |
| Graphite        | `#222B27` | Selected, hovered and disabled surfaces                       |
| Nordic Green    | `#527D65` | Active control marker                                         |
| Sage            | `#80A98B` | Keyboard focus, interactive hover, spinner and status accents |
| Silver          | `#D6D9D5` | Taskmaster wordmark                                           |
| Off-White       | `#E9EDE9` | Primary text                                                  |
| Cool Gray       | `#9AA6A0` | Secondary text and metadata                                   |
| Slate Green     | `#35433B` | Subtle borders and dividers                                   |

Semantic CSS properties map the palette to surfaces, text, controls and interactions. A future light theme can override those properties without redefining component styles. The primary control fill is `#466F58` for a 4.83:1 contrast ratio with Off-White. Hover uses Obsidian on Sage at 7.32:1. Cool Gray on Graphite is 5.78:1. The stronger `#697C71` control border achieves 3.27:1 against Graphite. The existing light red error color remains paired with error text and live alert semantics.

Clash Display Semibold sets the wordmark and headings. Satoshi Regular and Bold cover body text, metadata and controls. The three unmodified Fontshare WOFF2 files total about 66 kB. Vite serves them from the application origin with system fallbacks during loading. Workbox precaches them as public assets alongside the app shell.

Fontshare's [ITF Free Font License](https://www.fontshare.com/licenses/itf-ffl) permits self-hosting on the licensee's own application. The files are for Taskmaster's own use. Anyone reusing the source for another application should obtain their own copy from the foundry. [Clash Display](https://www.fontshare.com/fonts/clash-display) · [Satoshi](https://www.fontshare.com/fonts/satoshi)

## Components and interaction

- The task toolbar keeps Active, Completed, All and search visible. Filters reveals Deleted, sort, advanced criteria and reset. Its count reflects additional criteria, a custom sort and Deleted status. Category and date sections use dividers and share the same task row as Big List.
- QuickAdd submits the title through the existing local create command. TaskDialog hosts the shared TaskForm for editing, category/group capture and creation with details. Keyboard focus enters the title field and returns to the opener, with the task list as a fallback. Existing draft and transaction guards continue to protect edits and in-flight writes.
- React Router owns Back, Forward, direct links and refresh. Route changes focus the selected view segment. All three segments use the same horizontal layout and at least 44 CSS pixels of height.
- The local-only warning and pending change count remain above the task rows. Feedback, undo, storage errors and application availability retain their visible and accessible controls. The standard build displays the workspace restriction and the synthetic preview continues to use its dedicated IndexedDB workspace.

## Validation

- The untouched baseline passed 180 Vitest tests and 71 Playwright cases.
- `npm run check` passed TypeScript, ESLint, Prettier, all 180 Vitest tests and the standard production build. `npm run test:e2e` built both previews and passed all 75 cases on desktop Chromium, mobile Chromium emulation, and the production boundary. The added coverage checks duplicate capture and dialog focus. Existing cases cover draft protection, offline operation, storage rollback, recurrence, and production isolation.
- Populated Big List, Categories and Date fit at 320, 390, 768 and 1440 CSS pixels. The advanced filters and task dialog fit at each size, the capture field stayed aligned across routes, and the browser reported zero page errors. Before and after screenshots are under `/tmp/taskmaster-visual`. Firefox, WebKit, physical devices, and assistive technology are outside this Chromium verification. Application sign-in and client cloud synchronization are staged separately. The redesign changes presentation code only, so the previously certified native Supabase stack does not require recertification for this work.

## Compact navigation and motion

The view segments are centered and sized by their labels. Each segment keeps a 44 CSS pixel hit target. The task pane caps its height at about ten standard rows and uses a lower viewport-relative limit on short screens. Its toolbar and matching count sit above the scroll region. Categories and date headings share that region with tasks, so taller rows and grouped views may show fewer than ten rows at once. Scroll positions are restored per view for the current workspace session. Workspace status contains the local-only warning and pending change count. Storage and offline-setup failures stay in the main UI.

The shared stylesheet uses 100 ms press feedback, 170 ms control transitions, 200 ms view and dialog transitions, and 220 ms disclosures. The primary and status selections share sliding indicators. Navigation keeps the workspace subscription, capture field and toolbar mounted. Row motion follows confirmed local changes, so a filter change or unrelated snapshot update does not replay entrances. Browsers with support for native disclosure and dialog transitions animate those controls. Reduced motion makes state changes immediate.

The matching count includes rows outside the scroll viewport. Date grouped by completion counts only tasks that have a current completion, including with All selected.
