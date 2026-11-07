import { DEFAULT_POSE, poseToValues } from './pose.js';

export const SCENE_PROJECT_URL = new URL('../../assets/scene.theatre-project.json', import.meta.url);
export const SCENE_OBJECT = 'Scene';
export const REVEAL_EASE = [0.16, 1, 0.3, 1];
export const SINE_EASE = [0.37, 0, 0.63, 1];

export function validateProjectState(state) {
  if (!state || state.definitionVersion !== '0.4.0' || !state.sheetsById || typeof state.sheetsById !== 'object' || Array.isArray(state.sheetsById) || !Array.isArray(state.revisionHistory)) {
    throw new TypeError('Import a Theatre Studio project export (not an old version-2 clip).');
  }
  for (const [id, sheet] of Object.entries(state.sheetsById)) {
    if (!sheet || typeof sheet !== 'object') throw new TypeError(`Invalid Theatre sheet: ${id}`);
    const sequence = sheet.sequence;
    if (sequence && (sequence.type !== 'PositionalSequence' || !Number.isFinite(sequence.length) || sequence.length <= 0)) {
      throw new TypeError(`Invalid sequence in sheet ${id}.`);
    }
  }
  return state;
}

// Only used to seed dynamic transitions/reveals. Theatre performs all runtime interpolation.
export function keyframeTrack(id, keys, ease = SINE_EASE) {
  return {
    type: 'BasicKeyframedTrack',
    keyframes: keys.map(({ position, value }, index) => ({
      id: `${id}-key-${index}`, position, value: structuredClone(value), connectedRight: true,
      handles: [ease[2], ease[3], ease[0], ease[1]], type: 'bezier',
    })),
  };
}

export function createSheetState(length, defaults, channels, objectKey = SCENE_OBJECT) {
  const trackData = {};
  const trackIdByPropPath = {};
  channels.forEach(({ path, keys, ease }, index) => {
    const id = `track-${index}`;
    trackData[id] = keyframeTrack(id, keys, ease);
    trackIdByPropPath[JSON.stringify(path)] = id;
  });
  return {
    staticOverrides: { byObject: { [objectKey]: structuredClone(defaults) } },
    sequence: {
      type: 'PositionalSequence', length, subUnitsPerUnit: 60,
      tracksByObject: { [objectKey]: { trackData, trackIdByPropPath } },
    },
  };
}

export function makeProjectState(sheetsById) {
  return validateProjectState({ definitionVersion: '0.4.0', revisionHistory: [], sheetsById });
}

export function valueLeaves(value, prefix = []) {
  if (value && typeof value === 'object' && !('r' in value && 'g' in value && 'b' in value)) {
    return Object.entries(value).flatMap(([key, child]) => valueLeaves(child, [...prefix, key]));
  }
  return [{ path: prefix, value }];
}

export function poseTransitionState(from, to, duration) {
  const initial = poseToValues(from);
  const final = poseToValues(to);
  const read = (path) => path.reduce((value, key) => value[key], final);
  const length = Math.max(0.001, duration / 1000);
  return makeProjectState({ Transition: createSheetState(length, initial,
    valueLeaves(initial).map(({ path, value }) => ({ path, keys: [{ position: 0, value }, { position: length, value: read(path) }] })),
  ) });
}

export function staticSceneSheet(pose = DEFAULT_POSE, length = 1) {
  return createSheetState(length, poseToValues(pose), []);
}
