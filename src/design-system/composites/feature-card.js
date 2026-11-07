import { Panel } from '../primitives/panel.js';
import { Heading, Text } from '../primitives/text.js';

// One data layer: a name and what Maquette returns for it.
export function FeatureCard({ title, description, className } = {}) {
  return Panel({
    tag: 'article',
    tone: 'green',
    className: ['ds-feature-card', className].filter(Boolean).join(' '),
    children: [
      Heading({ text: title, size: 'feature' }),
      Text({ text: description, size: 'body' }),
    ],
  });
}

export default FeatureCard;
