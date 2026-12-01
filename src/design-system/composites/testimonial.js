import { dom } from '../../libs/dom.js';
import { withClasses } from '../primitives/classes.js';
import { Placeholder } from '../primitives/placeholder.js';

export function Testimonial({ quote, name, role, photo, className } = {}) {
  const avatar = photo
    ? dom('img.ds-testimonial-photo', { src: photo, alt: name })
    : Placeholder({ label: 'Photo', className: 'ds-testimonial-photo' });

  return withClasses(dom(
    'figure.ds-testimonial',
    dom('blockquote', dom('p', `“${quote}”`)),
    dom(
      'figcaption',
      avatar,
      dom('span', dom('strong', name), dom('span', role)),
    ),
  ), className);
}

export default Testimonial;
