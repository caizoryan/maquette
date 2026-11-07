import { comparison } from '../src/content/comparison.js';
import { api, footer, header, hero, pricing } from '../src/content/landing.js';
import { layers } from '../src/content/layers.js';
import { dom } from '../src/libs/dom.js';
import { sections } from '../src/sections/sections.js';
import {
  Button,
  Byline,
  CodeBlock,
  CodeGroup,
  ComparisonTable,
  Display,
  Divider,
  FeatureCard,
  Heading,
  LayerCard,
  Monogram,
  NavBar,
  Orbit,
  Panel,
  Placeholder,
  PricingCard,
  SectionHeader,
  Tabs,
  Tag,
  Testimonial,
  Text,
  TextLink,
  ToolCard,
  Wordmark,
} from '../src/design-system/design-system.js';

const layer = (id) => layers.find((item) => item.id === id);

// Everything the canvas shows. A group is a row of boards; a board is one
// component with each of its variants rendered as a captioned specimen.

const swatch = (token) => dom(
  'div.swatch',
  dom('div.swatch-chip', { style: `background: var(${token})` }),
  dom('code', token),
);

const fontSample = (token, sample) => dom('p.font-sample', { style: `font-family: var(${token})` }, sample);

const FRAME = { width: 1440, height: 900 };

// Design-system sections flow to their natural height: the frame grows to fit its page.
const designSectionFrame = (id) => {
  const iframe = dom('iframe', {
    src: `./section.html?section=${id}`,
    title: `${id} section`,
    width: FRAME.width,
    height: 200,
    tabindex: '-1',
  });
  const frame = dom('div.section-frame', { style: `width: ${FRAME.width}px` }, iframe);
  iframe.addEventListener('load', () => {
    // Measure the section itself; the document is never shorter than the iframe.
    const page = iframe.contentDocument?.querySelector('main');
    if (!page) return;
    const fit = () => { iframe.height = String(Math.ceil(page.getBoundingClientRect().height)); };
    new ResizeObserver(fit).observe(page);
    fit();
  });
  return frame;
};

