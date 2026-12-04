# AGENTS.md

Emeka Allison's personal site (emekaallison.com): an Astro 5 + Tailwind CSS v4 site styled as a desktop OS. Pages open as draggable windows over an ASCII-art background.

## Commands

Use Yarn, not npm (the repo has a `yarn.lock`).

- `yarn dev`: dev server at http://localhost:4321
- `yarn build`: production build into `dist/`
- `yarn preview`: serve the build
- `npx tsc --noEmit -p .`: type-check (there are no tests or linter)
- `node scripts/build-resume-pdf.mjs`: regenerate `public/resume.pdf` from `/resume/print` while the site is running

## How the desktop works

- `src/layouts/MainLayout.astro` is the shell: the top bar, the desktop icons, the ASCII background and one server-rendered window. Every page uses it and passes props such as `windowTitle`, `width`, `fit`, `maximized` and `locked`.
- `src/scripts/desktop.ts` is the window manager. Clicking an internal link fetches that page, pulls out its `[data-window-content]` and injects it into a window. It also handles the URL, the taskbar, dragging, z-order, minimize/maximize and remembered positions.
- **Scripts in a page never run when it's opened in a window.** Anything interactive must either work with CSS alone (see the radio-input tabs in `projects/index.astro` and `lobby.astro`), or export an `initX(root)` function from `src/scripts/` and be called from `desktop.ts` in both `fill()` and the initial-window setup, like `initCarousels` and `initLobby`.
- The window manager also adopts the styles of fetched pages. Global styles are imported in `MainLayout.astro`.

## Where things live

- Site config (title, tagline, weather location): `src/config.ts`
- Blog posts: `src/pages/blog/*.md`. A filename starting with `_` is a draft: it gets no page and is left out of the blog list and RSS.
- Projects: `src/pages/projects/*.md`. Frontmatter sets the sidebar `category` and `summary`, and `rss: true` adds a project to the feed. The list is built in `src/projects.ts`.
- Resume content: `src/data/resume.ts`
- Lobby content (books, finds, YouTube IDs): `src/data/lobby.ts`
- RSS feed: `src/pages/rss.xml.js`
- Icons: `src/components/TablerIcon.astro` holds inline Tabler icon paths. Add new ones there; there's no icon package.

## Styling

- Themes (Dark, Light, Candy, Glim) are set by `<html data-theme>` and defined in `src/styles/themes.css`. They remap Tailwind's slate colours and define tokens such as `--ink`, `--ink-muted`, `--fg-rgb`, `--accent-a` and `--accent-b`. Use these, not hard-coded colours, so every theme works.
- Window content sizes itself with container queries (`@container`, `@2xl:` etc.), not viewport media queries, because windows can be resized.
- Hover styles on touch-reachable controls go inside `@media (hover: hover)`. In the window manager, don't rebuild DOM on `pointerdown`: iOS Safari drops the click if tappable elements appear mid-tap.
- Fonts: Young Serif for headings, Figtree for body text.

## Images

Most images are hosted on Cloudinary (`res.cloudinary.com/emekadinary`). Use URL transforms such as `c_scale,w_1600` and `q_auto`. Give remote images an explicit `width` and `height`, so the build doesn't fetch them to measure them.

## Writing

Copy on the site is in Emeka's own voice, often dictated. Keep his meaning, fix speech-to-text slips, and don't invent facts about him. Check `src/data/resume.ts` for names, dates and places.
