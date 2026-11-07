import { dom } from '../../libs/dom.js';
import { withClasses } from './classes.js';

// A titled block of code: the endpoint on the left of the head, the format on the right.
export function CodeBlock({ title, format, code, className } = {}) {
  return withClasses(dom(
    'div.ds-code',
    dom('div.ds-code-head', dom('span.ds-code-title', title), format ? dom('span', format) : undefined),
    dom('pre', dom('code', code)),
  ), className);
}

export default CodeBlock;
