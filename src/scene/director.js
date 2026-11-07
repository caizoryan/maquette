import { validatePose } from './pose.js';
import { createScrollInput } from './scroll-input.js';

const clamp = (value) => Math.max(0, Math.min(1, value));

// Anchors are relative to a page section, not the fixed canvas or hardcoded page pixels.
// An anchor may name its own tracked element with `section`; edge is 'top', 'middle' or 'bottom'.
export function resolveScrollBinding(binding, position, {
  scroll, height, measurementScroll = scroll, positions = {},
}) {
  const edgeOf = (bounds, edge) => (edge === 'middle' ? (bounds.top + bounds.bottom) / 2 : bounds[edge]);
  const anchor = ({ section, edge = 'top', viewport = 0 } = {}) => (
    measurementScroll + edgeOf(section ? positions[section] : position, edge) - height * viewport
  );
  const start = anchor(binding.start);
  const measuredEnd = anchor(binding.end || { edge: 'bottom', viewport: 0 });
  // Timed triggers need only a start anchor; zero-height sections are still valid triggers.
  const end = binding.driver === 'timed' ? Math.max(start + 1, measuredEnd) : measuredEnd;
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    throw new TypeError(`Invalid scroll range for ${binding.id}.`);
  }
  return { start, end, progress: clamp((scroll - start) / (end - start)) };
}

// Every tracked element a binding measures: its section and any its anchors name.
const anchorSections = (binding) => [binding.section, binding.start?.section, binding.end?.section].filter(Boolean);

// A small viewport-relative deadband prevents section-entry playback retriggering at a boundary.
export function selectScrollBinding(candidates, scroll, owner, hysteresis = 0) {
  const index = candidates.findIndex(({ binding }) => binding.id === owner);
  if (index >= 0) {
    const current = candidates[index];
    const next = candidates[index + 1];
    if (scroll >= current.start - hysteresis && (!next || scroll < next.start + hysteresis)) return current;
  } else if (owner === 'initial-state' && candidates[0] && scroll < candidates[0].start + hysteresis) {
    return undefined;
  }
  return candidates.filter((candidate) => scroll >= candidate.start).at(-1);
}

