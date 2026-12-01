import { dom } from '../../libs/dom.js';
import { withClasses } from '../primitives/classes.js';
import { Panel } from '../primitives/panel.js';

// Semantic comparison table ported from Modeletto: laid out as a CSS Grid so the first product's
// column sits on a raised green ::before card on desktop, and transposes via grid-auto-flow: column
// below 1200px.
export function ComparisonTable({
  label = 'Comparison',
  columns = [],
  rows = [],
  notes = [],
  className,
} = {}) {
  const names = columns.map((col) => (typeof col === 'string' ? col : col.name));

  const table = dom(
    'table',
    {
      'aria-label': label,
      style: `--rows: ${rows.length + 1}; --columns: ${names.length}`,
    },
    dom(
      'thead',
      dom(
        'tr',
        dom('td'),
        ...names.map((name) => dom('th', { scope: 'col' }, name)),
      ),
    ),
    dom(
      'tbody',
      ...rows.map((row, index) => dom(
        'tr',
        dom('th', { scope: 'row' }, row.label, dom('sup', String(row.note ?? index + 1))),
        ...row.values.map((value) => dom('td', value)),
      )),
    ),
  );

  return withClasses(
    Panel({
      className: 'ds-comparison',
      children: [
        dom('div.ds-comparison-scroll', table),
        notes.length
          ? dom('ol.ds-comparison-notes', ...notes.map((note) => dom('li', note)))
          : undefined,
      ],
    }),
    className,
  );
}

export default ComparisonTable;
