# Development

Use Node.js 22.12 or later and npm. Install the lockfile dependencies with `npm ci`, then run `npm run dev`. On Windows PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`.

| Command                     | Purpose                                                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run dev`               | Run the Next.js development server                                                                          |
| `npm run build`             | Build the app for production                                                                                |
| `npm run start`             | Serve the production build locally                                                                          |
| `npm run typecheck`         | Run TypeScript type checking (`tsc --noEmit`)                                                               |
| `npm run lint`              | Run Oxlint with React, TypeScript, and Next.js rules                                                        |
| `npm run lint:fix`          | Apply safe Oxlint fixes                                                                                     |
| `npm run lint:eslint`       | Run the remaining Next.js ESLint checks                                                                     |
| `npm run lint:all`          | Run Oxlint, Next.js ESLint, and Tailwind CSS lint                                                           |
| `npm run lint:tailwind`     | Check Tailwind utilities against the app theme                                                              |
| `npm run lint:tailwind:fix` | Apply available Tailwind CSS lint fixes                                                                     |
| `npm run format`            | Format project files and sort Tailwind classes                                                              |
| `npm run format:check`      | Check formatting                                                                                            |
| `npm run test:unit`         | Run Vitest unit tests (`tests/unit/`)                                                                       |
| `npm run test:unit:watch`   | Run Vitest in interactive watch mode                                                                        |
| `npm run test:e2e`          | Run Playwright E2E tests (`tests/e2e/`) against the production build (`npm run build` first)                |
| `npm run test:e2e:ui`       | Open Playwright interactive UI mode                                                                         |
| `npm run mascot:optimize`   | Optimize raw mascot sprite sheets in `public/mascots/raw`                                                   |
| `npm run mascot:add`        | Generate five WebPs, upload all 5 to R2 first, add the mascot with `v` hash, and archive originals          |
| `npm run mascot:update`     | Replace an existing mascot's artwork, upload all 5 to R2 first, back up locally, and refresh its `v` hash   |
| `npm run mascot:sync-r2`    | Sync, audit (`--check`), or verify live CDN bytes (`--verify-cdn`) across all mascot tiers on Cloudflare R2 |

