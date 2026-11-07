import { SCENE_PROJECT_URL } from '../../scene/theatre-data.js';

// Page choreography lives here; Theatre Studio exports contain sheets, never section bindings.
const pose = (position, vicinity, disturbance = 0) => ({
  camera: { position, target: [0, 1, 0], zoom: 1 },
  modelRotation: [0, 0, 0],
  effects: { disturbance, vicinity, lineColor: '#ba5c38', lineWidth: 0.8 },
});

export const choreography = {
  initialState: 'hero',
  initialTransition: 'intro',
  scrollResponse: 8, // Higher = faster catch-up; 0 disables scroll smoothing.
  states: {
    hero: {
      pose: pose([18.358860439077667, 13.33617048926244, 20.178759650513687], 80),
      interaction: true,
      presentation: { opacity: 1, translateY: '0vh', scale: 1 },
    },
    overview: {
      pose: pose([-32, 9, 17], 72),
      interaction: true,
      presentation: { opacity: 1, translateY: '0vh', scale: 0.95 },
    },
  },
  transitions: {
    intro: { to: 'hero', url: SCENE_PROJECT_URL, sheetId: 'intro' },
    'hero-to-overview': {
      from: 'hero', to: 'overview',
      url: SCENE_PROJECT_URL, sheetId: 'hero-to-overview',
    },
  },
  bindings: [
    {
      id: 'hero-scroll',
			section: 'hero',
			transition: 'hero-to-overview',
			driver: 'scroll',
      start: { edge: 'top', viewport: 0 },
      // Lands as the top of the layer tabs' panel comes into view at the bottom of the window.
      end: { section: 'layer-tabs', edge: 'bottom', viewport: 1 },
      interaction: true,
      // Once landed, the layer viewer shows the model, so the page's canvas fades out.
      endPresentation: { opacity: 0 },
    },
  ],
};
