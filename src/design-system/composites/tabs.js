import { dom } from '../../libs/dom.js';
import { withClasses } from '../primitives/classes.js';
import { bindSwitcher } from './switcher.js';

let serial = 0;

// items: [{ label, panel: Element, icon?: Element }]; an icon sits before its label.
export function Tabs({ label, items = [], selected = 0, className } = {}) {
  const id = `ds-tabs-${serial += 1}`;
  const buttons = items.map(({ label: tabLabel, icon }, index) => dom(icon ? 'button.ds-tab.ds-tab--icon' : 'button.ds-tab', {
    type: 'button',
    role: 'tab',
    id: `${id}-tab-${index}`,
    'aria-controls': `${id}-panel-${index}`,
  }, icon, tabLabel));
  const panels = items.map(({ panel }, index) => dom('div.ds-tab-panel', {
    role: 'tabpanel',
    id: `${id}-panel-${index}`,
    'aria-labelledby': `${id}-tab-${index}`,
  }, panel));

  const element = withClasses(dom(
    'div.ds-tabs',
    dom('div.ds-tab-list', { role: 'tablist', 'aria-label': label }, ...buttons),
    dom('div.ds-tab-panels', ...panels),
  ), className);
  bindSwitcher(buttons, panels, { selected, arrows: true });
  return element;
}

export default Tabs;
