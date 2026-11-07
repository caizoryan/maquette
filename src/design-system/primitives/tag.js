import { dom } from '../../libs/dom.js';
import { withClasses } from './classes.js';

// variant: 'solid' (ink block, "CityJSON model") | 'chip' (mono label, orbiting layer names)
export function Tag({ text, variant = 'solid', tag = 'span', attributes, className } = {}) {
  return withClasses(dom(`${tag}.ds-tag.ds-tag--${variant}`, attributes, text), className);
}

export default Tag;
