// Copy for every section of the Maquette landing page, from the landing copy artifact.
// Values written "X" are still to be decided.

export const header = {
  links: [
    { label: 'API', href: '#layers' },
    { label: 'Rhino Plugin', href: '#rhino' },
    { label: 'Pricing', href: '#pricing' },
  ],
  action: { label: 'Log in', href: '#login' },
};

export const hero = {
  // One entry per line; { mark } is set on an ink block, { underline } is underlined.
  title: [
    ['Any site in the world ', { mark: 'in 3D' }],
    ['in your project.'],
    [{ underline: 'From official sources.' }],
  ],
  text: 'As an API for your tools, or a plugin for Rhino.',
  action: { label: 'Try the API', href: '#layers' },
  orbit: ['terrain', 'roads', 'rails', 'trees', 'buildings'],
};

export const statement = {
  title: 'Why Maquette?',
  text: "Design, simulation and AI agents all need accurate site context. Getting it usually means days of GIS and 3D work across endless geoportals, slow, unreliable and in every format, with data under different licences. We've built that pipeline once, optimized it for speed and quality, and made it one API call, or one click in our Rhino plugin.",
};

export const api = {
  title: 'Maquette API',
  text: ['Send an outline and get the site back as ', { label: 'CityJSON', href: 'https://www.cityjson.org/specs/' }, ' or glTF. Choose the layers you need, each with its own settings.'],
  links: [{ label: 'Read the docs', href: '#docs' }],
  testimonial: {
    quote: "We built Maquette's API into our shadow study plugin for Rhino and Revit. Our users now get the real buildings, trees and terrain around their site with the study itself, instead of spending days modelling context first.",
    name: 'Alex Reiner',
    role: 'Founder, Aperture Tools',
  },
};

export const rhino = {
  title: 'Maquette for Rhino and Grasshopper',
  text: "Outline a site in Rhino or Grasshopper and press Build. The model comes in on its own layers, with every object's facts and sources.",
  links: [{ label: 'Download for Rhino 8', href: '#download' }],
  video: 'Video: building a site in Rhino, from outline to model',
  testimonial: {
    quote: 'What used to take our team a week now takes minutes, and the models are more accurate and more beautiful.',
    name: 'Raj Mohabeer',
    role: 'Principal, RMP',
  },
};

export const coverage = {
  title: 'Data you can trust',
  text: "Worldwide, with official city and national data wherever it's published. Every source is in the Maquette catalogue, with where it covers, its licence and when it was last updated.",
  links: [
    { label: 'Browse the catalogue', href: '#catalogue' },
    { label: 'Read about our pipeline', href: '#pipeline' },
  ],
  map: 'Map: the places with official data marked',
};

export const compared = {
  title: 'How we stack up',
  text: 'Less expensive and faster than the competition.',
};

export const pricing = {
  title: 'Pricing',
  text: 'Free to start. Every plan gets the same data at full quality. Plans differ only in the total area you can build in a month, across as many builds as you like.',
  plans: [
    {
      name: 'Basic',
      blurb: 'For trying Maquette and small projects.',
      price: '$0',
      period: 'a month',
      features: [
        { mark: '✓', text: 'As many builds as you like, up to X km² a month' },
        { mark: '✓', text: 'Full quality, every layer, every format' },
        { mark: '✓', text: 'Access to every plugin' },
      ],
      action: { label: 'Try Basic', href: '#start' },
    },
    {
      name: 'Pro',
      blurb: 'For design studios and developers.',
      price: '$X',
      period: 'a month',
      highlight: true,
      features: [
        { mark: '+', text: 'Everything in Basic' },
        { mark: '✓', text: 'X km² a month, then $X per km²' },
        { mark: '✓', text: 'Your whole team, one shared allowance' },
        { mark: '✓', text: 'Slack support' },
      ],
      action: { label: 'Try Pro', href: '#start', variant: 'primary' },
    },
    {
      name: 'Enterprise',
      blurb: 'For large firms and products at scale.',
      price: 'Custom',
      features: [
        { mark: '+', text: 'Everything in Pro' },
        { mark: '✓', text: 'Volume pricing' },
      ],
      action: { label: 'Contact us', href: '#contact' },
    },
  ],
};

export const footerCta = {
  title: 'Start building with Maquette.',
  text: 'Create an account and get your API key.',
  actions: [
    { label: 'Create an account', href: '#start', variant: 'primary' },
    { label: 'Try it in Rhino', href: '#rhino' },
  ],
};

export const footer = {
  links: [
    { label: 'Docs', href: '#docs' },
    { label: 'Terms', href: '#terms' },
    { label: 'Privacy', href: '#privacy' },
    { label: 'Contact', href: '#contact' },
  ],
  legal: '© 2026 Flatwriter, Inc.',
};
