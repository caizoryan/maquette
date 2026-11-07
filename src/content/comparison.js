// "How we stack up", from the Maquette landing copy. Competitor figures were
// checked in October 2026 (see notes).
export const comparison = {
  columns: [
    { name: 'Maquette', highlight: true },
    { name: 'Cityweft' },
    { name: 'Cadmapper' },
    { name: 'TopoExport' },
  ],
  rows: [
    { label: 'API', note: 1, values: ['$0+ a month', '$110+ a month', 'No API', '$340+ a month'] },
    { label: 'Speed', note: 2, values: ['<10 seconds', '15+ seconds', '15+ seconds', '15+ seconds'] },
    { label: 'Layers', note: 3, values: ['12', '3', '4', '7'] },
  ],
  notes: [
    "Competitor prices are from each company's public website, checked in October 2026, and may have changed since.",
    'Time to build a 0.1 km² site with every layer at its most detailed.',
    'Layers as each service lists them.',
    'Product names are trademarks of their owners.',
  ],
};

export default comparison;
