import { dom } from '../../libs/dom.js';
import { Button } from '../primitives/button.js';
import { withClasses } from '../primitives/classes.js';
import { TextLink } from '../primitives/text-link.js';
import { Monogram, Wordmark } from '../primitives/wordmark.js';

// The brand on the left, links (and an optional button) on the right. Header and footer.
export function NavBar({ label, links = [], action, className } = {}) {
  return withClasses(dom(
    'div.ds-nav-bar',
    dom('a.ds-nav-brand', { href: '#', 'aria-label': 'Maquette home' }, Monogram(), Wordmark({ size: 'sm' })),
    dom(
      'nav.ds-nav-links',
      { 'aria-label': label },
      ...links.map((link) => TextLink({ ...link, arrow: false })),
      action ? Button(action) : undefined,
    ),
  ), className);
}

export default NavBar;
