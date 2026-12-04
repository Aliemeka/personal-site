# emekaallison.com

My personal site: a portfolio, blog and resume, styled as a desktop OS. Pages open as draggable windows over an ASCII-art portrait that ripples under your cursor.

Built with [Astro](https://astro.build) and [Tailwind CSS](https://tailwindcss.com).

## Features

- Windows you can drag, resize, minimize and maximize, with a taskbar, and URLs that follow the focused window
- Four themes: Dark, Light, Candy and Glim
- A WebGL ASCII background
- Blog, projects, resume (with a downloadable PDF) and a Lobby with books, an ASCII garden and some wisdom
- RSS feed at `/rss.xml` and a sitemap

## Getting started

```sh
yarn install
yarn dev        # http://localhost:4321
yarn build      # production build in dist/
yarn preview    # serve the build
```

To regenerate `public/resume.pdf`, run `node scripts/build-resume-pdf.mjs` while the site is running.

## Project structure

```
src/
├── pages/        # routes: blog posts and projects are Markdown here
├── layouts/      # MainLayout.astro is the desktop shell
├── components/
├── scripts/      # desktop.ts is the window manager
├── styles/       # themes.css holds the theme tokens
├── data/         # resume and Lobby content
└── config.ts     # site title, tagline, weather location
```

See [AGENTS.md](AGENTS.md) for how the window manager works and the project's conventions.

## Credit

The blog styling started from [Bear Blog](https://github.com/HermanMartinus/bearblog/).
