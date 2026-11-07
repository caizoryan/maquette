import { dom } from '../../libs/dom.js';
import { withClasses } from './classes.js';

// The bordered, shadowed surface every card and band is cut from.
// tone: 'paper' | 'green'; edges: 'all' | 'x' (left + right) | 'y' (top + bottom)
export function Panel({ tone = 'paper', edges = 'all', tag = 'div', attributes, children = [], className } = {}) {
  return withClasses(
    dom(`${tag}.ds-panel.ds-panel--${tone}.ds-panel--edges-${edges}`, attributes, ...children),
    className,
  );
}

export default Panel;
