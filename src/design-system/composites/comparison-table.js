import { dom } from '../../libs/dom.js';
import { withClasses } from '../primitives/classes.js';
import { Heading, Text } from '../primitives/text.js';

// A grid laid out as a table: one header row of product names, then one row per
// criterion. Green blocks and boxes are drawn behind the cells as decoration.
//
// variant: 'sheet'  — no frame; a 2px green panel behind the highlighted column
//          'raised' — no sheet; the highlighted column is a green panel lifted off the rows
// labels:  'box'    — green block takes in the label column; labels sit in an inset white box
//          'green'  — green block takes in the label column; labels sit straight on it
//          'plain'  — green block covers the highlighted column only; labels on white
// rules:   'grid'    — hairline rows and columns
//          'columns' — column lines only
//          'rows'    — hairline rows, full width
//          'ink'     — full-width rows in the border colour
export function ComparisonTable({
  columns,
  rows,
  notes = [],
  variant = 'raised',
  labels = variant === 'raised' ? 'plain' : 'box',
  rules = variant === 'raised' ? 'rows' : 'grid',
  className,
} = {}) {
  const rowCount = rows.length + 1;
  // A label box ends in an empty 1rem track, so the inset box closes below the last row.
  const decorRows = labels === 'box' ? rowCount + 1 : rowCount;
  const highlight = Math.max(0, columns.findIndex((column) => column.highlight));
  const place = (row, column, span = 1) => `grid-row: ${row} / span ${span}; grid-column: ${column}`;

  const cell = (role, row, column, attributes, ...children) => dom(
    `div.ds-comparison-cell.ds-comparison-${role}`,
    {
      role: role === 'name' ? 'columnheader' : role === 'label' ? 'rowheader' : 'cell',
      style: place(row, column),
      'data-row': row === 1 ? 'head' : 'body',
      'data-column': column === 1 ? 'label' : column - 2 === highlight ? 'highlight' : 'other',
      'data-first-other': column - 2 === highlight + 1 ? 'true' : undefined,
      ...attributes,
    },
    ...children,
  );

  const table = dom(
    'div.ds-comparison-grid',
    {
      role: 'table',
      style: `grid-template-columns: minmax(11rem, 1.15fr) repeat(${columns.length}, minmax(0, 1fr));
        grid-template-rows: repeat(${rowCount}, auto)${decorRows > rowCount ? ' 1rem' : ''}`,
    },
    // Decoration first so the cells paint over it.
    dom('div.ds-comparison-block', {
      'aria-hidden': 'true',
      style: place(1, labels === 'plain' ? highlight + 2 : `1 / span ${highlight + 2}`, decorRows),
    }),
    labels === 'box' ? dom('div.ds-comparison-labels', { 'aria-hidden': 'true', style: place(2, 1, decorRows - 1) }) : undefined,
    dom(
      'div',
      { role: 'row', style: 'display: contents' },
      cell('label', 1, 1, { role: 'cell' }),
      ...columns.map(({ name }, index) => cell('name', 1, index + 2, undefined, Heading({ text: name, size: 'card', tag: 'span' }))),
    ),
    ...rows.map(({ label, note, values }, rowIndex) => dom(
      'div',
      { role: 'row', style: 'display: contents' },
      cell('label', rowIndex + 2, 1, undefined, dom('span.ds-comparison-label-text', label), note ? dom('sup', String(note)) : undefined),
      ...values.map((value, index) => cell('value', rowIndex + 2, index + 2, undefined, Text({ text: value, tag: 'span' }))),
    )),
    // Fillers carry the column rules down through the spacer track.
    ...(decorRows > rowCount
      ? columns.map((column, index) => (index === highlight ? undefined : dom('div.ds-comparison-spacer', {
        'aria-hidden': 'true',
        'data-first-other': index === highlight + 1 ? 'true' : undefined,
        style: place(decorRows, index + 2),
      })))
      : []),
  );

  return withClasses(dom(
    `figure.ds-comparison.ds-comparison--${variant}`,
    { 'data-labels': labels, 'data-rules': rules },
    table,
    notes.length
      ? dom('figcaption.ds-comparison-notes', dom('ol', ...notes.map((note) => dom('li', note))))
      : undefined,
  ), className);
}

export default ComparisonTable;
