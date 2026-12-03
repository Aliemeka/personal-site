/**
 * Carousels (src/components/Carousel.astro). The track is a native
 * scroll-snap container, so swiping and trackpad scrolling work on their own.
 * A mouse has no sideways gesture, so this adds dragging. It also measures
 * how far the track can bleed past the text column; when every photo fits,
 * the carousel is marked static and there's nothing to drag.
 */
export function initCarousels(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>("[data-carousel]:not([data-carousel-ready])").forEach(setup);
}

function setup(carousel: HTMLElement) {
  carousel.dataset.carouselReady = "";
  const track = carousel.querySelector<HTMLElement>("[data-carousel-track]")!;
  const slides = [...track.children] as HTMLElement[];

  // Let the track run on to the right edge of the window (or page), so the
  // next photo shows alongside the first instead of the photos shrinking.
  // Measured with layout offsets, which ignore the window's pop-in scale.
  const scroller = carousel.closest<HTMLElement>("[data-window-body]") ?? document.documentElement;
  const overflows = () => track.scrollWidth - track.clientWidth > 1;
  const layout = () => {
    const right = leftOf(carousel) - leftOf(scroller) - scroller.clientLeft + carousel.offsetWidth;
    const bleed = Math.max(0, Math.floor(scroller.clientWidth - right));
    carousel.style.setProperty("--carousel-bleed", `${bleed}px`);
    carousel.classList.toggle("is-static", !overflows());
  };
  layout();
  // Re-measure when the window resizes and when the column itself changes
  // width (e.g. once web fonts load and 65ch settles).
  const observer = new ResizeObserver(layout);
  observer.observe(scroller);
  observer.observe(carousel);

  // Where the track can rest: each photo's start, capped at the end of the
  // track (the last photo may never reach the left edge).
  const stops = () => {
    const max = track.scrollWidth - track.clientWidth;
    const first = slides[0]?.offsetLeft ?? 0;
    return [...new Set(slides.map((slide) => Math.min(max, slide.offsetLeft - first)))];
  };
  const nearest = (list: number[], x: number) =>
    list.reduce((best, stop, i) => (Math.abs(stop - x) < Math.abs(list[best] - x) ? i : best), 0);

  // Drag, then snap to the nearest photo (or the next one after a quick flick).
  track.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !overflows()) return;
    e.preventDefault();
    const startX = e.clientX;
    const startLeft = track.scrollLeft;
    const startStop = nearest(stops(), startLeft);
    const startTime = performance.now();
    track.setPointerCapture(e.pointerId);
    track.classList.add("is-dragging");

    const move = (ev: PointerEvent) => {
      track.scrollLeft = startLeft - (ev.clientX - startX);
    };
    const end = (ev: PointerEvent) => {
      track.removeEventListener("pointermove", move);
      track.removeEventListener("pointerup", end);
      track.removeEventListener("pointercancel", end);
      track.classList.remove("is-dragging");
      const dx = ev.clientX - startX;
      const flick = Math.abs(dx) > 30 && performance.now() - startTime < 300;
      const list = stops();
      const target = flick ? startStop - Math.sign(dx) : nearest(list, track.scrollLeft);
      track.scrollTo({ left: list[Math.max(0, Math.min(list.length - 1, target))], behavior: "smooth" });
    };
    track.addEventListener("pointermove", move);
    track.addEventListener("pointerup", end);
    track.addEventListener("pointercancel", end);
  });
}

/** An element's left edge in page layout, ignoring CSS transforms. */
function leftOf(el: HTMLElement) {
  let x = 0;
  for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft + (node === el ? 0 : node.clientLeft);
  }
  return x;
}
