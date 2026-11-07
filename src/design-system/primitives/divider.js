import { dom } from '../../libs/dom.js';
import { withClasses } from './classes.js';

export function Divider({ className } = {}) {
  return withClasses(dom('hr.ds-divider'), className);
}

export default Divider;
