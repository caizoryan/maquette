import { getProject, types, val } from '../libs/theatre.js';
import { DEFAULT_POSE, poseToValues, valuesToPose } from './pose.js';
import { SCENE_OBJECT, validateProjectState } from './theatre-data.js';

let serial = 0;
const urlCache = new Map();
const stateCache = new WeakMap();

export function sceneSchema() {
  const defaults = poseToValues(DEFAULT_POSE);
  const vector = (value, rotation = false) => Object.fromEntries(Object.entries(value).map(([key, number]) => [
    key, types.number(number, { nudgeMultiplier: rotation ? 0.01 : 0.1 }),
  ]));
  return {
    camera: {
      position: vector(defaults.camera.position), target: vector(defaults.camera.target),
      zoom: types.number(1, { range: [0.01, 5], nudgeMultiplier: 0.01 }),
    },
    modelRotation: vector(defaults.modelRotation, true),
    effects: {
      disturbance: types.number(defaults.effects.disturbance, { range: [0, 80] }),
      vicinity: types.number(defaults.effects.vicinity, { range: [0, 80] }),
      lineWidth: types.number(defaults.effects.lineWidth, { range: [0, 5], nudgeMultiplier: 0.01 }),
      lineColor: types.rgba(defaults.effects.lineColor),
    },
  };
}

export function sceneClip(sheet) {
  const object = sheet.object(SCENE_OBJECT, sceneSchema());
  return {
    sheet, object,
    get duration() { return val(sheet.sequence.pointer.length) * 1000; },
    sample(progress) {
      sheet.sequence.position = Math.max(0, Math.min(1, progress)) * val(sheet.sequence.pointer.length);
      return valuesToPose(object.value);
    },
  };
}

export async function loadProject(source) {
  const isState = Boolean(source?.sheetsById);
  const cache = isState ? stateCache : urlCache;
  const key = isState ? source : String(source);
  if (!cache.has(key)) {
    const pending = (async () => {
      let state = source;
      if (!isState) {
        const response = await fetch(source);
        if (!response.ok) throw new Error(`Unable to load Theatre project (${response.status}).`);
        state = await response.json();
      }
      validateProjectState(state);
      const project = getProject(`Maquette Runtime ${++serial}`, { state });
      await project.ready;
      return { project, state };
    })();
    cache.set(key, pending);
    pending.catch(() => { if (cache.get(key) === pending) cache.delete(key); });
  }
  return cache.get(key);
}

export async function loadSceneClip(source, id) {
  const descriptor = source?.url || source?.state ? source : { url: source };
  const { project, state } = await loadProject(descriptor.state || descriptor.url);
  const sheetId = descriptor.sheetId || id;
  if (!state.sheetsById[sheetId]) throw new Error(`Theatre project has no sheet named ${sheetId}.`);
  return sceneClip(project.sheet(sheetId));
}

export function transientSceneClip(state) {
  const project = getProject(`Maquette Transition ${++serial}`, { state });
  return sceneClip(project.sheet('Transition'));
}
