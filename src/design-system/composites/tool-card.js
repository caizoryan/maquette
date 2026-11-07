import { dom } from '../../libs/dom.js';
import { Button } from '../primitives/button.js';
import { Panel } from '../primitives/panel.js';
import { Heading } from '../primitives/text.js';

// actions: [{ label, href?, disabled? }]; a disabled action reads as "coming soon" (filled).
export function ToolCard({ title, actions = [], className } = {}) {
  return Panel({
    tag: 'article',
    tone: 'green',
    className: ['ds-tool-card', className].filter(Boolean).join(' '),
    children: [
      Heading({ text: title, size: 'card', tag: 'h3' }),
      dom('div.ds-tool-card-actions', ...actions.map(({ label, href, disabled }) => Button({
        label,
        href,
        disabled,
        variant: disabled ? 'primary' : 'secondary',
      }))),
    ],
  });
}

export default ToolCard;
