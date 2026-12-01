import { dom } from './libs/dom.js';

// Components mount into .layout-slot wrappers (display: contents) in position order so each
// section participates directly in the .landing 5-column subgrid.
export function Layout(state, components) {
  const ordered = [...components].sort((first, second) => first.position - second.position);
  const records = [];
  let root = null;

  function mountComponent(component, container) {
    const slot = dom('div.layout-slot', { 'data-component': component.id });
    container.appendChild(slot);
    const result = component.render(state, slot, { root }) || {};
    records.push({ component, slot, result });
  }

  function mount(target) {
    root = typeof target === 'string' ? document.querySelector(target) : target;
    if (!root || typeof root.appendChild !== 'function') {
      throw new TypeError('Layout.mount(root) expects a DOM element or selector.');
    }
    const main = dom('div.landing-main');
    root.replaceChildren(main);
    ordered.forEach((component) => mountComponent(component, main));
    return api;
  }

  function dispose() {
    records.splice(0).forEach((record) => {
      record.result.controller?.dispose?.();
    });
  }

  const api = { mount, dispose };
  return api;
}

export default Layout;
