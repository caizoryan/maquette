import { dom } from './libs/dom.js';
import { animate, revealEase } from './libs/motion.js';

export function background(height, state) {
  const gridPanel = dom('div.grid-panel');
  const topPaper = dom('div.top-paper');
  const pageBackground = dom(
    'div.page-background',
    { 'aria-hidden': 'true' },
    gridPanel,
    topPaper,
  );
  pageBackground.dataset.pageHeight = String(height);

  let revealed = false;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    const reducedMotion = state?.isMobile || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const easing = revealEase;
    animate(gridPanel, {
      opacity: { from: 0, to: 1, duration: reducedMotion ? 1 : 1100, ease: easing },
      translateX: { from: reducedMotion ? 0 : '-1.5rem', to: 0, duration: reducedMotion ? 1 : 1450, ease: easing },
      translateY: { from: reducedMotion ? 0 : '1.25rem', to: 0, duration: reducedMotion ? 1 : 1450, ease: easing },
      scale: { from: reducedMotion ? 1 : 1.035, to: 1, duration: reducedMotion ? 1 : 1450, ease: easing },
    });
    animate(topPaper, {
      opacity: { from: 0, to: 1, duration: reducedMotion ? 1 : 1050, delay: reducedMotion ? 0 : 160, ease: easing },
      translateY: { from: reducedMotion ? 0 : '-100%', to: 0, duration: reducedMotion ? 1 : 1350, delay: reducedMotion ? 0 : 160, ease: easing },
    });
  };
  state?.landingIntroStarted?.subscribe((started) => { if (started) reveal(); });
  if (state?.landingIntroStarted?.value?.()) reveal();

  return pageBackground;
}

export function textureOverlay() {
  return dom('img.texture-overlay', {
    src: './assets/texture.jpg',
    alt: '',
    draggable: 'false',
    'aria-hidden': 'true',
  });
}
