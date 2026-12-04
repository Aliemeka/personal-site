---
layout: ../../layouts/Project.astro
title: "Personal Portfolio"
description: "My personal site, rebuilt as a desktop OS: pages open as windows you can drag, resize, minimise and maximise, over an ASCII portrait of me that ripples under your cursor. Built with Astro and Tailwind CSS, in four colour themes."
summary: "This site, built with Astro"
category: "Apps"
image:
  url: "https://res.cloudinary.com/emekadinary/image/upload/q_59/v1796375632/Projects%20Screenshot/portfolio-home.webp"
  alt: "The site's desktop: app icons down both sides, with the Home window open in front of the Projects window"
pubDate: "2026-12-04"
author: "Emeka Allison"
tags: ["Astro", "Tailwind CSS", "TypeScript", "WebGL", "Web Animations API"]
---

# Personal Portfolio - A Website With Personality

This site is my portfolio, blog and resume. In 2026 I rebuilt it to feel like a desktop operating system: pages open as windows you can drag, resize, minimise and maximise, sitting over an ASCII-art portrait of me that ripples when you move your mouse. It's built with Astro and Tailwind CSS, and the source is on [GitHub](https://github.com/Aliemeka/personal-site).

## Where It Started

The previous version of the site was clean and dark: a big "Builder, Teacher, Instructor and Creator." headline, a short intro, a black-and-white photo of me and my social links running down the side. It had a nice entrance animation, dark mode and generous spacing.

But it lacked personality. Swap out the name and the photo, and it could have been anyone's portfolio.

