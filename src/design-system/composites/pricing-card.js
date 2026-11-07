import { dom } from '../../libs/dom.js';
import { Button } from '../primitives/button.js';
import { Panel } from '../primitives/panel.js';
import { Heading, Text } from '../primitives/text.js';

// features: [{ mark: '✓' | '+', text }]. The highlighted plan is green.
export function PricingCard({ name, blurb, price, period, features = [], action, highlight = false, className } = {}) {
  return Panel({
    tag: 'article',
    tone: highlight ? 'green' : 'paper',
    className: ['ds-pricing-card', className].filter(Boolean).join(' '),
    children: [
      Heading({ text: name, size: 'card', tag: 'h3' }),
      Text({ text: blurb }),
      dom('p.ds-price', dom('span.ds-price-amount', price), period ? ` ${period}` : undefined),
      dom('ul.ds-checks', ...features.map(({ mark, text }) => dom(
        'li',
        dom('span.ds-check-mark', { 'aria-hidden': 'true' }, mark),
        dom('span', text),
      ))),
      action ? Button(action) : undefined,
    ],
  });
}

export default PricingCard;
