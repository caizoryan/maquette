import { components } from '../src/components/components.js';
import { Layout } from '../src/layout.js';
import { sections } from '../src/sections/sections.js';
import { createState } from '../src/state.js';
import { initWindow } from '../src/window.js';
import { dom } from '../src/libs/dom.js';

// Renders one section on its own, without the three.js scene.
//   ?id=<component id>&scroll=<vh>  a section of the current page, through the page layout
//   ?section=<id>                   a design-system section, in normal flow on the page grid
const params = new URLSearchParams(window.location.search);
const root = document.querySelector('#landing');

if (params.has('section')) {
  const entry = sections.find(({ id }) => id === params.get('section'));
  root.remove();
  document.body.appendChild(dom('main.section-surface', entry ? entry.render() : `No section "${params.get('section')}".`));
} else {
  const id = params.get('id');
  const scrollVh = Number(params.get('scroll')) || 0;
  const component = components.find((entry) => entry.id === id && entry.id !== 'three');

  if (!component) {
    root.textContent = `No section "${id}".`;
  } else {
    const state = createState();
    initWindow(state);
    Layout(state, [component]).mount(root);
    // The scene normally starts the intro once it loads; there is no scene here.
    state.landingIntroStarted.next(true);
    requestAnimationFrame(() => window.scrollTo(0, (scrollVh / 100) * window.innerHeight));
  }
}
