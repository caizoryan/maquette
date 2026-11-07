import { components } from './components/components.js';
import { Layout } from './layout.js';
import { createState } from './state.js';
import { initWindow } from './window.js';

// The page always opens at the top, where the intro and the scroll choreography begin.
// Browsers restore the old position (or jump to a #hash) once the page is tall enough,
// which can be as late as load, or come back from the back/forward cache, so reset then too.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
const scrollToTop = () => window.scrollTo(0, 0);
window.addEventListener('load', () => requestAnimationFrame(scrollToTop), { once: true });
window.addEventListener('pageshow', scrollToTop);

export function compose({
  root = document.querySelector('#landing'),
  windowManagerFactory = initWindow,
} = {}) {
  if (!root) throw new Error('The landing page mount point #landing is missing.');

  const state = createState();
  state.isMobile = window.matchMedia('(max-width: 700px)').matches;
  if (state.isMobile) state.landingIntroStarted.next(true);
  const windowManager = windowManagerFactory(state);
  const layout = Layout(state, state.isMobile ? components.filter(({ id }) => id !== 'three') : components);
  layout.mount(root);


  return { state, windowManager, layout };
}

export const app = compose();
scrollToTop();

