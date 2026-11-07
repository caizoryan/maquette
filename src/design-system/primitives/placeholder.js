import { dom } from '../../libs/dom.js';
import { withClasses } from './classes.js';

// A grey stand-in for media that does not exist yet: 3D, video, maps, drawings, photos.
// Give it a `ratio` ("16 / 9") or a `height`; otherwise it fills its container.
export function Placeholder({ label, ratio, height, className } = {}) {
  const style = [ratio ? `aspect-ratio: ${ratio}` : '', height ? `height: ${height}` : ''].filter(Boolean).join('; ');
  return withClasses(dom(
    'div.ds-placeholder',
    { role: 'img', 'aria-label': label ? `Placeholder: ${label}` : 'Placeholder', style: style || undefined },
    label ? dom('span', label) : undefined,
  ), className);
}

export default Placeholder;
