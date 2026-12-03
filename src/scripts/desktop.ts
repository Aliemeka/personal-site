/**
 * Desktop window manager.
 *
 * Every page renders the desktop shell with its own content inside a window.
 * Once the page has loaded, links to other pages are intercepted: the page is
 * fetched, its window content is pulled out, and it is shown in a window
 * instead of doing a full navigation. Each top-level section (home, about,
 * projects, blog) gets one window; links inside a section navigate within
 * that section's window. The URL always reflects the focused window, so
 * links are shareable and the back/forward buttons work.
 */

import { initBounce } from "./dvd-bounce";

type Page = {
  html: string;
  title: string;
  docTitle: string;
  width: number;
  fit: boolean;
  maximized: boolean;
  locked: boolean;
};

type Win = {
  key: string;
  url: string;
  title: string;
  docTitle: string;
  el: HTMLElement;
  body: HTMLElement;
  titleEl: HTMLElement;
  tocObserver?: IntersectionObserver;
};

const SECTION_LABELS: Record<string, string> = {
  home: "Home",
  about: "About",
  projects: "Projects",
  blog: "Blog",
  socials: "Socials",
  hobbies: "Hobbies",
  lobby: "Lobby",
};

const CASCADE_OFFSET = 28;
const EDGE_GRAB = 80; // px of a window that must stay on screen when dragged

const mobile = window.matchMedia("(max-width: 767px)");
const wins = new Map<string, Win>();
const order: string[] = [];
const pageCache = new Map<string, Promise<Page>>();
const pending = new Map<string, number>();

let desktop: HTMLElement;
let layer: HTMLElement;
let taskbar: HTMLElement;
let template: HTMLTemplateElement;
let defaultTitle = document.title;
let active: Win | null = null;
let zTop = 10;
let navCounter = 0;

export function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

export function keyFor(path: string): string {
  return path.split("/").filter(Boolean)[0] || "home";
}

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

/* ---------------------------------------------------------------- pages */

function pageFromContent(content: HTMLElement, docTitle: string): Page {
  return {
    html: content.outerHTML,
    title: content.dataset.title || docTitle,
    docTitle,
    width: Number(content.dataset.width) || 720,
    fit: content.dataset.fit === "true",
    maximized: content.dataset.maximized === "true",
    locked: content.dataset.locked === "true",
  };
}