// Owns selection and choreography only. Sampling, offsets, and rendering stay in the scene.
export function createDirector({ state, scene, manifest }) {
  const states = new Map();
  const transitions = new Map();
  const played = new Set();
  let ready = false;
  let suspended = true;
  let disposed = false;
  let owner = null;
  let lastProgress = null;
  let revision = 0;
  let lastScroll = null;

  function registerState(id, definition) {
    if (!id) throw new TypeError('State ID is required.');
    validatePose(definition.pose);
    states.set(id, structuredClone(definition));
  }

  function registerTransition(id, definition) {
    if (!id || !states.has(definition.to) || (definition.from && !states.has(definition.from))) {
      throw new TypeError(`Invalid states for transition ${id}.`);
    }
    scene.registerAnimation(id, { state: definition.data, url: definition.url, sheetId: definition.sheetId || id });
    transitions.set(id, { ...definition });
  }

  Object.entries(manifest.states).forEach(([id, definition]) => registerState(id, definition));
  Object.entries(manifest.transitions).forEach(([id, definition]) => registerTransition(id, definition));
  if (!states.has(manifest.initialState) || !transitions.has(manifest.initialTransition)) {
    throw new TypeError('Choreography requires an initial state and transition.');
  }
  for (const [id, definition] of transitions) {
    if (definition.next && !transitions.has(definition.next)) throw new TypeError(`Unknown next transition for ${id}.`);
  }
  const bindings = manifest.bindings || [];
  const ids = new Set();
  for (const binding of bindings) {
    if (!binding.id || ids.has(binding.id) || !transitions.has(binding.transition) || !['scroll', 'timed'].includes(binding.driver)) {
      throw new TypeError(`Invalid scene binding: ${binding.id}`);
    }
    ids.add(binding.id);
  }

  function selectState(id) {
    state.sceneActiveState.next(id);
    const definition = states.get(id);
    if (definition?.presentation) scene.setPresentation(definition.presentation);
  }

  function runTransition(id, options = {}) {
    const definition = transitions.get(id);
    if (!definition) throw new Error(`Unknown scene transition: ${id}`);
    const token = ++revision;
    state.sceneActiveState.next(null);
    scene.setPresentation(states.get(definition.to).presentation);
    return scene.play(id, {
      directed: true,
      interaction: options.interaction ?? definition.interaction ?? false,
      afterInteraction: states.get(definition.to).interaction ?? true,
      onComplete() {
        if (disposed || token !== revision) return;
        selectState(definition.to);
        if (definition.next) runTransition(definition.next, options);
        else options.onComplete?.();
      },
      onError(error) {
        if (disposed || token !== revision) return;
        options.onError?.(error);
      },
    });
  }

  function sync(force = false, input = scrollInput.value()) {
    if (!ready || suspended || disposed) return;
    const { positions, scroll, height, measurementScroll } = input;
    const direction = lastScroll === null ? 0 : Math.sign(scroll - lastScroll);
    lastScroll = scroll;
    // Wait for all bound sections so partially mounted layout cannot select the wrong owner.
    if (bindings.some((binding) => anchorSections(binding).some((section) => !positions[section]))) return;
    const candidates = bindings.map((binding) => ({
      binding, ...resolveScrollBinding(binding, positions[binding.section], { scroll, height, measurementScroll, positions }),
    })).sort((a, b) => a.start - b.start);
    // Once its start is crossed, a binding holds ownership until the next binding starts.
    const selected = selectScrollBinding(candidates, scroll, force ? null : owner, height * (manifest.hysteresis ?? 0.01));
    const nextOwner = selected?.binding.id ?? 'initial-state';
    const changed = owner !== nextOwner;
    if (changed || force) {
      revision++;
      owner = nextOwner;
      lastProgress = null;
    }

    if (!selected) {
      if (!changed && !force) return;
      const id = manifest.initialState;
      const definition = states.get(id);
      selectState(id);
      scene.transitionTo(definition.pose, 300, {
        directed: true, interaction: false, afterInteraction: definition.interaction ?? true,
      });
      return;
    }

    const { binding, progress } = selected;
    const definition = transitions.get(binding.transition);
    if (binding.driver === 'scroll') {
      if (lastProgress === progress && !force) return;
      lastProgress = progress;
      const sampledProgress = scene.reducedMotion ? 1 : progress;
      state.sceneActiveState.next(sampledProgress === 1 ? definition.to : sampledProgress === 0 ? definition.from ?? null : null);
      // A binding's endPresentation takes over once its scroll has played to the end.
      const presentation = states.get(definition.to).presentation;
      scene.setPresentation(sampledProgress === 1 && binding.endPresentation
        ? { ...presentation, ...binding.endPresentation }
        : presentation);
      // Reduced motion keeps navigation meaningful without continuously moving the camera.
      scene.seek(binding.transition, sampledProgress, {
        directed: true,
        interaction: binding.interaction ?? definition.interaction ?? false,
      });
    } else if (changed || force) {
      const wrongDirection = binding.direction === 'forward' && direction < 0
        || binding.direction === 'backward' && direction > 0;
      if (wrongDirection || (played.has(binding.id) && binding.replay !== 'entry')) {
        selectState(definition.to);
        scene.seek(binding.transition, 1, { directed: true, interaction: states.get(definition.to).interaction ?? true });
      } else {
        played.add(binding.id);
        runTransition(binding.transition, { interaction: binding.interaction ?? definition.interaction });
      }
    }
  }

  function resumeScroll() {
    suspended = false;
    sync(true);
  }

  function playTransition(id, options = {}) {
    if (!transitions.has(id)) throw new Error(`Unknown scene transition: ${id}`);
    suspended = true;
    owner = null;
    return runTransition(id, {
      ...options,
      onComplete() {
        options.onComplete?.();
        if (options.resumeScroll) resumeScroll();
      },
      onError(error) {
        options.onError?.(error);
        if (options.resumeScroll) resumeScroll();
      },
    });
  }

  function goTo(id, { duration = 800, interaction = false, resumeScroll: resume = false } = {}) {
    const definition = states.get(id);
    if (!definition) throw new Error(`Unknown scene state: ${id}`);
    suspended = true;
    owner = null;
    const token = ++revision;
    state.sceneActiveState.next(null);
    scene.setPresentation(definition.presentation);
    return scene.transitionTo(definition.pose, duration, {
      directed: true,
      interaction, afterInteraction: definition.interaction ?? true,
      onComplete() {
        if (disposed || token !== revision) return;
        selectState(id);
        if (resume) resumeScroll();
      },
    });
  }

  const unsubscribeRequests = scene.onRequest((request) => {
    if (request.directed) return;
    suspended = true;
    revision++;
    owner = null;
    lastProgress = null;
  });
  const scrollInput = createScrollInput({
    state,
    response: manifest.scrollResponse ?? 12,
    reducedMotion: scene.reducedMotion,
    onChange: (input) => sync(false, input),
  });
  const unsubscribeReady = scene.onReady(({ hasPendingRequest }) => {
    ready = true;
    // Respect requests made before model loading instead of overwriting them with startup.
    if (hasPendingRequest) return;
    playTransition(manifest.initialTransition, { resumeScroll: true });
  });

  return {
    registerState, registerTransition, playTransition, goTo, resumeScroll,
    pauseScroll: () => { suspended = true; },
    get activeBinding() { return owner; },
    dispose() {
      disposed = true;
      revision++;
      unsubscribeRequests();
      scrollInput.dispose();
      unsubscribeReady();
    },
  };
}