export const groups = [
  {
    title: 'Tokens',
    source: 'src/design-system/tokens.css',
    boards: [
      {
        name: 'Colour',
        width: 480,
        specimens: [
          ['Ink', () => dom('div.swatches', ...['--ink', '--muted-ink', '--rule', '--cluster-line'].map(swatch))],
          ['Surfaces', () => dom('div.swatches', ...['--paper', '--surface-paper', '--surface-green', '--surface-ink'].map(swatch))],
          ['Accents', () => dom('div.swatches', ...['--green', '--green-deep', '--grid'].map(swatch))],
        ],
      },
      {
        name: 'Type families',
        specimens: [
          ['--font-sans', () => fontSample('--font-sans', 'Good design needs good context')],
          ['--font-mono', () => fontSample('--font-mono', 'TERRAIN · ROADS · TREES')],
          ['--font-typewriter', () => fontSample('--font-typewriter', 'Draw an outline of your site')],
          ['--font-label', () => fontSample('--font-label', 'CityJSON model')],
        ],
      },
      {
        name: 'Edges',
        specimens: [
          ['--border-width, --border-color', () => dom('div.edge-sample', { style: 'border: var(--border-width) solid var(--border-color)' })],
          ['--shadow-panel', () => dom('div.edge-sample', { style: 'box-shadow: var(--shadow-panel)' })],
        ],
      },
    ],
  },
  {
    title: 'Primitives',
    source: 'src/design-system/primitives/',
    boards: [
      {
        name: 'Wordmark',
        specimens: [
          ['lg', () => Wordmark()],
          ['sm', () => Wordmark({ size: 'sm' })],
          ['monogram (favicon)', () => Monogram()],
        ],
      },
      {
        name: 'Text link',
        specimens: [
          ['standalone', () => TextLink({ label: 'Read the docs', href: '#docs' })],
          ['external', () => TextLink({ label: 'CityJSON', href: 'https://www.cityjson.org/specs/', external: true })],
          ['inline', () => Text({ text: ['Get the site back as ', TextLink({ label: 'CityJSON', href: '#', arrow: false }), ' or glTF.'] })],
        ],
      },
      {
        name: 'Button',
        specimens: [
          ['secondary', () => Button({ label: 'Maquette Sources' })],
          ['primary', () => Button({ label: 'Get an API key', variant: 'primary' })],
          ['primary · disabled', () => Button({ label: 'Coming soon...', variant: 'primary', disabled: true })],
          ['primary · external link', () => Button({ label: 'CityJSON Specification', variant: 'primary', href: 'https://www.cityjson.org/', external: true })],
        ],
      },
      {
        name: 'Tag',
        width: 480,
        specimens: [
          ['solid', () => Tag({ text: 'CityJSON model' })],
          ['chip', () => Tag({ text: 'Buildings', variant: 'chip' })],
        ],
      },
      {
        name: 'Display',
        width: 560,
        specimens: [['default', () => Display({ text: 'Good design needs good context.' })]],
      },
      {
        name: 'Heading',
        width: 560,
        specimens: [
          ['section', () => Heading({ text: 'Use it in your studio, or build on it' })],
          ['feature', () => Heading({ text: 'Terrain', size: 'feature' })],
          ['card', () => Heading({ text: 'Rhino + Grasshopper', size: 'card' })],
          ['subhead', () => Heading({ text: 'It is CityJSON', size: 'subhead' })],
        ],
      },
      {
        name: 'Text',
        width: 560,
        specimens: [
          ['headline', () => Text({ text: ['Maquette returns', dom('br'), 'a georeferenced'], size: 'headline' })],
          ['lead', () => Text({ text: 'Or make your own app or plugin with Maquette as the base.', size: 'lead' })],
          ['body', () => Text({ text: 'The best data is already out there. Sourcing it and compiling it into accurate drawings and models is the slow part. Maquette does that.' })],
          ['byline', () => Byline({ text: 'Draw an outline of your site' })],
        ],
      },
      {
        name: 'Placeholder',
        width: 560,
        specimens: [
          ['16 / 9 · video, map', () => Placeholder({ label: 'Video: building a site in Rhino', ratio: '16 / 9' })],
          ['fixed height · drawing, 3D', () => Placeholder({ label: 'Drawing: the terrain alone', height: '10rem' })],
        ],
      },
      {
        name: 'Divider',
        width: 560,
        specimens: [['default', () => Divider()]],
      },
      {
        name: 'Code block',
        width: 560,
        specimens: [['request', () => CodeBlock(layer('terrain').request)]],
      },
      {
        name: 'Panel',
        width: 560,
        specimens: [
          ['paper · all edges', () => Panel({ className: 'panel-sample' })],
          ['green · all edges', () => Panel({ tone: 'green', className: 'panel-sample' })],
          ['paper · edges x', () => Panel({ edges: 'x', className: 'panel-sample' })],
          ['green · edges y', () => Panel({ tone: 'green', edges: 'y', className: 'panel-sample' })],
        ],
      },
    ],
  },
  {
    title: 'Composites',
    source: 'src/design-system/composites/',
    boards: [
      {
        name: 'Section header',
        width: 720,
        specimens: [
          ['title', () => SectionHeader({ title: 'Use it in your studio, or build on it' })],
          ['title · text · links', () => SectionHeader(api)],
        ],
      },
      {
        name: 'Nav bar',
        width: 1100,
        specimens: [
          ['header', () => NavBar({ label: 'Main', ...header })],
          ['footer', () => NavBar({ label: 'Footer', links: footer.links })],
        ],
      },
      {
        name: 'Orbit',
        width: 640,
        specimens: [['around the hero action', () => Orbit({
          words: hero.orbit,
          center: Button({ ...hero.action, variant: 'primary' }),
          className: 'orbit-sample',
        })]],
      },
      {
        name: 'Tabs',
        width: 720,
        specimens: [['click to switch', () => Tabs({
          label: 'Example',
          items: layers.slice(0, 3).map((layer) => ({ label: layer.title, panel: Text({ text: layer.description }) })),
        })]],
      },
      {
        name: 'Code group',
        width: 640,
        specimens: [['request / response', () => CodeGroup({
          label: 'Buildings details',
          views: [{ label: 'Request', ...layer('buildings').request }, { label: 'Response', ...layer('buildings').response }],
        })]],
      },
      {
        name: 'Testimonial',
        width: 760,
        specimens: [['default', () => Testimonial(api.testimonial)]],
      },
      {
        name: 'Pricing card',
        width: 1100,
        specimens: [['paper · green highlight', () => dom('div.row', ...pricing.plans.map((plan) => PricingCard(plan)))]],
      },
      {
        name: 'Layer card',
        width: 1200,
        specimens: layers.map((layer) => [layer.title, () => LayerCard({ layer })]),
      },
      {
        name: 'Tool card',
        width: 820,
        specimens: [['actions · coming soon', () => dom(
          'div.row',
          ToolCard({ title: 'Three.js', actions: [{ label: 'Open Repo' }, { label: 'See examples' }] }),
          ToolCard({ title: ['Rhino +', dom('br'), 'Grasshopper'], actions: [{ label: 'Open Marketplace' }] }),
          ToolCard({ title: 'Blender', actions: [{ label: 'Coming soon...', disabled: true }] }),
        )]],
      },
      {
        name: 'Feature card',
        width: 820,
        specimens: [['data layer', () => dom(
          'div.row',
          FeatureCard({ title: 'Terrain', description: 'Bare ground from national lidar. 1 m most places, 25 cm where a region has flown finer.' }),
          FeatureCard({ title: 'Trees', description: 'Every tree a city has surveyed, as a point with its measurements. Canopy cover where there is no register.' }),
        )]],
      },
    ],
  },
  {
    title: 'Landing page · from the copy',
    source: 'src/sections/sections.js · 1440 wide, placeholders for 3D, video, map and drawings',
    boards: [
      {
        name: 'All sections, top to bottom',
        width: FRAME.width + 72,
        specimens: sections.map(({ id, title }) => [title, () => designSectionFrame(id)]),
      },
    ],
  },
  ...[
    ['A · Ruled', [
      ['A · current', '2px green panel and label box, hairline grid, no outer frame', { variant: 'sheet', labels: 'box', rules: 'grid' }],
      ['A3 · Labels on green, ink rows', 'no white box; full rows in the border colour', { variant: 'sheet', labels: 'green', rules: 'ink' }],
    ]],
    ['B · Open', [
      ['B · current', '2px green panel and label box, column lines only', { variant: 'sheet', labels: 'box', rules: 'columns' }],
    ]],
    ['C · Raised', [
      ['C · current', 'hairline rows', { variant: 'raised', rules: 'rows' }],
    ]],
  ].map(([title, versions]) => ({
    title: `Comparison table ${title}`,
    source: 'src/design-system/composites/comparison-table.js',
    boards: versions.map(([name, caption, options]) => ({
      name,
      width: 960,
      specimens: [[caption, () => ComparisonTable({ ...comparison, ...options })]],
    })),
  })),
];

export default groups;
