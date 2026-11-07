import { dom } from '../../libs/dom.js';
import { withClasses } from './classes.js';

// Display: the uppercase statement type ("Good design needs good context.").
export function Display({ text, tag = 'p', className } = {}) {
  return withClasses(dom(`${tag}.ds-display`, ...[].concat(text)), className);
}

// size: 'section' | 'card' | 'feature' | 'subhead'
export function Heading({ text, size = 'section', tag = 'h2', className } = {}) {
  return withClasses(dom(`${tag}.ds-heading.ds-heading--${size}`, ...[].concat(text)), className);
}

// size: 'body' | 'lead' | 'headline'
export function Text({ text, size = 'body', tag = 'p', className } = {}) {
  return withClasses(dom(`${tag}.ds-text.ds-text--${size}`, ...[].concat(text)), className);
}

// Typewriter aside ("Draw an outline of your site").
export function Byline({ text, tag = 'p', className } = {}) {
  return withClasses(dom(`${tag}.ds-byline`, text), className);
}
