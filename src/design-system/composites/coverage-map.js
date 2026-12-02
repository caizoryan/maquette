import { dom } from '../../libs/dom.js';
import { withClasses } from '../primitives/classes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const W = 1600;
const H = 900;
const MARGIN = 44;
const PIN_SIZE = 22;
const [A1, A2, A3, A4, M] = [1.340264, -0.081106, 0.000893, 0.003796, Math.sqrt(3) / 2];

function equalEarth(lon, lat) {
  const t = Math.asin(M * Math.sin((lat * Math.PI) / 180));
  const t2 = t * t;
  const t6 = t2 * t2 * t2;
  const x = (((lon * Math.PI) / 180) * Math.cos(t)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
  return [x, t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))];
}

function projector([west, south, east, north]) {
  const scale = Math.min((W - 2 * MARGIN) / (east - west), (H - 2 * MARGIN) / (north - south));
  const dx = (W - (east - west) * scale) / 2;
  const dy = (H - (north - south) * scale) / 2;
  return (ex, ey) => [dx + (ex - west) * scale, dy + (north - ey) * scale];
}

function graticulePath() {
  const step = 80;
  const parts = [];
  for (let x = step; x < W; x += step) parts.push(`M${x} 0V${H}`);
  for (let y = step; y < H; y += step) parts.push(`M0 ${y}H${W}`);
  return parts.join(' ');
}

let landPromise = null;
function loadLand() {
  landPromise ??= fetch('./assets/world-land.json').then((r) => r.json());
  return landPromise;
}

// Medium-fidelity octilinear (0°/45°/90°) Equal Earth SVG world map in the 3D models' pink with
// brown ink outline, green place markers, and hover tooltips.
export function CoverageMap({ label = 'Places with official data', places = [], className } = {}) {
  const frame = dom('div.ds-coverage-frame');
  const figure = withClasses(dom('figure.ds-media.ds-coverage-map', frame), className);

  void loadLand().then(({ d, bounds }) => {
    if (!d) return;
    const toSvg = projector(bounds);
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${label}: ${places.map((p) => p.name).join(', ')}`);

    const grid = document.createElementNS(SVG_NS, 'path');
    grid.setAttribute('class', 'ds-coverage-grid');
    grid.setAttribute('d', graticulePath());
    svg.appendChild(grid);

    const land = document.createElementNS(SVG_NS, 'path');
    land.setAttribute('class', 'ds-coverage-land');
    land.setAttribute('d', d);
    land.setAttribute('fill-rule', 'evenodd');
    svg.appendChild(land);

    frame.replaceChildren(svg);

    for (const place of places) {
      const [ex, ey] = equalEarth(place.lon, place.lat);
      const [x, y] = toSvg(ex, ey);
      const half = PIN_SIZE / 2;

      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('class', 'lit');
      rect.setAttribute('x', String(x - half));
      rect.setAttribute('y', String(y - half));
      rect.setAttribute('width', String(PIN_SIZE));
      rect.setAttribute('height', String(PIN_SIZE));
      svg.appendChild(rect);

      const pin = dom(
        'button.ds-coverage-pin',
        {
          type: 'button',
          'aria-label': place.name,
          style: `left: ${((x - half) / W) * 100}%; top: ${((y - half) / H) * 100}%; width: ${(PIN_SIZE / W) * 100}%; height: ${(PIN_SIZE / H) * 100}%`,
        },
        dom('span.ds-coverage-place', place.name),
      );
      frame.appendChild(pin);
    }
  });

  return figure;
}

export default CoverageMap;
