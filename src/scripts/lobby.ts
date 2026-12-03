/**
 * The Lobby window (src/pages/lobby.astro). Sections switch with CSS; this
 * starts and stops what each one needs:
 *
 * - Watch Grass Grow: the ASCII garden animates and the lofi stream plays.
 * - Video for wisdom: the video loads and plays.
 *
 * YouTube players are only created while their section is open, and removed
 * when you leave it, so nothing keeps playing in the background. Picking the
 * section is a click, which lets the browser start the video with sound.
 */
export function initLobby(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>("[data-lobby]:not([data-lobby-ready])").forEach(setup);
}

function setup(lobby: HTMLElement) {
  lobby.dataset.lobbyReady = "";
  const radios = [...lobby.querySelectorAll<HTMLInputElement>(".lobby-radio")];
  const garden = createGarden(lobby.querySelector<HTMLElement>("[data-garden]")!);
  let open = "";

  const show = (section: string) => {
    if (section === open) return;
    lobby.querySelector(`[data-panel="${open}"]`)?.querySelectorAll<HTMLElement>("[data-embed]").forEach(unmount);
    lobby.querySelector(`[data-panel="${section}"]`)?.querySelectorAll<HTMLElement>("[data-embed]").forEach(mount);
    if (section === "garden") garden.start();
    else garden.stop();
    open = section;
  };

  radios.forEach((radio) => radio.addEventListener("change", () => radio.checked && show(radio.value)));
  // The section open when the page loads (Books) needs nothing started, so
  // don't autoplay anything until someone picks a section.
  open = radios.find((radio) => radio.checked)?.value ?? "";
}

function mount(slot: HTMLElement) {
  if (slot.querySelector("iframe")) return;
  const iframe = document.createElement("iframe");
  iframe.src = `https://www.youtube-nocookie.com/embed/${slot.dataset.embed}?autoplay=1&rel=0&playsinline=1`;
  iframe.title = slot.dataset.embedTitle ?? "YouTube video";
  iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.allowFullscreen = true;
  slot.append(iframe);
}

function unmount(slot: HTMLElement) {
  slot.replaceChildren();
}

/* ------------------------------------------------------------ garden */

const COLS = 60;
const ROWS = 16;
const GROUND = ROWS - 1; // soil
const GRASS = ROWS - 2; // swaying grass
const BASE = ROWS - 3; // where stems start
const FRAME_MS = 500; // grass sways every frame
const GROW_EVERY = 2; // plants change every other frame (~1s)

type Plant = {
  x: number;
  height: number; // full stem height in rows
  grown: number; // rows grown so far
  speed: number; // growth ticks per row
  ticks: number;
  stage: "growing" | "bud" | "bloom" | "wither";
  stageLeft: number; // ticks left in bud/bloom
  flower: string;
  hue: "a" | "b";
  leafSide: number; // 0 or 1: which side the first leaf grows on
};

const FLOWERS = ["@", "*", "&", "%", "o"];
const SOIL = ".,:;'`";

