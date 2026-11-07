import { dom } from '../../libs/dom.js';
import { withClasses } from './classes.js';

// size: 'lg' (the green band) | 'sm' (header and footer bars)
export function Wordmark({ size = 'lg', className } = {}) {
  return withClasses(dom(`span.ds-wordmark.ds-wordmark--${size}`, 'Maquette'), className);
}

// The favicon mark: the city block in isometric, one shade per face direction.
const MONOGRAM_FACES = {
  top: [
    'M216.874 161.005L123.4 107.63L27.5501 162.174L121.024 215.549L216.874 161.005Z',
    'M153.387 48.7115L120.941 29.9L92.3501 46.4368L124.796 65.2483L153.387 48.7115Z',
    'M145.436 109.353L79.7495 71.3L46.9001 88.85L112.586 126.903L145.436 109.353Z',
    'M194.614 115.864L150.85 90.5698L115.683 110.967L159.446 136.261L194.614 115.864Z',
  ],
  left: [
    'M121.63 214.118L28.2107 160.729V177.765L121.63 231.154V214.118Z',
    'M125.049 65.2483L92.5392 46.2072V106.504L125.049 125.545V65.2483Z',
    'M159.353 136.55L95.9501 98.996L95.9501 139.904L159.353 176.354L159.353 136.55Z',
    'M113.903 127.55L50.5001 89.996V164L113.903 200.45V127.55Z',
  ],
  right: [
    'M216.284 159.723L121.396 213.729V231.507L216.284 177.5L216.284 159.723Z',
    'M153.414 48.6649L124.824 65.3043V105.855L153.414 89.2153V48.6649Z',
    'M194.461 115.81L159.164 136.317V176.868L194.461 156.36V115.81Z',
    'M145.45 108.997L113.903 127.238V200L145.45 182.9V108.997Z',
  ],
};
const MONOGRAM_OUTLINE = 'M28.2107 178.173V160.905L49.6001 148.879V87.6788L81.1001 70.85L93.2501 78.05V46.1L122.718 29.9L152.65 46.1V90.65L194.5 114.05V146.45L216.869 159.442V178.173L122.718 232.475L28.2107 178.173Z';

export function Monogram({ className } = {}) {
  const faces = Object.entries(MONOGRAM_FACES).flatMap(([side, paths]) => (
    paths.map((d) => dom(`path.ds-monogram-${side}`, { d }))
  ));
  return withClasses(dom(
    'svg.ds-monogram',
    { viewBox: '16 25 213 213', 'aria-hidden': 'true' },
    ...faces,
    dom('path.ds-monogram-outline', { d: MONOGRAM_OUTLINE }),
  ), className);
}

export default Wordmark;
