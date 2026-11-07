import { dom } from '../../libs/dom.js';
import initCity from '../../libs/city.js';
import { init as initShader } from '../../libs/component-shader.js';
import { loadAnimation, sampleAnimation } from '../../scene/animation.js';
import { choreography } from '../three/choreography.js';
import { CITY_MODEL_URL } from '../../content/models.js';

// A small copy of the three component's scene for the layer viewer: the same model and
// line drawing, with its own camera. Once the hero-to-overview scroll lands, the camera
// circles the model half a turn, from far out to close in, so the ground stays level. Visitors
// can orbit it by dragging. `load(url)` swaps in another model and keeps the camera where it is.
const ARRIVAL = choreography.transitions['hero-to-overview'];
const TARGET = [0, 1, 0];
const ORBIT = {
  turns: .5,
  duration: 2000,
  pitch: 0.42, // Radians above the ground, about the hero camera's.
  from: 220, // Camera distance from the target.
  to: 24,
  startAngle: Math.PI * 0.25,
};

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function cameraAt(progress) {
  const eased = easeInOut(progress);
  const angle = ORBIT.startAngle + eased * ORBIT.turns * Math.PI * 2;
  const distance = ORBIT.from + (ORBIT.to - ORBIT.from) * eased;
  const flat = Math.cos(ORBIT.pitch) * distance;
  return {
    position: [
      TARGET[0] + Math.sin(angle) * flat,
      TARGET[1] + Math.sin(ORBIT.pitch) * distance,
      TARGET[2] + Math.cos(angle) * flat,
    ],
    target: TARGET,
  };
}

// The line drawing as the hero-to-overview sheet leaves it, so both models match.
async function arrivalEffects() {
  const clip = await loadAnimation({ url: ARRIVAL.url, sheetId: ARRIVAL.sheetId }, 'hero-to-overview');
  return sampleAnimation(clip, 1).effects;
}

export function MiniThree({ state, className, modelUrl = CITY_MODEL_URL } = {}) {
  const host = dom('div.mini-three', { 'aria-label': 'City model. Drag to turn it.' });
  if (className) host.classList.add(className);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const subscriptions = [];
  let city = null;
  let shader = null;
  let frame = null;
  let spinStart = null;
  let pendingSpin = false;
  // Armed at the hero, so the spin plays once per arrival at the overview.
  let armed = true;
  let disposed = false;
  let currentUrl = null;
  let loadSerial = 0;
  let effectsPromise = null;

  const drawLines = () => shader.update({ disturb: true, randomize: false });

  function stopSpin() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }

  function tick(now) {
    frame = null;
    if (disposed || !city) return;
    if (spinStart === null) spinStart = now;
    const progress = Math.min(1, (now - spinStart) / ORBIT.duration);
    city.setCamera(cameraAt(progress));
    drawLines();
    if (progress < 1) frame = requestAnimationFrame(tick);
  }

  function spin() {
    if (!city) { pendingSpin = true; return; }
    stopSpin();
    if (reducedMotion) { city.setCamera(cameraAt(1)); drawLines(); return; }
    spinStart = null;
    frame = requestAnimationFrame(tick);
  }

  function redraw() {
    if (!city || frame !== null) return;
    shader.resize();
    drawLines();
  }

  async function load(url) {
    if (disposed || url === currentUrl) return;
    currentUrl = url;
    const serial = ++loadSerial;
    // The next model starts from where this one's camera is, so changing layers keeps the view.
    const camera = city ? city.getCamera() : cameraAt(0);
    stopSpin();
    shader?.dispose();
    city?.dispose();
    shader = null;
    city = null;
    try {
      effectsPromise ??= arrivalEffects();
      const [effects, loaded] = await Promise.all([effectsPromise, initCity(host, {
        modelUrl: url, normalizeSize: 20, alpha: true, backgroundColor: null,
        camera, enableOrbitZoom: false, enableDamping: false,
        autoRender: false, autoResize: false,
        ariaLabel: 'City model in the layer viewer',
      })]);
      if (disposed || serial !== loadSerial) { loaded.dispose(); return; }
      city = loaded;
      delete host.dataset.error;
      shader = initShader(host, {
        source: city, outputBackground: null, ...effects, lineOpacity: 1,
        stableDisturbance: true, autoRender: false, autoResize: false, autoUpdateOnControlChange: false,
      });
      // Orbit only: turn around the model and stay above the ground. Wheel zoom stays off so
      // the page keeps scrolling.
      const { controls } = city;
      // The shader draws into the model's canvas and turns its pointer input off; the controls
      // listen there, so turn it back on. Vertical swipes still scroll the page on touch screens.
      Object.assign(city.canvas.style, { pointerEvents: 'auto', touchAction: 'pan-y' });
      controls.enablePan = false;
      controls.maxPolarAngle = Math.PI * 0.47;
      // Drawing updates the controls, which report a change, so redraw for changes only while
      // dragging, and at most once a frame.
      let dragging = false;
      let dragFrame = null;
      controls.addEventListener('start', () => { dragging = true; stopSpin(); });
      controls.addEventListener('end', () => { dragging = false; });
      controls.addEventListener('change', () => {
        if (!dragging || dragFrame !== null) return;
        dragFrame = requestAnimationFrame(() => { dragFrame = null; drawLines(); });
      });
      redraw();
      if (pendingSpin) { pendingSpin = false; spin(); }
    } catch (error) {
      if (serial !== loadSerial) return;
      host.dataset.error = error.message || String(error);
    }
  }

  if (state?.sceneActiveState) {
    subscriptions.push(state.sceneActiveState.subscribe((active) => {
      if (active === ARRIVAL.from) armed = true;
      else if (active === ARRIVAL.to && armed) { armed = false; spin(); }
    }));
  }
  // The viewer is resized by the page and when it moves between tabs.
  const resizeObserver = new ResizeObserver(redraw);
  resizeObserver.observe(host);
  load(modelUrl);

  return {
    element: host,
    spin,
    load,
    dispose() {
      disposed = true;
      stopSpin();
      resizeObserver.disconnect();
      subscriptions.forEach((unsubscribe) => unsubscribe());
      shader?.dispose();
      city?.dispose();
    },
  };
}

export default MiniThree;
