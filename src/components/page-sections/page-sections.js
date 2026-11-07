import { dom } from '../../libs/dom.js';
import { animate, revealEase } from '../../libs/motion.js';
import { scrollToElement } from '../../libs/scroll-to.js';
import { Panel } from '../../design-system/design-system.js';
import { sections } from '../../sections/sections.js';
import { MiniThree } from '../mini-three/mini-three.js';
import { LAYER_MODEL_URLS } from '../../content/models.js';

// The page leaves out the nav bar; the canvas still shows it.
const LEFT_OUT = new Set(['site-header']);
// Sections under the three.js canvas (.under-model), so the model passes over them, as the green
// band did before.
const UNDER_MODEL = new Set(['statement']);

// What comes in once the intro video has played, per section: [selector, from, duration, delay].
// The timings are the previous page's; page-sections.css holds each element at its start.
const REVEALS = {
  hero: [
    ['.hero-backdrop .ds-panel', { opacity: 0, translateY: '-100vh' }, 1500, 100],
    ['.ds-hero-orbit', { opacity: 0, translateY: '1.75rem', scale: 0.94 }, 1200, 420],
    ['.ds-hero-title', { opacity: 0, translateY: '1.5rem' }, 1000, 730],
    ['.ds-hero-byline', { opacity: 0, translateY: '1.5rem' }, 1000, 800],
  ],
  statement: [
    ['.ds-band', { opacity: 0, translateY: '110%' }, 1350, 220],
    ['.ds-band .ds-wordmark', { opacity: 0, translateY: '1.25rem' }, 1000, 690],
    ['.ds-band > .ds-text', { opacity: 0, translateY: '1rem' }, 1000, 760],
  ],
  api: [
    ['.ds-page-section', { opacity: 0, translateY: '1rem' }, 1200, 300],
  ],
};

// Elements inside a section the three.js choreography anchors to, by id: [section, selector].
const TRACKED = {
  'layer-tabs': ['api', '.ds-tab-panels'],
};

// Scrolled at least this share of the window's height, the statement band's wordmark reads "Why Maquette?".
const ASK_WHY_AT = 0.75;

function mountWhy(state, wordmark) {
  const lead = dom('span.why-lead', 'Why');
  const name = dom('span.why-name', wordmark.textContent);
  wordmark.replaceChildren(lead, name, dom('span.why-mark', '?'));
  let asking = null;
  const update = (scroll) => {
    const ask = scroll >= state.windowHeight.value() * ASK_WHY_AT;
    if (ask === asking) return;
    asking = ask;
    // Measured each time, so it follows the font once it has loaded; the gap is a word space.
    if (asking) wordmark.style.setProperty('--why-shift', `calc(${lead.offsetWidth}px + 0.3em)`);
    wordmark.classList.toggle('is-asking', asking);
  };
  state.scrollPosition.subscribe(update);
  state.windowHeight.subscribe(() => update(state.scrollPosition.value()));
  update(state.scrollPosition.value());
}

// One mini model for the layer tabs, kept in the drawing of whichever tab is showing, with that
// layer's model loaded.
function mountLayerViewer(state, tabs) {
  const modelFor = (drawing) => LAYER_MODEL_URLS[drawing?.dataset.layer];
  const activeDrawing = () => tabs.querySelector('.ds-tab-panel:not([data-inactive]) .ds-layer-card-drawing');
  const viewer = MiniThree({ state, modelUrl: modelFor(activeDrawing()) });
  const place = () => {
    const drawing = activeDrawing();
    if (!drawing || viewer.element.parentElement === drawing) return;
    const url = modelFor(drawing);
    if (url) viewer.load(url);
    tabs.querySelectorAll('.ds-layer-card-drawing.has-viewer').forEach((element) => element.classList.remove('has-viewer'));
    drawing.classList.add('has-viewer');
    drawing.appendChild(viewer.element);
  };
  new MutationObserver(place).observe(tabs, { subtree: true, attributeFilter: ['data-inactive'] });
  place();
  return viewer;
}

function reveal(slots, steps, instant = false) {
  const reducedMotion = instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  steps.forEach(([selector, from, duration, delay]) => {
    slots.flatMap((slot) => [...slot.querySelectorAll(selector)]).forEach((element) => {
      const motion = Object.fromEntries(Object.entries(from).map(([key, value]) => [key, {
        from: reducedMotion ? Number(key === 'scale') : value,
        to: key === 'translateY' ? 0 : 1,
        // Opacity settles a little ahead of the movement, as it did before.
        duration: reducedMotion ? 1 : (key === 'opacity' ? duration * 0.75 : duration),
        delay: reducedMotion ? 0 : delay,
        ease: revealEase,
      }]));
      animate(element, motion);
    });
  });
}

// Every other design-system section as its own layout component, in page order, sized to its
// content. Most sit above the fixed three.js canvas; the hero leaves its left side empty so the
// model shows through.
export const pageSections = sections
  .filter(({ id }) => !LEFT_OUT.has(id))
  .map(({ id, render }, index) => ({
    id,
    position: 1 + index * 0.1,
    attributes: {
      trackPosition: true,
    },

    render(state, slot, { root }) {
      const element = render({ scene: true });
      if (UNDER_MODEL.has(id)) element.classList.add('under-model');
      slot.appendChild(element);
      const revealTargets = [slot];
      const tabs = id === 'api' ? element.querySelector('.ds-tabs') : null;
      const viewer = tabs && !state.isMobile ? mountLayerViewer(state, tabs) : null;
      if (id === 'statement') mountWhy(state, element.querySelector('.ds-band .ds-wordmark'));
      // The hero's paper panel is a backdrop under everything, running to the foot of the page.
      if (id === 'hero') {
        const backdrop = dom('div.hero-backdrop.under-model', { 'aria-hidden': 'true' }, dom('div'), Panel({ edges: 'x' }));
        root.appendChild(backdrop);
        revealTargets.push(backdrop);
        // "Try the API" scrolls down until the layer tab buttons sit just under the top of the window.
        element.querySelector('.ds-hero-action')?.addEventListener('click', (event) => {
          const tabList = document.querySelector('.ds-page-section--api .ds-tab-list');
          if (!tabList) return;
          event.preventDefault();
          scrollToElement(tabList, { offset: 10 });
        });
      }
      const steps = REVEALS[id];
      if (steps) {
        let revealed = false;
        const start = (started) => {
          if (!started || revealed) return;
          revealed = true;
          reveal(revealTargets, steps, state.isMobile);
        };
        state.landingIntroStarted.subscribe(start);
        start(state.landingIntroStarted.value());
      }
      const track = Object.fromEntries(Object.entries(TRACKED)
        .filter(([, [section]]) => section === id)
        .map(([trackedId, [, selector]]) => [trackedId, slot.querySelector(selector)]));
      return { controller: { dispose: () => viewer?.dispose() }, track };
    },
  }));

export default pageSections;
