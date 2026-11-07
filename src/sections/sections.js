import { comparison } from '../content/comparison.js';
import {
  api,
  compared,
  coverage,
  footer,
  footerCta,
  header,
  hero,
  pricing,
  rhino,
  statement,
} from '../content/landing.js';
import { layers } from '../content/layers.js';
import { dom } from '../libs/dom.js';
import {
  Button,
  Byline,
  ComparisonTable,
  Display,
  Heading,
  LayerCard,
  LayerIcon,
  NavBar,
  Orbit,
  Panel,
  Placeholder,
  PricingCard,
  SectionHeader,
  Tabs,
  Testimonial,
  Text,
  Wordmark,
} from '../design-system/design-system.js';

// The landing page sections from the landing copy, built only from the design system.
// The page mounts them through src/components/page-sections/, and the canvas shows them.
// Each builder returns a <section>; pass { scene: true } where the three.js model shows through.

const section = (name, attributes, ...children) => dom(`section.ds-page-section.ds-page-section--${name}`, attributes, ...children);

const titleSpan = (part) => {
  if (part.mark) return dom('mark.ds-hero-mark', part.mark);
  if (part.underline) return dom('span.ds-hero-underline', part.underline);
  return part;
};
const titleLines = (lines) => [].concat(lines).map((line) => [].concat(line)).flatMap((line, index) => [
  ...(index ? [dom('br')] : []),
  ...line.map(titleSpan),
]);

const quote = (testimonial) => Panel({ tone: 'green', className: 'ds-quote-panel', children: [Testimonial(testimonial)] });

export const sections = [
  {
    id: 'site-header',
    title: 'Header',
    render: () => section('site-header', undefined, Panel({
      tag: 'header',
      edges: 'y',
      className: 'ds-site-bar',
      children: [NavBar({ label: 'Main', ...header })],
    })),
  },
  {
    id: 'hero',
    title: 'Hero',
    render: ({ scene = false } = {}) => {
      const content = [
        Display({ text: titleLines(hero.title), tag: 'h1', className: 'ds-hero-title' }),
        Byline({ text: hero.text, className: 'ds-hero-byline' }),
        Orbit({
          words: hero.orbit,
          center: Button({ ...hero.action, variant: 'primary', className: 'ds-hero-action' }),
          className: 'ds-hero-orbit',
        }),
      ];
      // With the scene, the paper panel is the page's backdrop, so only its content is here.
      return section(
        'hero',
        { 'aria-label': 'Introduction' },
        scene ? dom('div.ds-hero-model', { 'aria-hidden': 'true' }) : Placeholder({ label: '3D', className: 'ds-hero-model' }),
        scene ? dom('div.ds-hero-panel', ...content) : Panel({ edges: 'x', className: 'ds-hero-panel', children: content }),
      );
    },
  },
  {
    id: 'statement',
    title: 'Statement',
    render: () => section('statement', { 'aria-label': statement.title }, Panel({
      tone: 'green',
      edges: 'y',
      className: 'ds-band',
      children: [
        Wordmark(),
        Text({ text: statement.text, size: 'lead' }),
      ],
    })),
  },
  {
    id: 'api',
    title: 'Maquette API',
    render: () => section(
      'api',
      { id: 'layers' },
      SectionHeader(api),
      Tabs({
        label: 'Layers',
        items: layers.map((layer) => ({ label: layer.title, icon: LayerIcon({ layer: layer.id }), panel: LayerCard({ layer }) })),
      }),
      quote(api.testimonial),
    ),
  },
  {
    id: 'rhino',
    title: 'Rhino and Grasshopper',
    render: () => section(
      'rhino',
      { id: 'rhino' },
      SectionHeader(rhino),
      Placeholder({ label: rhino.video, ratio: '16 / 9' }),
      quote(rhino.testimonial),
    ),
  },
  {
    id: 'coverage',
    title: 'Data you can trust',
    render: () => section(
      'coverage',
      { id: 'coverage' },
      SectionHeader(coverage),
      Placeholder({ label: coverage.map, ratio: '16 / 9' }),
    ),
  },
  {
    id: 'compared',
    title: 'How we stack up',
    render: () => section(
      'compared',
      { id: 'compared' },
      SectionHeader(compared),
      Panel({
        className: 'ds-table-panel',
        children: [ComparisonTable({ ...comparison, variant: 'sheet', labels: 'box', rules: 'grid' })],
      }),
    ),
  },
  {
    id: 'pricing',
    title: 'Pricing',
    render: () => section(
      'pricing',
      { id: 'pricing' },
      SectionHeader(pricing),
      dom('div.ds-pricing-grid', ...pricing.plans.map((plan) => PricingCard(plan))),
    ),
  },
  {
    id: 'footer-cta',
    title: 'Footer CTA',
    render: () => section('footer-cta', { id: 'start' }, Panel({
      tone: 'green',
      edges: 'y',
      className: 'ds-band',
      children: [
        Heading({ text: footerCta.title }),
        Text({ text: footerCta.text, size: 'lead' }),
        dom('div.ds-button-row', ...footerCta.actions.map((action) => Button(action))),
      ],
    })),
  },
  {
    id: 'site-footer',
    title: 'Footer',
    render: () => section('site-footer', undefined, Panel({
      tag: 'footer',
      edges: 'y',
      className: 'ds-site-bar',
      children: [
        NavBar({ label: 'Footer', links: footer.links }),
        Text({ text: footer.legal, className: 'ds-legal' }),
      ],
    })),
  },
];

export default sections;
