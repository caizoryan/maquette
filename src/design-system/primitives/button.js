import { dom } from '../../libs/dom.js';
import { withClasses } from './classes.js';

// variant: 'secondary' (outlined, default) | 'primary' (filled ink).
// Passing `href` renders a link; `external` opens it in a new tab with an arrow.
export function Button({ label, variant = 'secondary', href, external = false, disabled = false, className } = {}) {
  const tag = href ? 'a' : 'button';
  const attributes = href
    ? { href, target: external ? '_blank' : undefined, rel: external ? 'noreferrer' : undefined }
    : { type: 'button', disabled: disabled ? true : undefined };
  const arrow = external ? dom('span', { 'aria-hidden': 'true' }, '↗') : undefined;
  return withClasses(
    dom(`${tag}.ds-button.ds-button--${variant}`, attributes, label, external ? ' ' : undefined, arrow),
    className,
  );
}

export default Button;