![The original site: a large "Builder, Teacher, Instructor and Creator." headline on a dark background, a short intro, and a black-and-white photo of Emeka in the corner](https://res.cloudinary.com/emekadinary/image/upload/c_scale,w_1600/q_59/v1742975725/Projects%20Screenshot/Emeka-site_x8lw9p.webp "The old site: clean and dark, but it could have been anyone's.")

## Finding the Idea

So my goal was simple: give the site some personality.

I went through a lot of portfolios looking for inspiration, but it all came to a head when I landed on [PostHog's website](https://posthog.com), on their careers page to be specific, while I was applying for a job there. The whole site behaves like a desktop OS. App icons run down both sides of the screen, and pages open as windows on top of a playful illustrated landscape. It felt fun to explore while still being useful, and I knew straight away that was the feeling I wanted.

![PostHog's homepage: app icons down both sides of a grassy illustrated desktop, with the homepage open in a window in the middle](https://res.cloudinary.com/emekadinary/image/upload/c_scale,w_1600/f_auto,q_auto/v1796376803/Projects%20Screenshot/posthog-screenshot.png "PostHog's website, where everything opens in a window on a desktop.")

## Design Philosophy

Before building anything, I settled on a few principles:

- **Keep the content, change the container.** Most of the copy from the old site carried over. The personality comes from how you move around it.
- **Familiar beats clever.** Everyone already knows how a desktop works: icons, windows, a taskbar, and buttons to close, minimise and maximise. There's nothing to learn.
- **Every window is still a real page.** Each one has its own URL, works without JavaScript, and can be shared, bookmarked and indexed by search engines.
- **Make it unmistakably mine.** My face in the background, the weather where I live in the corner, and themes to choose from.
- **Calm, not noisy.** Translucent windows with a light blur, Young Serif for headings and Figtree for body text, and animations that ease rather than bounce.

### Sketching It Out

I sketched the layouts in [Excalidraw](https://excalidraw.com) before writing any code: the desktop, with icons on the left and right, my portrait in the middle and the weather and copyright in the corner; the Projects window, with a list of projects beside a preview; and later the Lobby. Keeping them rough meant I could try ideas quickly and throw them away just as fast.

![Excalidraw sketches: the desktop with icons on both sides and a portrait in the middle, two versions of the Projects window, and the Lobby window](https://res.cloudinary.com/emekadinary/image/upload/c_scale,w_1600/f_auto,q_auto/v1796377052/Projects%20Screenshot/ex-sketches.png "My Excalidraw sketches for the desktop, the Projects window and the Lobby.")

## Making Windows Work

Astro builds plain static pages, so the challenge was turning navigation between pages into windows opening on a desktop, without rebuilding the site as a single-page app.

- **Every page renders as a desktop.** All pages share one layout, `MainLayout.astro`, which draws the desktop with a single window holding that page's content. Open any URL directly and you get that page, already in a window.
- **Links open windows.** A small window manager (`desktop.ts`) intercepts clicks on internal links, fetches the page, pulls out the window's content and drops it into a new window. Pages are cached and prefetched when you hover over an icon, so windows open almost instantly. If a fetch fails, it falls back to a normal page load.
- **The URL follows the focused window.** Focusing a window updates the address bar with `history.replaceState`, and opening one adds a history entry, so the back and forward buttons bring the right windows back.
- **Scripts need a little help.** Browsers don't run scripts inside HTML that's been injected into a page. Anything interactive, like the highlighted table of contents, the code copy buttons, the photo carousels and the Lobby's garden, exposes an `init` function that the window manager calls every time it fills a window. Where possible, I made features work with CSS alone instead.

### Many Windows at Once

- Each section gets its own window, so you can have About, Projects and a blog post open side by side. New windows cascade so they don't land exactly on top of each other.
- Clicking or tabbing into a window brings it to the front.
- The top bar doubles as a taskbar, with a button for every open window. Click one to bring it forward, click the active one to minimise it, and click a minimised one to restore it.
- Window positions and sizes are remembered for the rest of your visit, and windows are kept on screen when the browser is resized.

### Minimise, Maximise and Resize

- **Minimise** shrinks the window down into its taskbar button with a zoom animation, built with the Web Animations API. Restoring it zooms back out from the same spot.
- **Maximise** fills the desktop. Double-clicking the title bar does the same.
- **Resize** by dragging the window's bottom-right corner, and **move** it by dragging the title bar.
- On phones, windows fill the screen and the maximise button is hidden.
- Some windows are **locked**. The 404 page opens full screen and can only be closed, and it closes itself as soon as you open another page.

### Accessibility

- Windows are labelled dialogs that can take focus, so keyboard and screen reader users land inside the window they opened.
- Every window control is a real button with a label, like "Minimise window" or "Restore window".
- Escape closes the focused window, and focus goes back to the desktop icon that opened it.
- Taskbar buttons announce whether their window is the active one.
- If your system asks for reduced motion, the zoom animations and the Lobby's garden animation are switched off.

![A blog post open in a maximised window, with its table of contents down the right-hand side](https://res.cloudinary.com/emekadinary/image/upload/c_scale,w_1600/q_60/v1796376377/Projects%20Screenshot/portfolio-fullscreen_rryeq1.webp "A blog post in a maximised window.")

## The UI

The top bar holds my name, the taskbar and the theme picker. The desktop icons are filled [Tabler Icons](https://tabler.io/icons), and the footer shows the local time and the current weather in Enugu, fetched from [Open-Meteo](https://open-meteo.com) and refreshed every 15 minutes.

### The ASCII Ripple Background

The background is a portrait of me drawn entirely in text characters. Move your mouse across it and the letters ripple away from the cursor, then flow back into place. It's rendered with a WebGL fragment shader:

1. **A grid of cells.** The desktop is divided into character cells, each 7 by 12 pixels.
2. **The photo becomes brightness values.** My photo is drawn onto a tiny canvas with one pixel per cell and converted to greyscale. It's then auto-levelled, stretching its own brightness range so the darkest 2% of pixels become black and the brightest 2% become white, so my features read clearly. The result is uploaded to the GPU as a texture.
3. **A glyph atlas.** The characters ` .,:;i1tfLCG08@`, ordered from lightest to densest, are drawn once onto a canvas and uploaded as a second texture.
4. **Picking a letter.** For every pixel on screen, the shader works out which cell it's in, looks up that cell's brightness and draws the matching character. Cells outside the portrait show a faint dot.
5. **Ripples.** As the mouse moves, a ripple is recorded every 70 milliseconds, as long as the mouse has moved at least 18 pixels, with up to ten alive at once. In the shader, each ripple is a ring spreading outwards, and pixels near the ring are displaced along it, fading out over 2.4 seconds. The cursor also pushes nearby letters away. Because the displacement changes where each cell samples from, the letters look like they're sliding aside and flowing back.
6. **Resting.** When the mouse leaves, the push eases out and the ripples fade. Once everything has settled, the animation loop stops completely, so an idle desktop costs nothing.

On touch screens, a tap sends out a ripple. The colours come from the active theme, and light themes invert the mapping so darker areas get the denser characters. On phones, the portrait fits between the icons at the top and the footer at the bottom.

![Screen recording of the desktop: the cursor moves over Emeka's ASCII portrait, and the letters swirl and ripple away from it](https://res.cloudinary.com/emekadinary/image/upload/f_auto/v1796381076/Projects%20Screenshot/portfolio-bg-effect_bcflwd.gif "Moving the cursor across the portrait sends ripples through the letters.")

### The Projects Window

I designed the Projects window to mimic PostHog's careers window. There, open roles are grouped by team in a list on the left, and the role you pick is described on the right.

![PostHog's careers window: a "Who's hiring?" banner above a list of roles grouped by team, with the selected role's details beside it](https://res.cloudinary.com/emekadinary/image/upload/c_scale,w_1600/f_auto,q_auto/v1796377142/Projects%20Screenshot/posthog-career.png "PostHog's careers window, the inspiration for my Projects window.")

Mine groups projects into Apps and Tools, each with its name and a one-line summary. Picking one shows a preview with its screenshot, tags, description and a link to the full write-up, and the write-up keeps the sidebar so you can hop between projects. Since scripts don't run inside windows, the sidebar is built from hidden radio buttons: choosing a project checks one, and CSS shows the matching preview, with no JavaScript at all.

![The Projects window: apps and tools listed in a sidebar, with Spit.sh selected and its screenshot, tags and description shown alongside](https://res.cloudinary.com/emekadinary/image/upload/c_scale,w_1600/f_auto,q_auto/v1796377321/Projects%20Screenshot/portfolio-project-screen.png "My Projects window, with Spit.sh selected.")

## Colour Themes

There are four themes, picked from the menu in the top-right corner. Your choice is saved, and a tiny inline script applies it before the page draws, so there's no flash of the wrong theme.

- **Dark** (the default): deep navy, with light text and a soft white ASCII portrait.
- **Light**: crisp white and slate.
- **Candy**: pink and purple.
- **Glim**: soft cream with forest greens.

Under the hood, each theme redefines Tailwind's slate colour scale and a handful of my own colour variables: text, muted text, window glass, accents and the ASCII colours. Components never hard-code a colour, so the same markup works in every theme.

![The Light theme: About and Resume windows open on a white desktop with dark slate text](https://res.cloudinary.com/emekadinary/image/upload/c_scale,w_1600/f_auto,q_auto/v1796375697/Projects%20Screenshot/portfolio-light-mode.png "Light theme.")

![The Candy theme: the same windows in pinks, with deep plum text](https://res.cloudinary.com/emekadinary/image/upload/c_scale,w_1600/f_auto,q_auto/v1796375764/Projects%20Screenshot/portfolio-candy-mode.png "Candy theme.")

![The Glim theme: the same windows on a soft cream desktop with forest-green text and icons](https://res.cloudinary.com/emekadinary/image/upload/c_scale,w_1600/f_auto,q_auto/v1796375848/Projects%20Screenshot/portfolio-glim-mode.png "Glim theme.")

## The Resume

My resume used to live on Notion, and the site just linked out to it. It worked, but it meant sending people off my site to a page that looked nothing like it, and keeping two places up to date whenever something changed.

So I brought it home. The resume is now its own window, opened from the CV icon on the desktop, with buttons to download it as a PDF or print it.

- **One source of truth.** The content lives in a single data file, `src/data/resume.ts`: my roles, open-source work, projects, skills and education. One component turns that data into the resume, so I only ever update it in one place.
- **Two looks from the same component.** In its window, the resume follows whichever theme you're using. There's also a print version at `/resume/print`, plain black on white and sized for A4 paper, which is what the Print button opens. It's kept out of search results and the sitemap.
- **A generated PDF.** A small script opens the print version in a headless Chromium browser with Playwright and saves it as `resume.pdf`, which the Download button serves. Updating the PDF is a single command, so it never drifts out of date with the page.
- **Clean page breaks.** Print rules keep each heading on the same page as what follows it and never split a bullet point across pages, while letting long roles flow onto the next page rather than leaving big gaps.

## Bugs Along the Way

- **Buttons that did nothing on iPhone.** Close and minimise worked everywhere except iOS Safari. Every tap on a window brought it to the front, and that rebuilt the taskbar from scratch. iOS has a rule that if new tappable elements appear while your finger is down, the tap probably revealed hover content, so it cancels the click. The fix was to update the taskbar buttons in place instead of rebuilding them, and to do nothing at all when you tap a window that's already in front.
- **Windows stuck half-minimised.** On slow devices, the minimise animation could lag so far behind that it never reported finishing, leaving windows stranded mid-animation. Now a window finishes minimising when its animation ends or shortly after it should have, whichever comes first.
- **Builds that failed without a network connection.** Astro was downloading every remote image at build time just to measure it, so the build broke whenever Cloudinary was unreachable. Giving each image an explicit width and height fixed it.
- **A carousel that overshot the window.** The photo carousels on the About page extend to the edge of the window, but they measured that edge while the window was still playing its pop-in animation, so they spilled past it. Measuring with layout positions, which ignore animations, fixed it.

## Tools

- **[Astro](https://astro.build)**: static site generation, with blog posts and projects written in Markdown.
- **[Tailwind CSS](https://tailwindcss.com) v4**: styling, with container queries so content adapts to the window's size rather than the screen's.
- **TypeScript**: the window manager, the ASCII background and everything else interactive.
- **WebGL** and the **Web Animations API**: the ripple background and the window animations.
- **[Tabler Icons](https://tabler.io/icons)**, and **Young Serif** with **Figtree** from Google Fonts.
- **[Cloudinary](https://cloudinary.com)**: hosting and resizing images.
- **[Open-Meteo](https://open-meteo.com)**: the weather in the footer.
- **[Excalidraw](https://excalidraw.com)**: the sketches.
- **[Playwright](https://playwright.dev)**: driving Chromium and WebKit to screenshot every change at desktop and phone sizes.
- **[Claude Code](https://claude.com/claude-code)**: my coding partner for the rebuild. I'd describe a feature or share a sketch, often by voice, and Claude Code would build it, check it in real browsers and iterate with me until it felt right.
- **[Herdr](https://github.com/ogulcancelik/herdr)**: a terminal workspace for running coding agents side by side, which kept my Claude Code sessions organised.

## Everything Else

- **The 404 page.** A full-screen window where a low-resolution ASCII version of me bounces around like the old DVD screensaver.
- **The Lobby.** Books I love, a few great finds, an ASCII garden that slowly grows to lofi beats, and a very important video for wisdom.
- **RSS.** Blog posts and selected projects are available as a feed at `/rss.xml`.

## Source Code

The full source code for this site is on [GitHub](https://github.com/Aliemeka/personal-site), where you can see how it's built and borrow ideas for your own portfolio.
