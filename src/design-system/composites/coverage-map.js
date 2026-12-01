import { dom } from '../../libs/dom.js';
import { withClasses } from '../primitives/classes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const W = 1600;
const H = 900;
const MARGIN = 24;
const CELL = 24;
const HALF = CELL / 2;
const [west, south, east, north] = [-1.968349700583058, -1.0267935323586328, 2.4238015507724304, 1.3054284640211966];
const [A1, A2, A3, A4, M] = [1.340264, -0.081106, 0.000893, 0.003796, Math.sqrt(3) / 2];

function equalEarth(lon, lat) {
  const t = Math.asin(M * Math.sin((lat * Math.PI) / 180));
  const t2 = t * t;
  const t6 = t2 * t2 * t2;
  const x = (((lon * Math.PI) / 180) * Math.cos(t)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
  return [x, t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))];
}

const scale = Math.min((W - 2 * MARGIN) / (east - west), (H - 2 * MARGIN) / (north - south));
const dx = (W - (east - west) * scale) / 2;
const dy = (H - (north - south) * scale) / 2;

let dotsPromise = null;
function loadDots() {
  dotsPromise ??= fetch('./assets/coverage-dots.svg')
    .then((res) => res.text())
    .then((field) => [...field.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]));
  return dotsPromise;
}

function dotOf(dots, { lon, lat }) {
  const [ex, ey] = equalEarth(lon, lat);
  const [x, y] = [dx + (ex - west) * scale, dy + (north - ey) * scale];
  return dots.reduce((best, dot) => (Math.hypot(dot[0] - x, dot[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? dot : best));
}

// Unions all adjacent CELL×CELL squares into closed SVG boundary paths so only the outer contour
// of each landmass (and any interior holes) is stroked.
function unionContourPath(dots) {
  const occupied = new Set(dots.map(([x, y]) => `${x},${y}`));
  const outgoing = new Map();
  const addEdge = (x1, y1, x2, y2) => {
    const k = `${x1},${y1}`;
    const list = outgoing.get(k) ?? [];
    list.push([x2, y2]);
    outgoing.set(k, list);
  };

  for (const [cx, cy] of dots) {
    const x0 = cx - HALF;
    const y0 = cy - HALF;
    const x1 = cx + HALF;
    const y1 = cy + HALF;
    if (!occupied.has(`${cx},${cy - CELL}`)) addEdge(x0, y0, x1, y0);
    if (!occupied.has(`${cx + CELL},${cy}`)) addEdge(x1, y0, x1, y1);
    if (!occupied.has(`${cx},${cy + CELL}`)) addEdge(x1, y1, x0, y1);
    if (!occupied.has(`${cx - CELL},${cy}`)) addEdge(x0, y1, x0, y0);
  }

  const loops = [];
  for (const [startKey, list] of outgoing) {
    while (list.length) {
      const [sx, sy] = startKey.split(',').map(Number);
      let [px, py] = [sx, sy];
      let [nx, ny] = list.pop();
      const pts = [[sx, sy]];
      let dirX = nx - px;
      let dirY = ny - py;

      while (!(nx === sx && ny === sy)) {
        const nextList = outgoing.get(`${nx},${ny}`);
        if (!nextList?.length) break;
        // Prefer continuing straight or turning right at diagonal touches.
        let pick = 0;
        if (nextList.length > 1) {
          pick = nextList.findIndex(([tx, ty]) => (tx - nx) === -dirY && (ty - ny) === dirX);
          if (pick === -1) pick = 0;
        }
        const [tx, ty] = nextList.splice(pick, 1)[0];
        const ndx = tx - nx;
        const ndy = ty - ny;
        if (ndx !== dirX || ndy !== dirY) pts.push([nx, ny]);
        px = nx;
        py = ny;
        nx = tx;
        ny = ty;
        dirX = ndx;
        dirY = ndy;
      }
      if (pts.length >= 3) {
        // Bevel every 90° corner by HALF (12px) so staircases become continuous 45° diagonals
        // (octilinear 0°/45°/90° coastlines). Deduplicate coincident midpoints and collinear points.
        const beveled = [];
        for (let i = 0; i < pts.length; i++) {
          const prev = pts[(i - 1 + pts.length) % pts.length];
          const curr = pts[i];
          const next = pts[(i + 1) % pts.length];
          const inX = Math.sign(curr[0] - prev[0]);
          const inY = Math.sign(curr[1] - prev[1]);
          const outX = Math.sign(next[0] - curr[0]);
          const outY = Math.sign(next[1] - curr[1]);
          const p1 = [curr[0] - inX * HALF, curr[1] - inY * HALF];
          const p2 = [curr[0] + outX * HALF, curr[1] + outY * HALF];
          const last = beveled.at(-1);
          if (!last || last[0] !== p1[0] || last[1] !== p1[1]) beveled.push(p1);
          if (p2[0] !== p1[0] || p2[1] !== p1[1]) beveled.push(p2);
        }
        if (beveled.length > 1) {
          const first = beveled[0];
          const last = beveled.at(-1);
          if (first[0] === last[0] && first[1] === last[1]) beveled.pop();
        }
        // Remove collinear intermediate points so 45° diagonals are single straight segments.
        const clean = [];
        for (let i = 0; i < beveled.length; i++) {
          const a = beveled[(i - 1 + beveled.length) % beveled.length];
          const b = beveled[i];
          const c = beveled[(i + 1) % beveled.length];
          if ((b[0] - a[0]) * (c[1] - b[1]) !== (b[1] - a[1]) * (c[0] - b[0])) clean.push(b);
        }
        if (clean.length >= 3) {
          loops.push(`M${clean.map(([x, y]) => `${x} ${y}`).join('L')}Z`);
        }
      }
    }
  }
  return loops.join(' ');
}

// Equal Earth unioned-square world map with highlighted place squares and hover tooltips.
export function CoverageMap({ label = 'Places with official data', places = [], className } = {}) {
  const frame = dom('div.ds-coverage-frame');
  const figure = withClasses(dom('figure.ds-media.ds-coverage-map', frame), className);

  void loadDots().then((dots) => {
    if (!dots.length) return;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${label}: ${places.map((p) => p.name).join(', ')}`);

    const land = document.createElementNS(SVG_NS, 'path');
    land.setAttribute('class', 'ds-coverage-land');
    land.setAttribute('d', unionContourPath(dots));
    land.setAttribute('fill-rule', 'evenodd');
    svg.appendChild(land);

    frame.replaceChildren(svg);

    for (const place of places) {
      const [x, y] = dotOf(dots, place);
      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('class', 'lit');
      rect.setAttribute('x', String(x - HALF));
      rect.setAttribute('y', String(y - HALF));
      rect.setAttribute('width', String(CELL));
      rect.setAttribute('height', String(CELL));
      svg.appendChild(rect);

      const pin = dom(
        'button.ds-coverage-pin',
        {
          type: 'button',
          'aria-label': place.name,
          style: `left: ${((x - HALF) / W) * 100}%; top: ${((y - HALF) / H) * 100}%; width: ${(CELL / W) * 100}%; height: ${(CELL / H) * 100}%`,
        },
        dom('span.ds-coverage-place', place.name),
      );
      frame.appendChild(pin);
    }
  });

  return figure;
}

export default CoverageMap;
