import { dom } from '../../libs/dom.js';
import { Panel } from '../primitives/panel.js';
import { Placeholder } from '../primitives/placeholder.js';
import { TextLink } from '../primitives/text-link.js';
import { Heading, Text } from '../primitives/text.js';
import { CodeGroup } from './code-group.js';

// One API layer: its drawing, what it is, a docs link, and a sample request and response.
export function LayerCard({ layer, className } = {}) {
  const drawing = Placeholder({ label: `Drawing: ${layer.drawing}`, className: 'ds-layer-card-drawing' });
  // The page's layer viewer loads this layer's model into the drawing.
  drawing.dataset.layer = layer.id;
  return Panel({
    tag: 'article',
    className: ['ds-layer-card', className].filter(Boolean).join(' '),
    children: [
      drawing,
      dom(
        'div.ds-layer-card-body',
        Heading({ text: layer.title, size: 'feature', tag: 'h3' }),
        Text({ text: layer.description }),
        TextLink(layer.docs),
        CodeGroup({
          label: `${layer.title} details`,
          views: [
            { label: 'Request', ...layer.request },
            { label: 'Response', ...layer.response },
          ],
        }),
      ),
    ],
  });
}

export default LayerCard;
