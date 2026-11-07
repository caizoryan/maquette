import { dom } from '../../libs/dom.js';
import { withClasses } from '../primitives/classes.js';
import { Placeholder } from '../primitives/placeholder.js';

export function Testimonial({ quote, name, role, className } = {}) {
  return withClasses(dom(
    'figure.ds-testimonial',
    dom('blockquote', dom('p', `“${quote}”`)),
    dom(
      'figcaption',
      Placeholder({ label: 'Photo', className: 'ds-testimonial-photo' }),
      dom('span', dom('strong', name), dom('span', role)),
    ),
  ), className);
}

export default Testimonial;