The [VS Code workspace settings](../.vscode/settings.json) configure Oxfmt on save and point Tailwind IntelliSense at the global stylesheet. The workspace also includes tasks and Next.js debug profiles. In local development (`NODE_ENV === "development"`), [`src/app/layout.tsx`](../src/app/layout.tsx) loads [React Scan](https://react-scan.com/) (`auto.global.js`) for live FPS and render-highlight diagnostics; it is excluded from production builds.

Tailwind lint uses [`src/app/globals.css`](../src/app/globals.css) and checks source under `src/`. The CLI and IntelliSense share class extraction settings for `className`, `cn`, `clsx`, and `cva`. Canonical class suggestions and conflicts are warnings by default. Review these even when the command exits successfully. Preview available fixes with `npm run lint:tailwind -- --dry-run`. Oxfmt handles class ordering. See [Tailwind CSS lint rules](../AGENTS.md#tailwind-css-lint) for the project conventions.

Project agent skills live in [`.agents/skills/`](../.agents/skills/), with upstream sources, revisions, and content hashes tracked in [`skills-lock.json`](../skills-lock.json) (ignored by Oxfmt). The [load-project-context](../.agents/skills/load-project-context/SKILL.md) and [sync-and-push](../.agents/skills/sync-and-push/SKILL.md) skills come from [`nmrisrl11/nmrisrl-skills`](https://github.com/nmrisrl11/nmrisrl-skills) (`optimize-mascot` is repository-local). From the repository root, run `npx skills install` to restore locked revisions, `npx skills check` to check for updates, or `npx skills update` to install updates.

## Testing and CI

- **Git hooks (`lefthook.yml`):** Installed automatically via `npm install` (`prepare` runs `lefthook install`, or run `npx lefthook install` manually). `pre-commit` runs Oxlint, ESLint, Tailwind CSS lint, and Oxfmt (`--check`) in parallel on staged files; `pre-push` runs `npm run typecheck` and `npm run test:unit` in parallel. Run hooks manually with `npx lefthook run pre-commit` or `npx lefthook run pre-push --force`, or bypass once with `LEFTHOOK=0` or `--no-verify`.
- **Unit tests (`tests/unit/`):** Run `npm run test:unit` (or `npm run test:unit:watch`) using Vitest (`vitest.config.mts`, `jsdom`, `vmThreads` pool) and React Testing Library to cover catalog integrity, asset URLs, series/sprite helpers, and client hooks.
- **E2E tests (`tests/e2e/`):** Run `npx playwright install chromium` once locally, build the app with `npm run build`, and run `npm run test:e2e` (or `npm run test:e2e:ui` for interactive trace inspection). The shared Playwright fixture (`tests/e2e/fixtures.ts`) intercepts mascot `.webp` requests in memory so E2E runs cleanly without Cloudflare R2 credentials or local gitignored WebPs.
- **GitHub Actions CI & Vercel deploys (`.github/workflows/ci.yml`, `vercel.json`):** Pull requests and pushes to `main` run `lint-and-unit` and `build-and-e2e` in parallel with npm, `.next/cache`, and Playwright Chromium caching. Automatic un-gated Vercel Git deployments are disabled via `vercel.json`; on `main` pushes with `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID` configured in GitHub repository secrets, CI builds once via `vercel build --prod`, runs Playwright against that build, packs `.vercel` and `.next` (excluding `.next/cache`) to preserve symlinks, and deploys directly with `vercel deploy --prebuilt --prod`. Keep `NEXT_PUBLIC_R2_ASSETS_URL` non-sensitive in Vercel so `vercel pull` fetches it cleanly.

## Icon conventions

Icons are provided by `lucide-react`. Follow these conventions across all components:

- **Canonical `*Icon` exports**: Import icons directly using the `Icon` suffix (e.g. `import { HomeIcon, SearchIcon, CheckIcon } from "lucide-react"`).
- **No import aliases**: Do not use import renaming aliases such as `import { Home as HomeIcon }` or `import { Check as CheckIcon }`. Lucide React exports canonical `*Icon` variants directly; always import those directly instead.
- **No unsuffixed icon imports**: Avoid importing bare icon names such as `Home` or `Search` to prevent naming collisions with domain models or components and maintain consistent symbol naming throughout the codebase.
- **Type annotations**: Use `type LucideIcon` imported directly from `lucide-react` when passing icon components as props or defining icon maps.
- **Third-party component additions**: When adding or updating shadcn components, inspect the imports and update any generated unsuffixed icon imports to match this rule.

## Corner-shape conventions

Squircle corners are provided by `@toolwind/corner-shape` paired with the `@custom-variant squircle` feature query (`@supports (corner-shape: squircle)`) in [`src/app/globals.css`](../src/app/globals.css). Because CSS `corner-shape: squircle` (`superellipse(2)`) cuts ~46% less off each corner than a circular arc of the same radius, follow these rules across all surfaces:

- **Use the fallback + shape + bump triad**: Always combine a baseline `rounded-*` fallback, `corner-squircle`, and a scaled-up `squircle:rounded-*` utility (`~1.6×–2×` larger). Do not leave bare `rounded-* corner-squircle` without a `squircle:` bump, and do not inflate the baseline `rounded-*` fallback to look right only in Chromium.
- **Follow the balanced radius scale**:
  - Controls, inputs, and default buttons: `rounded-lg corner-squircle squircle:rounded-2xl` (compact `sm` / `xs` controls: `squircle:rounded-xl`)
  - Cards, menus, popovers, tab lists, and code blocks: `rounded-xl corner-squircle squircle:rounded-3xl`
  - Dialogs and drawers: `rounded-2xl corner-squircle squircle:rounded-[32px]` (use directional utilities such as `rounded-t-2xl squircle:rounded-t-[32px]` on drawers)
  - Gallery tiles: `rounded-3xl corner-squircle squircle:rounded-[44px]`
  - Square (`1:1`) icon containers, portrait frames, and compact square corner buttons: `rounded-lg` or `rounded-2xl` paired with `corner-squircle squircle:rounded-full`
- **Keep `squircle:rounded-full` strictly for `1:1` squares**: Never apply `squircle:rounded-full` to rectangular cards, dialogs, or full-width buttons. Keep plain `rounded-full` (without `corner-squircle`) for intentional circles, status badges, and pills.
- **Reuse primitive defaults**: Shared primitives in [`src/components/ui`](../src/components/ui) (`Button`, `CodeBlock`, `Dialog`, `Drawer`, `DropdownMenu`, `Input`, `Popover`, `Select`, `Tabs`) already include `corner-squircle` and default `squircle:rounded-*` radii; avoid repeating `corner-squircle` on callers unless overriding a radius.
- **Match concentric nesting**: Subtract padding on nested pairs for both fallback (`outer - gap`) and native squircle (`outer - ~1.84 × gap`), e.g. `rounded-xl p-1 squircle:rounded-3xl` wrapping `rounded-lg squircle:rounded-xl`, or `rounded-xl p-1.5 squircle:rounded-3xl` wrapping `rounded-md squircle:rounded-xl`.
- **Third-party component additions**: When adding or updating shadcn/ui components, audit generated `rounded-*` classes and add `corner-squircle` + `squircle:rounded-*` before committing.

See [Corner shapes in the brand guide](BRAND.md#corner-shapes) and [AGENTS.md](../AGENTS.md#corner-shapes) for reference.

## Environment variables

Copy `.env.example` to `.env.local` to customize settings during local development.

| Variable                    | Scope            | Purpose                                                                                                                                                             | Default / Fallback                                                          |
| --------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `ANIBOOP_URL`               | Build / Server   | Official public URL (e.g. `https://aniboop.nmrisrl.dev`). Required in production builds for canonical metadata, sitemap generation, and search engine indexability. | Unset in local dev and preview builds (`noindex, follow`).                  |
| `NEXT_PUBLIC_R2_ASSETS_URL` | Client / Browser | Base public origin for Cloudflare R2 holding all mascot WebPs (`previews/`, `gallery-sheets/`, `sheets/`) (e.g. `https://aniboop-assets.nmrisrl.dev`).              | When unset, falls back to local `/mascots/*` files for offline development. |

See the [SEO and site discovery guide](SEO.md) for domain verification and the [R2 storage guide](R2_STORAGE.md) for Cloudflare R2 setup, CORS, and sync workflows.

The [gallery assets guide](GALLERY_ASSETS.md#adding-a-mascot) covers Python requirements, adding a mascot, and regenerating individual assets.

## PostHog analytics

AniBoop’s Vercel **Production** environment uses the shared PostHog project token (`phc_…`) as the server-side `POSTHOG_PROJECT_TOKEN`. Set `POSTHOG_HOST=https://eu.i.posthog.com` for EU Cloud. US Cloud defaults to `https://us.i.posthog.com`. These variables take effect on the next deployment. Leave the token unset to disable delivery. `npm run dev` skips capture in the browser. Vercel Preview can receive the browser’s export POST, then exits before forwarding it. The Playwright server starts with an empty token.

Open **AniBoop Exports** in the shared PostHog project. The dashboard has export totals, daily exports, export options, and top characters. Each insight sets its own rolling 30-day window and includes `WHERE properties.app = 'aniboop'` in its SQL editor. The Dashboard Filters menu does not show the SQL predicate. DoomBooth’s export history uses the separate `booth_export` event.

| Event                        | Breakdowns                                                                         |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `aniboop_sheet_download`     | `sheet_type`, `format`, `requested_size`, `character_id`, `series`, or `selection` |
| `aniboop_sticker_export`     | `method` (`download`, `copy`, or `share`), `character_id`, or `series`             |
| `aniboop_component_download` | `format` (`tsx`)                                                                   |

After a production deployment, start one sprite sheet download and check PostHog’s live events for `aniboop_sheet_download` with `app=aniboop`. **Download both** emits one event per sheet started. `format` reflects the actual PNG or WebP output and `requested_size` reflects the selected resolution, including when a smaller fallback is served. The event measures the handoff to the browser’s download manager. Check live events to verify ingestion before relying on dashboard totals.