/** Copy over any stylesheets the fetched page needs that this one lacks. */
function adoptStyles(doc: Document) {
  const hrefs = new Set(
    [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map((l) => l.href),
  );
  const inline = new Set([...document.querySelectorAll("style")].map((s) => s.textContent));

  doc.head.querySelectorAll<HTMLElement>('link[rel="stylesheet"], style').forEach((node) => {
    if (node instanceof HTMLLinkElement) {
      const href = new URL(node.getAttribute("href") ?? "", location.href).href;
      if (hrefs.has(href)) return;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      document.head.append(link);
      hrefs.add(href);
    } else if (!inline.has(node.textContent)) {
      document.head.append(node.cloneNode(true));
      inline.add(node.textContent);
    }
  });
}

function loadPage(path: string): Promise<Page> {
  let page = pageCache.get(path);
  if (!page) {
    page = fetch(path, { headers: { Accept: "text/html" } }).then(async (res) => {
      // A 404 still returns the desktop's "not found" page, which opens in a window.
      const isHtml = res.headers.get("content-type")?.includes("text/html");
      if ((!res.ok && res.status !== 404) || !isHtml) {
        throw new Error(`Cannot open ${path} in a window (${res.status})`);
      }
      const doc = new DOMParser().parseFromString(await res.text(), "text/html");
      const content = doc.querySelector<HTMLElement>("[data-window-content]");
      if (!content) throw new Error(`${path} has no window content`);
      adoptStyles(doc);
      return pageFromContent(content, doc.title);
    });
    page.catch(() => pageCache.delete(path));
    pageCache.set(path, page);
  }
  return page;
}

/* -------------------------------------------------------------- windows */

function register(el: HTMLElement): Win {
  const win: Win = {
    key: el.dataset.key!,
    url: el.dataset.url || "/",
    title: "",
    docTitle: document.title,
    el,
    body: el.querySelector<HTMLElement>("[data-window-body]")!,
    titleEl: el.querySelector<HTMLElement>("[data-window-title]")!,
  };

  el.addEventListener("pointerdown", () => focus(win), { capture: true });

  el.querySelector(".window-controls")!.addEventListener("click", (e) => {
    const action = (e.target as Element).closest<HTMLElement>("[data-action]")?.dataset.action;
    if (action === "close") close(win);
    else if (action === "minimize") minimize(win);
    else if (action === "maximize") toggleMaximize(win);
  });

  enableDrag(win);
  wins.set(win.key, win);
  order.push(win.key);
  return win;
}

function fill(win: Win, path: string, page: Page) {
  win.body.innerHTML = page.html;
  win.body.scrollTop = 0;
  win.url = path;
  win.title = page.title;
  win.docTitle = page.docTitle;
  win.titleEl.textContent = page.title;
  win.el.dataset.url = path;
  win.el.setAttribute("aria-label", page.title);
  initToc(win);
  initBounce(win.body);
  addCopyButtons(win.body);
}

function createWindow(key: string, path: string, page: Page): Win {
  const el = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
  el.removeAttribute("data-template");
  el.dataset.key = key;
  el.style.setProperty("--win-w", `${page.width}px`);
  if (page.fit) el.dataset.fit = "true";
  if (page.locked) el.dataset.locked = "true";
  layer.append(el);

  const win = register(el);
  fill(win, path, page);
  if (page.maximized) setMaximized(win, true);
  const others = [...wins.values()].filter((w) => w !== win && !isMinimized(w)).length;
  place(win, (others % 6) * CASCADE_OFFSET);
  return win;
}

/** Centre a window on the desktop (plus a cascade offset) using px left/top. */
function place(win: Win, offset = 0) {
  if (mobile.matches) return; // CSS makes windows fill the screen on phones
  const { el } = win;
  const dw = desktop.clientWidth;
  const dh = desktop.clientHeight;
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const left = clamp((dw - w) / 2 + offset, 0, Math.max(0, dw - w));
  const top = clamp((dh - h) / 2 + offset, 0, Math.max(0, dh - h));
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  el.dataset.placed = "";
}

function keepInView(win: Win) {
  const { el } = win;
  if (!("placed" in el.dataset) || mobile.matches) return;
  const left = clamp(el.offsetLeft, EDGE_GRAB - el.offsetWidth, desktop.clientWidth - EDGE_GRAB);
  const top = clamp(el.offsetTop, 0, Math.max(0, desktop.clientHeight - 40));
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}

const isMinimized = (win: Win) => win.el.classList.contains("is-minimized");

function topmost(except?: Win): Win | null {
  let best: Win | null = null;
  for (const w of wins.values()) {
    if (w === except || isMinimized(w)) continue;
    if (!best || Number(w.el.style.zIndex || 0) > Number(best.el.style.zIndex || 0)) best = w;
  }
  return best;
}

function setActive(win: Win | null) {
  if (active && active !== win) active.el.classList.remove("is-active");
  active = win;
  if (win) {
    win.el.classList.add("is-active");
    win.el.style.zIndex = String(++zTop);
  }
}

const isNotFound = (win: Win) => !!win.body.querySelector("[data-not-found]");

function focus(win: Win, { updateUrl = true } = {}) {
  win.el.classList.remove("is-minimized");
  if (active !== win) setActive(win);
  // Moving on to any other page dismisses the 404 window.
  for (const other of [...wins.values()]) {
    if (other !== win && isNotFound(other)) close(other);
  }
  if (updateUrl) syncUrl("replace");
  render();
}

function close(win: Win) {
  win.tocObserver?.disconnect();
  win.el.remove();
  wins.delete(win.key);
  order.splice(order.indexOf(win.key), 1);
  if (active === win) {
    active = null;
    setActive(topmost());
  }
  syncUrl("replace");
  render();
}

const isLocked = (win: Win) => "locked" in win.el.dataset;

function minimize(win: Win) {
  if (isLocked(win)) return;
  win.el.classList.add("is-minimized");
  win.el.classList.remove("is-active");
  if (active === win) {
    active = null;
    setActive(topmost(win));
  }
  syncUrl("replace");
  render();
}

function toggleMaximize(win: Win) {
  if (mobile.matches || isLocked(win)) return;
  setMaximized(win, !win.el.classList.contains("is-maximized"));
}

function setMaximized(win: Win, maximized: boolean) {
  win.el.classList.toggle("is-maximized", maximized);
  const btn = win.el.querySelector<HTMLElement>('[data-action="maximize"]')!;
  btn.setAttribute("aria-label", maximized ? "Restore window" : "Maximize window");
  btn.title = maximized ? "Restore" : "Maximize";
}

function enableDrag(win: Win) {
  const { el } = win;
  const handle = el.querySelector<HTMLElement>("[data-drag-handle]")!;

  handle.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || (e.target as Element).closest("button")) return;
    if (mobile.matches || el.classList.contains("is-maximized")) return;
    e.preventDefault();
    if (!("placed" in el.dataset)) place(win);

    const startX = e.clientX;
    const startY = e.clientY;
    const startLeft = el.offsetLeft;
    const startTop = el.offsetTop;
    handle.setPointerCapture(e.pointerId);
    el.classList.add("is-dragging");

    const move = (ev: PointerEvent) => {
      const left = startLeft + ev.clientX - startX;
      const top = startTop + ev.clientY - startY;
      el.style.left = `${clamp(left, EDGE_GRAB - el.offsetWidth, desktop.clientWidth - EDGE_GRAB)}px`;
      el.style.top = `${clamp(top, 0, Math.max(0, desktop.clientHeight - 40))}px`;
    };
    const end = () => {
      el.classList.remove("is-dragging");
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  });

  handle.addEventListener("dblclick", (e) => {
    if (!(e.target as Element).closest("button")) toggleMaximize(win);
  });
}

