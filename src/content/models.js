// 3D models and semantic palettes ported from Modeletto, mapped to Maquette's hero and API layers.

const PAVED = '#eefbea';
const LAWN = '#d7ffd7';
const PLANTED = '#c6f2bc';
const POND = '#c2ead6';
const PINK = '#f3d6ec';
const PINK_LIGHT = '#fbeff9';
const PINK_MID = '#e7c4de';
const PINK_DARK = '#ddb3d2';

export const HERO_COLOURS = {
  Terrain: LAWN,
  Pedestrian: PAVED,
  Sidewalk: PAVED,
  Highway: PAVED,
  Parking: PAVED,
  Playground: PAVED,
  Park: LAWN,
  Grassland: LAWN,
  Grass: PLANTED,
  Garden: PLANTED,
  Flowerbed: PLANTED,
  Water: POND,
  Foliage: '#99d973',
  'Foliage conifer': '#6fae4f',
  Bark: PINK_DARK,
  Building: PINK,
  Facade: PINK,
  Roof: PINK_DARK,
  Concrete: PINK,
  Timber: PINK,
  'Treated timber': PINK,
  Floor: PAVED,
  Porcelain: PINK_LIGHT,
  'Printed film white': PINK_LIGHT,
  'Diffusing acrylic': PINK_LIGHT,
  'Powder coated steel cream': PINK_LIGHT,
  'Tinted glass': PINK_MID,
  'Stainless steel': PINK_MID,
  'Galvanized steel': PINK_MID,
  'Powder coated aluminium grey': PINK_MID,
  'Polycarbonate amber': PINK_MID,
  'Polycarbonate green': PINK_MID,
  'Polycarbonate red': PINK_MID,
  'Cast iron': PINK_DARK,
  'Painted cast iron': PINK_DARK,
  'Painted steel red': PINK_DARK,
  'Patinated bronze': PINK_DARK,
  'Powder coated steel blue': PINK_DARK,
  'Powder coated steel charcoal': PINK_DARK,
  'Powder coated steel green': PINK_DARK,
};

export const HERO_MODEL = {
  assets: [{ src: './models/hero/st-james-park.glb', smooth: true, turn: 82 }],
  label: 'St. James Park, every layer',
  colours: HERO_COLOURS,
  fit: 0.3,
  sway: 6,
  follow: 8,
  labels: [
    { on: 'Park 3', text: 'St. James Park' },
    { on: 'Bell tower 1', text: 'Bell tower' },
    { on: 'Tree 45', text: 'Japanese katsura' },
    { on: 'Tree 58', text: 'Elm' },
    { on: 'Tree 57', text: 'Pin oak' },
    { on: 'Bicycle rental 1', text: 'Bicycle rental' },
  ],
};

