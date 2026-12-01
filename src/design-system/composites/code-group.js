import { dom } from '../../libs/dom.js';
import { CodeBlock } from '../primitives/code-block.js';
import { withClasses } from '../primitives/classes.js';
import { bindSwitcher } from './switcher.js';

// views: [{ label: 'Request', title, format, code }, ...] behind a pressed-button toggle.
// If modelView is true, includes a mobile-only "Model" tab slot (.ds-code-model) that page-sections
// mounts the 3D ModelView into on narrow screens (<= 700px).
export function CodeGroup({ label, views = [], modelView = false, className } = {}) {
  const buttons = [];
  const panels = [];

  if (modelView) {
    buttons.push(dom('button.ds-toggle.ds-toggle--mobile-model', { type: 'button' }, 'Model'));
    panels.push(dom('div.ds-code-view.ds-code-model'));
  }

  views.forEach((view) => {
    buttons.push(dom('button.ds-toggle', { type: 'button' }, view.label));
    panels.push(dom('div.ds-code-view', CodeBlock(view)));
  });

  const isPhone = typeof window !== 'undefined' && window.matchMedia('(max-width: 700px)').matches;
  const initialSelected = modelView && !isPhone ? 1 : 0;

  const element = withClasses(dom(
    'div.ds-code-group',
    dom('div.ds-toggle-group', { role: 'group', 'aria-label': label }, ...buttons),
    dom('div.ds-code-views', ...panels),
  ), className);
  bindSwitcher(buttons, panels, { selected: initialSelected, pressedAttribute: 'aria-pressed' });
  return element;
}

export default CodeGroup;
