import { background, textureOverlay } from './background.js';
import { dom } from './libs/dom.js';
import { createPositionReporter } from './position.js';

function readSignal(signal, fallback = 0) {
  return typeof signal?.value === 'function' ? signal.value() : fallback;
}

function resolveLength(length, state) {
  const viewportWidth = readSignal(state.windowWidth, window.innerWidth);
  const viewportHeight = readSignal(state.windowHeight, window.innerHeight);
  const value = typeof length === 'function'
    ? length(state, { width: viewportWidth, height: viewportHeight })
    : length;
  if (typeof value === 'number') return Math.max(0, value);
  if (typeof value !== 'string') return 0;
  const match = value.trim().match(/^(-?\d+(?:\.\d+)?)(px|vh|vw)$/i);
  if (!match) return 0;
  const amount = Number(match[1]);
  if (match[2].toLowerCase() === 'vh') return Math.max(0, viewportHeight * amount / 100);
  if (match[2].toLowerCase() === 'vw') return Math.max(0, viewportWidth * amount / 100);
  return Math.max(0, amount);
}

// Components stack in normal flow, one slot each, in position order. Layering is plain z-index
// (style.css): the three.js canvas sits at -1, so anything marked .under-model (-2) passes under
// it and everything else in flow stays above it. A component without a height sizes to its content.
export function Layout(state, components) {
  const ordered = [...components].sort((first, second) => first.position - second.position);
  const records = [];
  const subscriptions = [];
  const positionReporter = createPositionReporter(state);
  let root = null;
  // Content that changes height after mount (fonts, images) moves everything below it.
  const contentObserver = new ResizeObserver(() => positionReporter.schedule());

  function applyHeights() {
    records.forEach(({ component, slot }) => {
      const height = component.attributes?.height;
      if (height !== undefined) slot.style.height = `${resolveLength(height, state)}px`;
    });
    positionReporter.schedule();
  }

  function mountComponent(component) {
    const slot = dom('div.layout-slot', { 'data-component': component.id });
    root.appendChild(slot);
    const result = component.render(state, slot, { root }) || {};
    const record = { component, slot, result };
    records.push(record);
    // A component can report elements inside it too, as { track: { id: element } }.
    record.unsubscribeTracked = Object.entries(result.track || {})
      .map(([id, element]) => positionReporter.subscribe(id, element));
    if (component.attributes?.trackPosition === true) {
      record.unsubscribePosition = positionReporter.subscribe(component.id, slot, undefined, result.controller);
    }
  }

  function mount(target) {
    root = typeof target === 'string' ? document.querySelector(target) : target;
    if (!root || typeof root.appendChild !== 'function') throw new TypeError('Layout.mount(root) expects a DOM element or selector.');
    root.replaceChildren(background(0, state));
    root.style.position = 'relative';
    ordered.forEach(mountComponent);
    root.appendChild(textureOverlay());
    applyHeights();
    contentObserver.observe(root);
    if (state.scrollPosition?.subscribe) subscriptions.push(state.scrollPosition.subscribe(positionReporter.schedule));
    if (state.resizeSignal?.subscribe) subscriptions.push(state.resizeSignal.subscribe(applyHeights));
    return api;
  }

  function dispose() {
    subscriptions.splice(0).forEach((unsubscribe) => unsubscribe?.());
    contentObserver.disconnect();
    records.forEach((record) => {
      record.unsubscribePosition?.();
      record.unsubscribeTracked.forEach((unsubscribe) => unsubscribe());
      record.result.controller?.dispose?.();
    });
  }

  const api = { mount, dispose };
  return api;
}

export default Layout;
