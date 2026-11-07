import { dom } from '../../libs/dom.js';
import { withClasses } from '../primitives/classes.js';
import { Tag } from '../primitives/tag.js';

const SVG = 'http://www.w3.org/2000/svg';

// Each word drifts slowly on its own ellipse around the centre element, joined to it by a line.
// The ellipse is sized by the orbit box but follows the centre, so a centre placed off-middle
// (e.g. left-aligned) carries the words past the box's edges.
// Phases and speeds are the ones the landing's orbiting layer names use.
const PATHS = [
  { phase: -2.5, speed: 0.024 },
  { phase: -1.62, speed: 0.019 },
  { phase: -0.68, speed: 0.016 },
  { phase: 2.47, speed: 0.027 },
  { phase: 0.73, speed: 0.021 },
];

// center: the element at the middle (e.g. a button). words: ['terrain', ...]
export function Orbit({ center, words = [], className } = {}) {
  const chips = words.map((word) => Tag({
    text: word,
    variant: 'chip',
    attributes: { 'aria-hidden': 'true' },
    className: 'ds-orbit-word',
  }));
  const lines = dom('svg.ds-orbit-lines', { xmlns: SVG, 'aria-hidden': 'true' });
  const lineElements = words.map(() => lines.appendChild(document.createElementNS(SVG, 'line')));
  const hub = dom('div.ds-orbit-center', center);
  const element = withClasses(dom('div.ds-orbit', lines, hub, ...chips), className);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now();
  let mounted = false;

  function place(now) {
    const width = element.clientWidth;
    const height = element.clientHeight;
    const elapsed = reducedMotion ? 0 : (now - start) / 1000;
    const centerX = hub.offsetLeft + hub.offsetWidth / 2;
    const centerY = hub.offsetTop + hub.offsetHeight / 2;
    lines.setAttribute('viewBox', `0 0 ${Math.max(1, width)} ${Math.max(1, height)}`);

    chips.forEach((chip, index) => {
      const { phase, speed } = PATHS[index % PATHS.length];
      const angle = phase + elapsed * speed;
      const breathing = Math.sin(elapsed * 0.22 + phase) * 0.035;
      const x = centerX + Math.cos(angle) * width * 0.44 * (1 + breathing);
      const y = centerY + Math.sin(angle) * height * 0.4 * (1 + breathing);
      chip.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      const line = lineElements[index];
      line.setAttribute('x1', String(centerX));
      line.setAttribute('y1', String(centerY));
      line.setAttribute('x2', String(x));
      line.setAttribute('y2', String(y));
    });
  }

  // Runs while the element is on the page; stops for good once it has been removed.
  function frame(now) {
    if (element.isConnected) mounted = true;
    else if (mounted) return;
    place(now);
    if (!reducedMotion || !mounted) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return element;
}

export default Orbit;
