// Loading screen: draws the monogram outline (stroke end offset), then lifts the screen away
// while the landing scales 0.9 -> 1 and fades in. Every step uses the same in-out-quint curve.
// Loaded as its own module before main.js, so the draw starts while the page is still composing.

const EASE_IN_OUT_QUINT = 'cubic-bezier(0.86, 0, 0.07, 1)';
const DRAW_DELAY_MS = 1000; // blank white beat before the outline starts drawing
const DRAW_MS = 900;
const EXIT_MS = 800;

const root = document.documentElement;
const screen = document.querySelector('.loading-screen');
const outline = screen?.querySelector('.loading-screen-outline');

const finish = () => {
  if (root.classList.contains('is-loading')) {
    root.classList.remove('is-loading');
    document.dispatchEvent(new Event('loading-screen:exit'));
  }
  screen?.remove();
};

const pageReady = new Promise((resolve) => {
  // DOMContentLoaded waits for the deferred main.js module graph, so the landing exists by then.
  if (document.readyState !== 'loading') resolve();
  else document.addEventListener('DOMContentLoaded', resolve, { once: true });
});

async function run() {
  const landing = document.querySelector('.landing');
  if (!screen || !outline || !landing || !screen.animate) {
    finish();
    return;
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    await pageReady;
    finish();
    return;
  }

  // Draw: the dash is the full path length; the offset runs from that length to 0.
  const length = outline.getTotalLength();
  outline.style.strokeDasharray = `${length}`;
  outline.style.strokeDashoffset = `${length}`;
  const draw = outline.animate(
    [{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
    { delay: DRAW_DELAY_MS, duration: DRAW_MS, easing: EASE_IN_OUT_QUINT, fill: 'both' },
  );

  await Promise.all([draw.finished, pageReady]);

  // Exit: the screen slides up out of view; the landing scales and fades in beneath it.
  const lift = screen.animate(
    [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }],
    { duration: EXIT_MS, easing: EASE_IN_OUT_QUINT, fill: 'forwards' },
  );
  // Scale around the middle of what is on screen, not the middle of the whole (tall) page.
  landing.style.transformOrigin = `50% ${window.scrollY + window.innerHeight / 2}px`;
  const enter = landing.animate(
    [{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'scale(1)' }],
    { duration: EXIT_MS, easing: EASE_IN_OUT_QUINT, fill: 'forwards' },
  );
  root.classList.remove('is-loading');
  document.dispatchEvent(new Event('loading-screen:exit'));

  await Promise.all([lift.finished, enter.finished]);
  // Drop the fill so the landing is left with no transform (which would break fixed/sticky children).
  enter.cancel();
  landing.style.removeProperty('transform-origin');
  finish();
}

run();
