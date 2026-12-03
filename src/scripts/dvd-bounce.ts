/**
 * DVD-screensaver bounce. Any element marked [data-bounce] drifts around its
 * parent, bouncing off the edges and changing colour on every hit. A hit that
 * lands (near enough) in a corner shows the parent's [data-bounce-corner]
 * element for a moment.
 *
 * Window content is injected as HTML, so its own <script>s never run; the
 * window manager calls initBounce() whenever a window's content changes.
 */

const SPEED = 150; // px per second
const CORNER_SLACK = 8; // px: how close to the other wall still counts as a corner

export function initBounce(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-bounce]").forEach((el) => {
    if (el.dataset.bounceStarted) return;
    el.dataset.bounceStarted = "true";
    start(el);
  });
}

function start(el: HTMLElement) {
  const stage = el.parentElement;
  if (!stage) return;
  const corner = stage.querySelector<HTMLElement>("[data-bounce-corner]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let x = -1;
  let y = -1;
  let vx = SPEED * (Math.random() < 0.5 ? -1 : 1);
  let vy = SPEED * 0.75 * (Math.random() < 0.5 ? -1 : 1);
  let hue = Math.floor(Math.random() * 360);
  let last = performance.now();
  let cornerTimer = 0;

  const recolor = () => {
    hue = (hue + 70 + Math.floor(Math.random() * 150)) % 360;
    el.style.setProperty("--bounce-hue", `${hue}deg`);
  };

  const celebrate = () => {
    if (!corner) return;
    corner.classList.remove("is-visible");
    void corner.offsetWidth; // restart the animation
    corner.classList.add("is-visible");
    clearTimeout(cornerTimer);
    cornerTimer = window.setTimeout(() => corner.classList.remove("is-visible"), 1600);
  };

  recolor();

  const step = (now: number) => {
    if (!el.isConnected) return; // window closed or navigated away
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    const maxX = stage.clientWidth - el.offsetWidth;
    const maxY = stage.clientHeight - el.offsetHeight;

    // Only move while visible (a minimized window has no size).
    if (maxX > 0 && maxY > 0) {
      if (x < 0 || y < 0) {
        x = Math.random() * maxX;
        y = Math.random() * maxY;
      }

      if (reduceMotion.matches) {
        x = maxX / 2;
        y = maxY / 2;
      } else {
        x += vx * dt;
        y += vy * dt;

        let hitX = false;
        let hitY = false;
        if (x <= 0) [x, vx, hitX] = [0, Math.abs(vx), true];
        else if (x >= maxX) [x, vx, hitX] = [maxX, -Math.abs(vx), true];
        if (y <= 0) [y, vy, hitY] = [0, Math.abs(vy), true];
        else if (y >= maxY) [y, vy, hitY] = [maxY, -Math.abs(vy), true];

        if (hitX || hitY) {
          recolor();
          const nearX = x <= CORNER_SLACK || x >= maxX - CORNER_SLACK;
          const nearY = y <= CORNER_SLACK || y >= maxY - CORNER_SLACK;
          if (nearX && nearY) celebrate();
        }
      }

      // Stay inside the stage if the window was resized.
      x = Math.min(Math.max(x, 0), maxX);
      y = Math.min(Math.max(y, 0), maxY);
      el.style.transform = `translate(${x}px, ${y}px)`;
    }

    requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}