/* ---------------------------------------------------------- navigation */

function syncUrl(mode: "push" | "replace" | "none") {
  const url = active ? active.url : "/";
  document.title = active ? active.docTitle : defaultTitle;
  if (mode === "none" || normalizePath(location.pathname) === url) return;
  if (mode === "push") history.pushState({ desktop: true }, "", url);
  else history.replaceState({ desktop: true }, "", url);
}

function scrollToHash(win: Win, hash: string) {
  if (!hash || hash === "#") return;
  const id = decodeURIComponent(hash.slice(1));
  win.body.querySelector(`#${CSS.escape(id)}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function open(href: string, { push = true } = {}) {
  const url = new URL(href, location.href);
  const path = normalizePath(url.pathname);
  const key = keyFor(path);
  const existing = wins.get(key);

  if (existing && existing.url === path) {
    focus(existing, { updateUrl: false });
    syncUrl(push ? "push" : "none");
    scrollToHash(existing, url.hash);
    return;
  }

  const token = ++navCounter;
  pending.set(key, token);
  existing?.el.classList.add("is-loading");
  document.documentElement.classList.add("is-busy");

  let page: Page;
  try {
    page = await loadPage(path);
  } catch {
    location.assign(url.href); // fall back to a normal page load
    return;
  } finally {
    wins.get(key)?.el.classList.remove("is-loading");
    document.documentElement.classList.remove("is-busy");
  }

  // A newer navigation for this window started while we were loading.
  if (pending.get(key) !== token) return;
  pending.delete(key);

  let win = wins.get(key);
  if (win) fill(win, path, page);
  else win = createWindow(key, path, page);
  focus(win, { updateUrl: false });
  syncUrl(push ? "push" : "none");
  scrollToHash(win, url.hash);
}

function shouldIntercept(e: MouseEvent, a: HTMLAnchorElement, url: URL): boolean {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
    return false;
  }
  if ((a.target && a.target !== "_self") || a.hasAttribute("download") || "native" in a.dataset) {
    return false;
  }
  if (url.origin !== location.origin) return false;
  if (/\.[a-z0-9]+$/i.test(url.pathname)) return false; // files such as rss.xml
  return true;
}

function onDocumentClick(e: MouseEvent) {
  const a = (e.target as Element | null)?.closest?.("a[href]");
  if (!(a instanceof HTMLAnchorElement)) return;
  const url = new URL(a.href, location.href);
  if (!shouldIntercept(e, a, url)) return;

  // In-page anchors (e.g. table of contents) scroll inside their window.
  const winEl = a.closest<HTMLElement>("[data-window]");
  const win = winEl ? wins.get(winEl.dataset.key!) : undefined;
  if (url.hash && win && normalizePath(url.pathname) === win.url) {
    e.preventDefault();
    scrollToHash(win, url.hash);
    return;
  }

  e.preventDefault();
  void open(url.href);
}

/* ------------------------------------------------------------ chrome */

function render() {
  taskbar.replaceChildren(
    ...order.map((key) => {
      const win = wins.get(key)!;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "taskbar-item";
      btn.classList.toggle("is-active", win === active);
      btn.classList.toggle("is-minimized", isMinimized(win));
      btn.setAttribute("aria-pressed", String(win === active));
      const label = document.createElement("span");
      label.textContent = SECTION_LABELS[key] ?? win.title;
      btn.append(label);
      btn.title = win.title;
      btn.addEventListener("click", () => {
        if (win === active && !isLocked(win)) minimize(win);
        else focus(win);
      });
      return btn;
    }),
  );

  document.querySelectorAll<HTMLAnchorElement>("[data-desktop-icon]").forEach((icon) => {
    const key = keyFor(normalizePath(new URL(icon.href).pathname));
    icon.classList.toggle("is-open", wins.has(key));
  });
}

/** Highlight the table-of-contents entry for the heading in view. */
function initToc(win: Win) {
  win.tocObserver?.disconnect();
  win.tocObserver = undefined;
  const links = win.body.querySelectorAll<HTMLAnchorElement>(".toc a[data-slug]");
  if (!links.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        links.forEach((link) => {
          link.classList.toggle("is-current", link.dataset.slug === entry.target.id);
        });
      }
    },
    { root: win.body, rootMargin: "0px 0px -60% 0px", threshold: 0 },
  );

  links.forEach((link) => {
    const heading = win.body.querySelector(`#${CSS.escape(link.dataset.slug!)}`);
    if (heading) observer.observe(heading);
  });
  win.tocObserver = observer;
}

