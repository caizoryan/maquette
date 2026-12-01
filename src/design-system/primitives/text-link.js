import { dom } from '../../libs/dom.js';
import { withClasses } from './classes.js';

// An inline or standalone link. Standalone links ("Read the docs") carry an arrow.
export function TextLink({ label, href = '#', arrow = true, external = false, className } = {}) {
  return withClasses(dom(
    'a.ds-text-link',
    { href, target: external ? '_blank' : undefined, rel: external ? 'noreferrer' : undefined },
    arrow ? dom('span.ds-text-link-arrow', { 'aria-hidden': 'true' }, external ? '↗\u00A0' : '→\u00A0') : undefined,
    label,
  ), className);
}

export default TextLink;
