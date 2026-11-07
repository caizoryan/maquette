import { getProject } from './theatre.js';
import { createSheetState, makeProjectState, REVEAL_EASE } from '../scene/theatre-data.js';

export const revealEase = REVEAL_EASE;
let serial = 0;

function pixels(value, axis, element) {
  if (typeof value === 'number') return value;
  const match = /^(-?[\d.]+)(px|vh|vw|rem|%)$/.exec(value);
  if (!match) throw new TypeError(`Unsupported motion value: ${value}`);
  const amount = Number(match[1]);
  const unit = match[2];
  const factor = unit === 'vh' ? window.innerHeight / 100 : unit === 'vw' ? window.innerWidth / 100
    : unit === 'rem' ? parseFloat(getComputedStyle(document.documentElement).fontSize)
      : unit === '%' ? (axis === 'translateX' ? element.offsetWidth : element.offsetHeight) / 100 : 1;
  return amount * factor;
}

// Small DOM binding, not a tween engine: all timing and curve evaluation runs in Theatre Core.
export function animate(element, options) {
  const computed = getComputedStyle(element);
  const matrix = new DOMMatrixReadOnly(computed.transform === 'none' ? undefined : computed.transform);
  const initial = { opacity: Number(computed.opacity), translateX: matrix.m41, translateY: matrix.m42, scale: Math.hypot(matrix.m11, matrix.m12) };
  const channels = [];
  let length = 0.001;
  const transform = ['translateX', 'translateY', 'scale'].some((key) => options[key] !== undefined);
  for (const key of ['opacity', 'translateX', 'translateY', 'scale']) {
    if (options[key] === undefined) continue;
    const specification = typeof options[key] === 'object' ? options[key] : { to: options[key] };
    const convert = (value) => key.startsWith('translate') ? pixels(value, key, element) : Number(value);
    const from = specification.from === undefined ? initial[key] : convert(specification.from);
    const to = convert(specification.to);
    const delay = Math.max(0, specification.delay ?? options.delay ?? 0) / 1000;
    const duration = Math.max(1, specification.duration ?? options.duration ?? 1000) / 1000;
    initial[key] = from;
    const keys = [{ position: 0, value: from }];
    if (delay > 0) keys.push({ position: delay, value: from });
    keys.push({ position: delay + duration, value: to });
    channels.push({ path: [key], keys, ease: specification.ease ?? options.ease ?? revealEase });
    length = Math.max(length, delay + duration);
  }
  const project = getProject(`Maquette DOM ${++serial}`, { state: makeProjectState({ Motion: createSheetState(length, initial, channels, 'Element') }) });
  const sheet = project.sheet('Motion');
  const object = sheet.object('Element', initial);
  const apply = (values) => {
    if (options.opacity !== undefined) element.style.opacity = values.opacity;
    if (transform) element.style.transform = `translate3d(${values.translateX}px, ${values.translateY}px, 0) scale(${values.scale})`;
  };
  let cancelled = false;
  const unsubscribe = object.onValuesChange(apply);
  apply(object.value);
  const cleanup = () => { unsubscribe(); sheet.detachObject('Element'); };
  project.ready.then(() => {
    if (cancelled) return;
    sheet.sequence.play().then(() => { if (!cancelled) { cancelled = true; apply(object.value); cleanup(); } });
  });
  return { cancel() { if (cancelled) return; cancelled = true; sheet.sequence.pause(); cleanup(); } };
}