/** Give every code block in a write-up a "Copy" button. */
function addCopyButtons(root: HTMLElement) {
  root.querySelectorAll<HTMLPreElement>(".inner-blog pre").forEach((pre) => {
    if (pre.parentElement?.classList.contains("code-block")) return;
    const wrapper = document.createElement("div");
    wrapper.className = "code-block";
    pre.replaceWith(wrapper);
    wrapper.append(pre);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "code-copy";
    button.textContent = "Copy";
    button.setAttribute("aria-label", "Copy code to clipboard");
    wrapper.append(button);
  });
}

async function onCopyClick(e: MouseEvent) {
  const button = (e.target as Element | null)?.closest?.<HTMLButtonElement>(".code-copy");
  if (!button) return;
  const text = button.parentElement?.querySelector("pre")?.innerText.replace(/\n$/, "") ?? "";
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Selected"; // clipboard blocked: select the code for a manual copy
    const range = document.createRange();
    range.selectNodeContents(button.parentElement!.querySelector("pre")!);
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(range);
  }
  button.dataset.copied = "";
  setTimeout(() => {
    button.textContent = "Copy";
    delete button.dataset.copied;
  }, 1500);
}

function prefetch(e: Event) {
  const a = e.currentTarget as HTMLAnchorElement;
  const path = normalizePath(new URL(a.href).pathname);
  const win = wins.get(keyFor(path));
  if (win?.url !== path) loadPage(path).catch(() => {});
}

/* -------------------------------------------------------------- init */

export function initDesktop() {
  desktop = document.getElementById("desktop")!;
  layer = document.getElementById("windows")!;
  taskbar = document.getElementById("taskbar")!;
  template = document.getElementById("window-template") as HTMLTemplateElement;
  defaultTitle = document.body.dataset.homeTitle || document.title;

  const initial = layer.querySelector<HTMLElement>("[data-window]:not([data-template])");
  if (initial) {
    const win = register(initial);
    const content = initial.querySelector<HTMLElement>("[data-window-content]")!;
    const page = pageFromContent(content, document.title);
    win.title = page.title;
    pageCache.set(win.url, Promise.resolve(page));
    place(win);
    initToc(win);
    initBounce(win.body);
    addCopyButtons(win.body);
    setActive(win);
  }
  render();

  history.replaceState({ desktop: true }, "", location.href);
  window.addEventListener("popstate", () => void open(location.href, { push: false }));
  document.addEventListener("click", onDocumentClick);
  document.addEventListener("click", (e) => void onCopyClick(e));
  document.querySelectorAll("[data-prefetch]").forEach((a) => {
    a.addEventListener("pointerenter", prefetch);
    a.addEventListener("focus", prefetch);
  });
  window.addEventListener("resize", () => wins.forEach(keepInView));
}
