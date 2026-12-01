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
  CoverageMap,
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
  Video,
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
        Display({ text: hero.title, tag: 'h1', className: 'ds-hero-title' }),
        Byline({ text: hero.text, className: 'ds-hero-byline' }),
        dom(
          'div.ds-button-row',
          Button({ ...hero.action, variant: 'primary', className: 'ds-hero-action' }),
        ),
      ];
      // .ds-hero-card is display: contents on desktop (placing model & panel in the 5-column
      // subgrid) and becomes a bordered paper card on phones (<= 700px).
      return section(
        'hero',
        { 'aria-label': 'Introduction' },
        dom(
          'div.ds-hero-card',
          scene ? dom('div.ds-hero-panel', ...content) : Panel({ edges: 'x', className: 'ds-hero-panel', children: content }),
          scene ? dom('div.ds-hero-model') : Placeholder({ label: '3D', className: 'ds-hero-model' }),
        ),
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
      Video({
        label: 'Tutorial: building a site model in Rhino, from outline to model',
        ratio: '1928 / 1080',
        src: 'https://customer-s3964182r1u6zcih.cloudflarestream.com/691ddf0689935f0ad0214edb1737289b/manifest/video.m3u8',
        poster: 'https://customer-s3964182r1u6zcih.cloudflarestream.com/691ddf0689935f0ad0214edb1737289b/thumbnails/thumbnail.jpg?time=410s&height=1080',
      }),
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
      CoverageMap({
        label: 'Places with official data',
        places: [{ name: 'Toronto', lon: -79.39, lat: 43.66 }],
      }),
    ),
  },
  {
    id: 'compared',
    title: 'How we stack up',
    render: () => section(
      'compared',
      { id: 'compared' },
      SectionHeader(compared),
      ComparisonTable({
        label: 'Maquette compared with Cityweft, Cadmapper and TopoExport',
        ...comparison,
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
