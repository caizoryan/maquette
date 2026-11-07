import { memo, reactive } from '../src/libs/chowk.js';
import { dom } from '../src/libs/dom.js';
import { groups } from './boards.js';

// Pan/zoom set up the way arena-canvas does it: the camera lives in three
// chowk signals and one memoised transform string moves the whole world.
// Screen = (world - camera) * scale, so zooming can stay pinned under the cursor.
const MIN_SCALE = 0.1;
const MAX_SCALE = 4;
const START = { x: -80, y: -120, scale: 0.8 };

// The camera survives refresh: restored from localStorage, saved on every change.
const STORAGE_KEY = 'maquette-canvas-camera';

const loadCamera = () => {
  try {
    const { x, y, scale } = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if ([x, y, scale].every(Number.isFinite)) return { x, y, scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale)) };
  } catch {}
  return START;
};

const saved = loadCamera();

const state = {
  canvasX: reactive(saved.x),
  canvasY: reactive(saved.y),
  canvasScale: reactive(saved.scale),
  holdingCanvas: reactive(false),
};

let saveTimer;
const saveCamera = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        x: state.canvasX.value(),
        y: state.canvasY.value(),
        scale: state.canvasScale.value(),
      }));
    } catch {}
  }, 150);
};
[state.canvasX, state.canvasY, state.canvasScale].forEach((signal) => signal.subscribe(saveCamera));

const clampScale = (scale) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

function zoomAt(screenX, screenY, nextScale) {
  const scale = state.canvasScale.value();
  const next = clampScale(nextScale);
  // Keep the world point under the cursor where it is.
  const worldX = screenX / scale + state.canvasX.value();
  const worldY = screenY / scale + state.canvasY.value();
  state.canvasX.next(worldX - screenX / next);
  state.canvasY.next(worldY - screenY / next);
  state.canvasScale.next(next);
}

const zoomFromCenter = (factor) => zoomAt(window.innerWidth / 2, window.innerHeight / 2, state.canvasScale.value() * factor);

function reset() {
  state.canvasX.next(START.x);
  state.canvasY.next(START.y);
  state.canvasScale.next(START.scale);
}

// Boards
// ~~~~~~~
const board = ({ name, width, specimens }) => dom(
  'article.board',
  { style: width ? `width: ${width}px` : undefined },
  dom('header.board-label', dom('span', name)),
  dom(
    'div.board-frame',
    ...specimens.map(([caption, render]) => dom(
      'figure.specimen',
      dom('div.specimen-stage', render()),
      dom('figcaption', caption),
    )),
  ),
);

const group = ({ title, source, boards }) => dom(
  'section.group',
  dom('header.group-label', dom('h1', title), dom('code', source)),
  dom('div.group-boards', ...boards.map(board)),
);

// Camera
// ~~~~~~~
const worldTransform = memo(() => `
  transform:
    scale(${state.canvasScale.value()})
    translate(${-state.canvasX.value()}px, ${-state.canvasY.value()}px);`, [
  state.canvasX,
  state.canvasY,
  state.canvasScale,
]);

// The grid sits on the viewport and slides with the camera, so it never runs out.
const gridStyle = memo(() => {
  const scale = state.canvasScale.value();
  let size = 100 * scale;
  while (size < 24) size *= 4; // coarser grid when zoomed far out

  return `
    --grid-cell: ${size}px;
    background-position: ${-state.canvasX.value() * scale}px ${-state.canvasY.value() * scale}px;`;
}, [state.canvasX, state.canvasY, state.canvasScale]);

const zoomLabel = memo(() => `${Math.round(state.canvasScale.value() * 100)}%`, [state.canvasScale]);

// Dragging
// ~~~~~~~~~
// Any drag pans, including over a board. Controls inside specimens stay clickable.
const isControl = (target) => target.closest?.('a, button, input, select, textarea, .hud');
let anchor;

const onpointerdown = (e) => {
  if (e.button !== 0 && e.button !== 1) return;
  if (isControl(e.target)) return;
  e.preventDefault();
  anchor = { x: e.clientX, y: e.clientY, canvasX: state.canvasX.value(), canvasY: state.canvasY.value() };
  e.currentTarget.setPointerCapture(e.pointerId);
  state.holdingCanvas.next(true);
};

const onpointermove = (e) => {
  if (!anchor) return;
  const scale = state.canvasScale.value();
  state.canvasX.next(anchor.canvasX - (e.clientX - anchor.x) / scale);
  state.canvasY.next(anchor.canvasY - (e.clientY - anchor.y) / scale);
};

const onpointerup = (e) => {
  if (!anchor) return;
  anchor = undefined;
  e.currentTarget.releasePointerCapture(e.pointerId);
  state.holdingCanvas.next(false);
};

// Wheel: pinch / ctrl / cmd zooms toward the cursor, everything else pans.
const onwheel = (e) => {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) {
    zoomAt(e.clientX, e.clientY, state.canvasScale.value() * Math.exp(-e.deltaY / (e.ctrlKey ? 120 : 400)));
    return;
  }
  const scale = state.canvasScale.value();
  state.canvasX.next((x) => x + e.deltaX / scale);
  state.canvasY.next((y) => y + e.deltaY / scale);
};

// DOM
// ~~~~
const hud = dom(
  'div.hud',
  dom('button', { type: 'button', title: 'Zoom out (⌘ −)', onclick: () => zoomFromCenter(1 / 1.25) }, '−'),
  dom('button.zoom-label', { type: 'button', title: 'Reset view (⌘ 0)', onclick: reset }, zoomLabel),
  dom('button', { type: 'button', title: 'Zoom in (⌘ +)', onclick: () => zoomFromCenter(1.25) }, '+'),
);

const root = dom(
  'main.canvas',
  { holding: state.holdingCanvas, style: gridStyle, onpointerdown, onpointermove, onpointerup, onpointercancel: onpointerup },
  dom('div.world', { style: worldTransform }, ...groups.map(group)),
  hud,
  dom('p.hint', 'Drag or scroll to pan · pinch or ⌘ scroll to zoom · ⌘ 0 to reset'),
);

root.addEventListener('wheel', onwheel, { passive: false });

document.addEventListener('keydown', (e) => {
  if (!(e.metaKey || e.ctrlKey)) return;
  if (e.key === '=' || e.key === '+') zoomFromCenter(1.25);
  else if (e.key === '-') zoomFromCenter(1 / 1.25);
  else if (e.key === '0') reset();
  else return;
  e.preventDefault();
});

document.body.appendChild(root);