function createGarden(pre: HTMLElement) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const rand = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
  const soil = Array.from({ length: COLS }, () => SOIL[rand(0, SOIL.length - 1)]);
  let plants: Plant[] = [];
  let frame = 0;
  let timer = 0;

  const seed = (grownFraction = 0): Plant | null => {
    const taken = plants.map((p) => p.x);
    const free = Array.from({ length: COLS - 4 }, (_, i) => i + 2).filter((x) => taken.every((t) => Math.abs(t - x) >= 4));
    if (!free.length) return null;
    const height = rand(3, BASE - 2);
    return {
      x: free[rand(0, free.length - 1)],
      height,
      grown: Math.floor(height * grownFraction),
      speed: rand(2, 5),
      ticks: 0,
      stage: "growing",
      stageLeft: 0,
      flower: FLOWERS[rand(0, FLOWERS.length - 1)],
      hue: Math.random() < 0.5 ? "a" : "b",
      leafSide: rand(0, 1),
    };
  };

  const fill = (fullyGrown: boolean) => {
    plants = [];
    for (let i = 0; i < 9; i++) {
      const plant = seed(fullyGrown ? 1 : Math.random() * 0.7);
      if (!plant) break;
      if (fullyGrown) plant.stage = "bloom";
      plants.push(plant);
    }
  };

  const grow = () => {
    for (const p of plants) {
      if (++p.ticks < p.speed) continue;
      p.ticks = 0;
      if (p.stage === "growing" && ++p.grown >= p.height) {
        p.stage = "bud";
        p.stageLeft = rand(3, 6);
      } else if (p.stage === "bud" && --p.stageLeft <= 0) {
        p.stage = "bloom";
        p.stageLeft = rand(30, 70);
      } else if (p.stage === "bloom" && --p.stageLeft <= 0) {
        p.stage = "wither";
      } else if (p.stage === "wither") {
        p.grown--;
      }
    }
    plants = plants.filter((p) => p.grown >= 0);
    // Keep the garden going: sometimes plant a new seed in a free spot.
    if (plants.length < 9 && Math.random() < 0.2) {
      const plant = seed();
      if (plant) plants.push(plant);
    }
  };

  const draw = () => {
    const chars = Array.from({ length: ROWS }, () => Array<string>(COLS).fill(" "));
    const kinds = Array.from({ length: ROWS }, () => Array<string>(COLS).fill(""));
    const put = (row: number, col: number, ch: string, kind: string) => {
      if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;
      chars[row][col] = ch;
      kinds[row][col] = kind;
    };

    for (const p of plants) {
      const withered = p.stage === "wither";
      // Stem, from the ground up, with leaves on alternating sides.
      for (let h = 0; h < p.grown; h++) {
        const row = BASE - h;
        put(row, p.x, withered ? ":" : "|", withered ? "dry" : "stem");
        if (h >= 1 && h < p.grown - 1 && h % 2 === 1) {
          const right = (Math.floor(h / 2) + p.leafSide) % 2 === 0;
          put(row, p.x + (right ? 1 : -1), right ? "/" : "\\", withered ? "dry" : "leaf");
        }
      }
      // The tip: a sprout while growing, then a bud, then the flower.
      const top = BASE - p.grown;
      if (p.stage === "growing") put(top, p.x, p.grown === 0 ? "." : ",", "leaf");
      else if (p.stage === "bud") put(top, p.x, "o", "leaf");
      else if (p.stage === "bloom") {
        put(top, p.x, p.flower, `flower-${p.hue}`);
        if (p.flower === "o" || p.flower === "*") {
          put(top, p.x - 1, "(", `flower-${p.hue}`);
          put(top, p.x + 1, ")", `flower-${p.hue}`);
        }
      } else if (p.grown > 0) put(top, p.x, ".", "dry");
    }

    // Grass: a slow wave rolling across, then the soil.
    const blades = [",", "'", '"', "'", ",", "."];
    for (let col = 0; col < COLS; col++) {
      if (chars[GRASS][col] === " ") {
        const phase = Math.floor(col * 0.6 + frame * 0.5);
        put(GRASS, col, blades[((phase % blades.length) + blades.length) % blades.length], "grass");
      }
      put(GROUND, col, soil[col], "soil");
    }

    let html = "";
    for (let row = 0; row < ROWS; row++) {
      let run = "";
      let runKind = "";
      for (let col = 0; col < COLS; col++) {
        const kind = kinds[row][col];
        if (kind !== runKind) {
          html += wrap(run, runKind);
          run = "";
          runKind = kind;
        }
        run += escape(chars[row][col]);
      }
      html += wrap(run, runKind) + (row < ROWS - 1 ? "\n" : "");
    }
    pre.innerHTML = html;
  };

  const tick = () => {
    // The window was closed or its content replaced: stop for good.
    if (!pre.isConnected) return stop();
    if (document.hidden) return;
    frame++;
    if (frame % GROW_EVERY === 0) grow();
    draw();
  };

  const start = () => {
    if (timer) return;
    if (reduceMotion.matches) {
      fill(true);
      draw();
      return;
    }
    if (!plants.length) fill(false);
    draw();
    timer = window.setInterval(tick, FRAME_MS);
  };

  const stop = () => {
    window.clearInterval(timer);
    timer = 0;
  };

  // Draw once up front so the panel isn't empty before it's opened.
  fill(false);
  draw();
  return { start, stop };
}

const wrap = (text: string, kind: string) => (text && kind ? `<span class="g-${kind}">${text}</span>` : text);
const escape = (ch: string) => (ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : ch === "&" ? "&amp;" : ch);
