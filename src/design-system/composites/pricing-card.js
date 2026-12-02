import { dom } from '../../libs/dom.js';
import { Button } from '../primitives/button.js';
import { Panel } from '../primitives/panel.js';
import { Heading, Text } from '../primitives/text.js';

const MARKS = {
  tick: 'M2 9.5 6.5 14 15 3.5',
  plus: 'M9 2v14M2 9h14',
};

function Mark(kind) {
  return dom(
    'svg.ds-pricing-mark',
    { viewBox: '0 0 18 18', 'aria-hidden': 'true' },
    dom('path', { d: MARKS[kind] || MARKS.tick }),
  );
}

// features: [{ mark: '✓' | '+', text }]. The highlighted plan is green.
export function PricingCard({ name, blurb, price, period, features = [], action, highlight = false, className } = {}) {
  return Panel({
    tag: 'article',
    tone: highlight ? 'green' : 'paper',
    className: ['ds-pricing-card', className].filter(Boolean).join(' '),
    children: [
      Heading({ text: name, size: 'card', tag: 'h3' }),
      Text({ text: blurb }),
      dom(
        'p.ds-price',
        dom('span.ds-price-amount', price),
        period ? dom('span.ds-price-period', ` ${period}`) : undefined,
      ),
      dom('ul.ds-checks', ...features.map(({ mark, text }) => dom(
        'li',
        Mark(mark === '+' ? 'plus' : 'tick'),
        dom('span', text),
      ))),
      action ? Button(action) : undefined,
    ],
  });
}

export default PricingCard;
