import { components } from './components/components.js';
import { Layout } from './layout.js';
import { createState } from './state.js';
import { initWindow } from './window.js';

export function compose({
  root = document.querySelector('#landing'),
  windowManagerFactory = initWindow,
} = {}) {
  if (!root) throw new Error('The landing page mount point #landing is missing.');

  const state = createState();
  const windowManager = windowManagerFactory(state);
  const layout = Layout(state, components);
  layout.mount(root);

  return { state, windowManager, layout };
}

export const app = compose();