export const LAYER_MODELS = {
  buildings: {
    assets: [{ src: './models/buildings/st-george-the-martyr.glb' }],
    colours: { Building: '#f3d6ec', Facade: '#f3d6ec', Roof: '#ddb3d2', Floor: '#7a6450' },
  },
  terrain: {
    assets: [{ src: './models/terrain/rosedale-ravine-lands.glb', smooth: true }],
    colours: { Terrain: '#cdb89c' },
  },
  land_use: {
    assets: [{ src: './models/land-use/love-park.glb', smooth: true }],
    colours: {
      Terrain: '#e4e2df',
      Pedestrian: '#f3ebe0',
      Grass: '#baff90',
      Park: '#d7ffd7',
      Garden: '#99d973',
      Flowerbed: '#6fae4f',
      Pond: '#8fdcff',
    },
  },
  trees: {
    assets: [
      { src: './models/trees/conifer-large.glb', at: [-6, 1.2], turn: 30 },
      { src: './models/trees/default-round-medium.glb', at: [3, -3], turn: 140 },
      { src: './models/trees/ornamental-small.glb', at: [3, 4.2], turn: 250 },
    ],
    colours: { Foliage: '#99d973', 'Foliage conifer': '#6fae4f', Bark: '#a38d72' },
  },
  roads: {
    assets: [{ src: './models/roads/augusta-and-baldwin.glb', smooth: true }],
    colours: { Highway: '#a38d72', Sidewalk: '#f3ebe0', Terrain: '#e4e2df' },
  },
  rails: {
    assets: [{ src: './models/rails/bathurst-rail-corridor.glb', smooth: true }],
    colours: {
      Railway: '#cdb89c',
      Terrain: '#e4e2df',
      Highway: '#a38d72',
      Parking: '#cdb89c',
      Grass: '#baff90',
      Park: '#d7ffd7',
      Wood: '#99d973',
      Pitch: '#6fae4f',
      Allotments: '#99d973',
      Construction: '#e9e0d0',
    },
  },
  watercourses: {
    assets: [{ src: './models/watercourses/mud-creek.glb', smooth: true }],
    colours: { Terrain: '#cdb89c' },
  },
  furniture: {
    assets: [
      { src: './models/props/transit-shelter.glb', at: [0, 0] },
      { src: './models/props/street-lamp.glb', at: [2.5, 0.9] },
      { src: './models/props/bench.glb', at: [-1.7, 2.1], turn: 12 },
      { src: './models/props/waste-basket.glb', at: [-0.3, 2.4] },
      { src: './models/props/bicycle-parking.glb', at: [2.8, 2.6], turn: 18 },
      { src: './models/props/bicycle-parking.glb', at: [3.6, 2.9], turn: 18 },
    ],
    colours: {
      Timber: '#f3d6ec',
      'Diffusing acrylic': '#fbeff9',
      'Tinted glass': '#ddb3d2',
      'Powder coated steel charcoal': '#7a6450',
      'Powder coated aluminium grey': '#a38d72',
      'Galvanized steel': '#a38d72',
      'Powder coated steel green': '#7a6450',
    },
  },
  barriers: {
    assets: [
      { src: './models/barriers/lift-gate.glb', at: [0, 0] },
      { src: './models/barriers/gate.glb', at: [2.6, 0] },
      { src: './models/barriers/bollard.glb', at: [2.1, 1.5] },
      { src: './models/barriers/bollard.glb', at: [2.9, 1.6] },
      { src: './models/barriers/bollard.glb', at: [3.7, 1.5] },
      { src: './models/barriers/block.glb', at: [-2.7, 1.3], turn: 20 },
      { src: './models/barriers/block.glb', at: [-3.1, -0.1], turn: -10 },
      { src: './models/barriers/jersey-barrier.glb', at: [-0.6, -2.3], turn: 4 },
    ],
    colours: {
      'Powder coated steel charcoal': '#5a4635',
      'Powder coated aluminium white': '#f3ebe0',
      'Reflective film red': '#a38d72',
      Concrete: '#cdb89c',
    },
  },
  infrastructure: {
    assets: [
      { src: './models/infrastructure/prince-edward-viaduct.glb', smooth: true },
      { src: './models/infrastructure/prince-edward-viaduct-drawn.glb' },
    ],
    colours: {
      Deck: '#fbf9f5',
      Pier: '#fbf9f5',
      Bridge: '#fbf9f5',
      Viaduct: '#fbf9f5',
      'Bridge road': '#fbf9f5',
      Water: '#8fdcff',
      ...Object.fromEntries(
        ['Terrain', 'Highway', 'Sidewalk', 'Parking', 'Railway', 'Track', 'Grass', 'Park', 'Garden', 'Wood', 'Scrub', 'Playground', 'Construction', 'Swimming pool']
          .map((name) => [name, '#cdb89c']),
      ),
    },
  },
  imagery: {
    assets: [{ src: './models/imagery/grange-park.webp', width: 175.5 }],
  },
  point_cloud: {
    assets: [{ src: './models/point-cloud/john-street.pcd' }],
  },
};

export default HERO_MODEL;
