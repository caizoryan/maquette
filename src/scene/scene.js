import { animate, revealEase } from '../libs/motion.js';
import initCity from '../libs/city.js';
import { init as initShader } from '../libs/component-shader.js';
import { createAnimationController, loadAnimation, sampleAnimation } from './animation.js';
import { SCENE_PROJECT_URL, validateProjectState } from './theatre-data.js';
import { applyOffsets, createOffsets } from './interaction.js';
import { CITY_MODEL_PLACEMENT, CITY_MODEL_URL } from '../content/models.js';

const INTRO_SOURCE = { url: SCENE_PROJECT_URL, sheetId: 'intro' };
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createScene({ state, host, animations = {} }) {
  const registry = new Map(Object.entries({ intro: INTRO_SOURCE, ...animations }));
  const cache = new Map();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const offsets = createOffsets();
  const animation = createAnimationController({ applyPose: (pose) => { desiredPose = pose; } });
  const readyListeners = new Set();
  const completeListeners = new Set();
  const requestListeners = new Set();
  const subscriptions = [];
  let city;
  let shader;
  let ready = false;
  let disposed = false;
  let desiredPose;
  let displayedPose;
  let frame = null;
  let requestSerial = 0;
  let pendingRequest = state.sceneRequest.value();
  let introPlayback = null;
  let interactionEnabled = false;
  let interactionUpdater = null;
  let appearanceAnimation;
  let presentationKey = null;

  function publishStatus(status, animationId = null, error) {
    state.sceneStatus.next({ status, animationId, ...(error ? { error: error.message || String(error) } : {}) });
  }

  function revealLanding() {
    if (!state.landingIntroStarted.value()) state.landingIntroStarted.next(true);
  }

  function publishTarget(pose) {
    state.sceneRequestedPose.next(structuredClone(pose));
  }

  // Presentation is intentionally separate from 3D tracks and configured by the director.
  function setPresentation({ opacity = 1, translateY = '0vh', scale = 1 } = {}, duration = 900) {
    const key = JSON.stringify([opacity, translateY, scale]);
    if (key === presentationKey) return;
    presentationKey = key;
    appearanceAnimation?.cancel();
    appearanceAnimation = animate(host, { opacity, translateY, scale, duration: reducedMotion ? 1 : duration, ease: revealEase });
  }

  function applyPose(pose) {
    city.setCamera(pose.camera);
    city.modelRoot.rotation.set(...pose.modelRotation);
    shader.setParameters(pose.effects);
    displayedPose = structuredClone(pose);
  }

  function render(now) {
    frame = null;
    if (!ready || disposed) return;
    if (introPlayback && introPlayback.startedAt === null) introPlayback.startedAt = now;
    animation.update(now);
    if (introPlayback && now - introPlayback.startedAt >= introPlayback.duration * 0.76) revealLanding();

    let moving = false;
    if (interactionEnabled && !reducedMotion) moving = interactionUpdater?.(structuredClone(desiredPose), now) || false;
    const pose = interactionEnabled && !reducedMotion ? applyOffsets(desiredPose, offsets) : desiredPose;
    applyPose(pose);
    shader.update({ disturb: true, randomize: false });
    if (animation.running || moving) requestRender();
  }

  function requestRender() {
    if (ready && !disposed && frame === null) frame = requestAnimationFrame(render);
  }

  async function getAnimation(id) {
    if (!registry.has(id)) throw new Error(`Unknown scene animation: ${id}`);
    if (!cache.has(id)) {
      const source = registry.get(id);
      const promise = loadAnimation(source, id);
      cache.set(id, promise);
      promise.catch(() => { if (cache.get(id) === promise) cache.delete(id); });
    }
    return cache.get(id);
  }

  // Accept a Studio export, its URL, or {url/state, sheetId} for a sheet in that project.
  function registerAnimation(id, source) {
    if (typeof id !== 'string' || !id || !source) throw new TypeError('Animation registration requires an ID and source.');
    if (source.sheetsById) source = { state: source, sheetId: id };
    if (source.state) { validateProjectState(source.state); source = { ...source, state: structuredClone(source.state) }; }
    registry.set(id, source);
    cache.delete(id);
  }

  function complete(request, serial) {
    if (disposed || serial !== requestSerial) return;
    introPlayback = null;
    if (request.animationId === 'intro') revealLanding();
    interactionEnabled = request.afterInteraction ?? true;
    publishStatus('ready', request.animationId);
    const event = { type: request.type, animationId: request.animationId ?? null };
    completeListeners.forEach((listener) => listener(event));
    request.onComplete?.(event);
    requestRender();
  }

  async function handleRequest(request) {
    if (!request || disposed) return;
    requestListeners.forEach((listener) => listener(request));
    if (!ready) { pendingRequest = request; return; }
    const serial = ++requestSerial;
    // Latest request owns the scene even while its asset loads.
    animation.stop();
    if (introPlayback) revealLanding();
    introPlayback = null;
    try {
      if (request.type === 'play' || request.type === 'seek') {
        const id = request.animationId;
        if (request.url || request.data) registerAnimation(id, { url: request.url, state: request.data, sheetId: request.sheetId || id });
        const data = await getAnimation(id);
        if (disposed || serial !== requestSerial) return;
        interactionEnabled = request.interaction ?? false;
        if (request.type === 'seek') {
          const progress = clamp(Number(request.progress) || 0, 0, 1);
          animation.seek(data, progress);
          publishTarget(desiredPose);
          publishStatus('ready', id);
        } else {
          publishTarget(sampleAnimation(data, 1));
          publishStatus('playing', id);
          if (id === 'intro') introPlayback = { duration: data.duration, startedAt: null };
          if (reducedMotion) {
            animation.seek(data, 1);
            complete(request, serial);
          } else animation.play(data, () => complete(request, serial));
        }
      } else if (request.type === 'transition') {
        const enabled = request.interaction ?? false;
        // With offsets enabled, interpolate the base pose to avoid applying them twice.
        const from = enabled ? desiredPose : (displayedPose || desiredPose);
        animation.transitionTo(request.pose, reducedMotion ? 1 : (request.duration ?? 800), () => complete(request, serial), from);
        interactionEnabled = enabled;
        publishTarget(request.pose);
        publishStatus('playing');
      } else throw new Error(`Unsupported scene request: ${request.type}`);
      requestRender();
    } catch (error) {
      if (!disposed && serial === requestSerial) {
        publishStatus('error', request.animationId, error);
        request.onError?.(error);
      }
    }
  }

  async function initialize() {
    publishStatus('loading', 'intro');
    try {
      const data = await getAnimation('intro');
      if (disposed) return;
      const initialPose = sampleAnimation(data, 0);
      city = await initCity(host, {
        modelUrl: CITY_MODEL_URL, ...CITY_MODEL_PLACEMENT, alpha: true, backgroundColor: null,
        camera: initialPose.camera, enableOrbitZoom: false, enableDamping: false,
        autoRender: false, autoResize: false,
      });
      if (disposed) { city.dispose(); return; }
      shader = initShader(host, {
        source: city, outputBackground: null, ...initialPose.effects, lineOpacity: 1,
        ariaLabel: 'Animated georeferenced city model', stableDisturbance: true,
        autoRender: false, autoResize: false, autoUpdateOnControlChange: false,
      });
      ready = true;
      animation.seek(data, 0);
      setPresentation();
      publishStatus('ready');
      if (pendingRequest) {
        const request = pendingRequest;
        pendingRequest = null;
        revealLanding();
        readyListeners.forEach((listener) => listener({ hasPendingRequest: true }));
        handleRequest(request);
      } else readyListeners.forEach((listener) => listener({ hasPendingRequest: false }));
      requestRender();
    } catch (error) {
      if (!disposed) { publishStatus('error', 'intro', error); revealLanding(); }
    }
  }

  subscriptions.push(state.sceneRequest.subscribe(handleRequest));
  subscriptions.push(state.pointerPosition.subscribe(requestRender));
  subscriptions.push(state.resizeSignal.subscribe(() => { shader?.resize(); requestRender(); }));

  const api = {
    offsets,
    reducedMotion,
    registerAnimation,
    getAnimation,
    play: (animationId, options = {}) => handleRequest({ ...options, type: 'play', animationId }),
    seek: (animationId, progress, options = {}) => handleRequest({ ...options, type: 'seek', animationId, progress }),
    transitionTo: (pose, duration = 800, options = {}) => handleRequest({ ...options, type: 'transition', pose, duration }),
    setPresentation,
    requestRender,
    setInteractionUpdater: (updater) => { interactionUpdater = updater; requestRender(); },
    setInteractionEnabled: (enabled) => { interactionEnabled = Boolean(enabled); requestRender(); },
    get interactionEnabled() { return interactionEnabled; },
    get desiredPose() { return desiredPose ? structuredClone(desiredPose) : null; },
    get displayedPose() { return displayedPose ? structuredClone(displayedPose) : null; },
    onReady(listener) {
      readyListeners.add(listener);
      if (ready) listener({ hasPendingRequest: false });
      return () => readyListeners.delete(listener);
    },
    onComplete(listener) { completeListeners.add(listener); return () => completeListeners.delete(listener); },
    onRequest(listener) { requestListeners.add(listener); return () => requestListeners.delete(listener); },
    dispose() {
      disposed = true;
      requestSerial++;
      if (frame !== null) cancelAnimationFrame(frame);
      animation.stop();
      appearanceAnimation?.cancel();
      subscriptions.forEach((unsubscribe) => unsubscribe());
      readyListeners.clear();
      completeListeners.clear();
      requestListeners.clear();
      shader?.dispose();
      city?.dispose();
    },
  };
  initialize();
  return api;
}
