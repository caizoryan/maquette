import { dom } from '../../libs/dom.js';
import { Panel } from '../primitives/panel.js';
import { TextLink } from '../primitives/text-link.js';
import { Heading, Text } from '../primitives/text.js';

// text may mix strings and { label, href } links. links: [{ label, href }] set below it.
export function SectionHeader({ title, text, links = [], className } = {}) {
  const inline = (part) => (typeof part === 'string' ? part : TextLink({ ...part, arrow: false }));
  return Panel({
    tone: 'paper',
    className: ['ds-section-header', className].filter(Boolean).join(' '),
    children: [
      Heading({ text: title, size: 'section' }),
      text ? Text({ text: [].concat(text).map(inline), size: 'lead', className: 'ds-section-header-text' }) : undefined,
      links.length ? dom('div.ds-section-header-links', ...links.map((link) => TextLink(link))) : undefined,
    ],
  });
}

export default SectionHeader;
