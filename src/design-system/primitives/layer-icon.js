import { dom } from '../../libs/dom.js';
import { withClasses } from './classes.js';
import { LAYER_ICON_FOR, LAYER_ICON_MARKUP } from './layer-icons.js';

// A layer's isometric icon, drawn like the monogram: each face takes a palette tone from
// layer-icon.css. layer: an API layer id ('buildings', 'terrain', ...). Nothing for an unknown id.
export function LayerIcon({ layer, className } = {}) {
  const markup = LAYER_ICON_MARKUP[LAYER_ICON_FOR[layer]];
  if (!markup) return undefined;
  const svg = dom('svg.ds-layer-icon', { viewBox: '8 8 240 240', 'aria-hidden': 'true' });
  svg.innerHTML = markup;
  return withClasses(svg, className);
}

export default LayerIcon;
