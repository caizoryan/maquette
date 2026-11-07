// Animated page scroll on requestAnimationFrame, so its speed and curve are ours to tune
// rather than the browser's `behavior: 'smooth'`.

// Tweak these: how long a scroll takes, and how it eases in and out.
export const SCROLL_DURATION = 1400; // ms
export const scrollEase = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2); // ease-in-out cubic

const CANCEL_EVENTS = ['wheel', 'touchstart', 'keydown', 'mousedown'];
let active = null;

// Scrolls so `element`'s top sits `offset` px below the top of the window. The target is
// measured every frame, so it still lands if the layout shifts mid-scroll. Any wheel, touch,
// key or click from the visitor stops it where it is.
export function scrollToElement(element, { offset = 0, duration = SCROLL_DURATION, ease = scrollEase } = {}) {
  active?.cancel();
  const targetY = () => element.getBoundingClientRect().top + window.scrollY - offset;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo(0, targetY());
    return { cancel() {}, finished: Promise.resolve(true) };
  }

  const startY = window.scrollY;
  let startTime = null;
  let frame = null;
  let finish;
  const finished = new Promise((resolve) => { finish = resolve; });

  const stop = (completed) => {
    cancelAnimationFrame(frame);
    CANCEL_EVENTS.forEach((type) => window.removeEventListener(type, cancel));
    if (active === controller) active = null;
    finish(completed);
  };
  const cancel = () => stop(false);
  const step = (now) => {
    startTime ??= now;
    const progress = Math.min(1, (now - startTime) / duration);
    window.scrollTo(0, startY + (targetY() - startY) * ease(progress));
    if (progress < 1) frame = requestAnimationFrame(step);
    else stop(true);
  };

  const controller = { cancel, finished };
  CANCEL_EVENTS.forEach((type) => window.addEventListener(type, cancel, { passive: true }));
  frame = requestAnimationFrame(step);
  active = controller;
  return controller;
}
