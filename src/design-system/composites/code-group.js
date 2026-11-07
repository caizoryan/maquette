import { dom } from '../../libs/dom.js';
import { CodeBlock } from '../primitives/code-block.js';
import { withClasses } from '../primitives/classes.js';
import { bindSwitcher } from './switcher.js';

// views: [{ label: 'Request', title, format, code }, ...] behind a pressed-button toggle.
export function CodeGroup({ label, views = [], className } = {}) {
  const buttons = views.map((view) => dom('button.ds-toggle', { type: 'button' }, view.label));
  const panels = views.map((view) => dom('div.ds-code-view', CodeBlock(view)));
  const element = withClasses(dom(
    'div.ds-code-group',
    dom('div.ds-toggle-group', { role: 'group', 'aria-label': label }, ...buttons),
    dom('div.ds-code-views', ...panels),
  ), className);
  bindSwitcher(buttons, panels, { pressedAttribute: 'aria-pressed' });
  return element;
}

export default CodeGroup;
