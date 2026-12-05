import { dom } from '../../libs/dom.js';
import { scrollToElement } from '../../libs/scroll-to.js';
import { sections } from '../../sections/sections.js';
import { ModelView } from '../model-view/model-view.js';
import { HERO_MODEL, LAYER_MODELS } from '../../content/models.js';

// The page leaves out the nav bar; the canvas still shows it.
const LEFT_OUT = new Set(['site-header']);

const phoneQuery = window.matchMedia('(max-width: 700px)');

function mountWhy(wordmark) {
  if (!wordmark) return null;
  const lead = dom('span.why-lead', dom('span', 'Why '));
  const name = wordmark.textContent;
  const mark = dom('span.why-mark', '?');
  wordmark.replaceChildren(lead, name, mark);

  const hero = document.querySelector('.ds-page-section--hero');
  if (!hero) return null;
  const observer = new IntersectionObserver(
    ([entry]) => wordmark.classList.toggle('is-asking', entry.intersectionRatio < 0.9),
    { threshold: 0.9 },
  );
  observer.observe(hero);
  return () => observer.disconnect();
}

// Lazy-mounts a single ModelView for whichever API layer tab is active, disposing the previous
// WebGL context immediately on tab switch. On desktop (> 700px) it lives in .ds-layer-card-drawing;
// on phones (<= 700px) it lives inside the "Model" toggle panel (.ds-code-model) of CodeGroup.
function mountLayerViewer(tabs) {
  let activeViewer = null;
  let activeKey = null;

  const disposeViewer = () => {
    activeViewer?.dispose();
    activeViewer = null;
    activeKey = null;
    tabs.querySelectorAll('.ds-layer-card-drawing.has-viewer').forEach((el) => el.classList.remove('has-viewer'));
  };

  const sync = () => {
    const panel = tabs.querySelector('.ds-tab-panel:not([data-inactive])');
    if (!panel) return;
    const drawing = panel.querySelector('.ds-layer-card-drawing');
    const layerId = drawing?.dataset.layer;
    const config = LAYER_MODELS[layerId];
    if (!config) {
      disposeViewer();
      return;
    }

    const onPhone = phoneQuery.matches;
    const host = onPhone ? panel.querySelector('.ds-code-model') : drawing;
    if (!host) return;

    // On desktop, if the mobile "Model" toggle was selected previously, switch back to Request.
    // On mobile, default to showing the 3D Model toggle when entering phone layout.
    const mobileBtn = panel.querySelector('.ds-toggle--mobile-model');
    if (!onPhone && mobileBtn?.getAttribute('aria-pressed') === 'true') {
      panel.querySelector('.ds-toggle:not(.ds-toggle--mobile-model)')?.click();
    } else if (onPhone && mobileBtn && activeKey?.endsWith(':desktop')) {
      mobileBtn.click();
    }

    const key = `${layerId}:${onPhone ? 'phone' : 'desktop'}`;
    if (key === activeKey && activeViewer?.element.parentElement === host) return;

    disposeViewer();
    activeKey = key;
    if (!onPhone) drawing.classList.add('has-viewer');
    activeViewer = ModelView({
      ...config,
      label: `${layerId} 3D model`,
    });
    host.appendChild(activeViewer.element);
  };

  const observer = new MutationObserver(sync);
  observer.observe(tabs, { subtree: true, attributeFilter: ['data-inactive'] });
  phoneQuery.addEventListener('change', sync);
  sync();

  return {
    dispose() {
      observer.disconnect();
      phoneQuery.removeEventListener('change', sync);
      disposeViewer();
    },
  };
}

// Scroll reveal: blocks fade up as they enter view; blocks entering together stagger in page order.
// Headers and bands reveal their lines one by one inside a panel that is already there;
// the pricing grid reveals card by card.
const REVEAL_STAGGER_MS = 90;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function revealTargets(section) {
  return [...section.children].flatMap((block) => {
    if (block.matches('.ds-section-header, .ds-band, .ds-hero-card')) {
      return [...(block.querySelector('.ds-hero-panel') ?? block).children];
    }
    if (block.matches('.ds-pricing-grid')) return [...block.children];
    return [block];
  });
}

function mountReveal(section) {
  if (reducedMotion.matches || !('IntersectionObserver' in window)) return null;
  const targets = revealTargets(section);
  targets.forEach((target) => target.setAttribute('data-reveal', ''));

  const observer = new IntersectionObserver((entries) => {
    entries
      .filter((entry) => entry.isIntersecting)
      .map((entry) => entry.target)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .forEach((target, index) => {
        observer.unobserve(target);
        target.style.setProperty('--reveal-delay', `${index * REVEAL_STAGGER_MS}ms`);
        target.setAttribute('data-reveal', 'in');
        // Drop the transform once settled, so nothing is left in a transformed containing block.
        target.addEventListener('transitionend', function settle(event) {
          if (event.target !== target || event.propertyName !== 'opacity') return;
          target.removeEventListener('transitionend', settle);
          target.removeAttribute('data-reveal');
          target.style.removeProperty('--reveal-delay');
        });
      });
  }, { rootMargin: '0px 0px -8% 0px' });

  // Behind the loading screen, wait until it starts lifting so the first stagger is seen.
  const start = () => targets.forEach((target) => observer.observe(target));
  if (document.documentElement.classList.contains('is-loading')) {
    document.addEventListener('loading-screen:exit', start, { once: true });
  } else {
    start();
  }
  return () => {
    document.removeEventListener('loading-screen:exit', start);
    observer.disconnect();
    targets.forEach((target) => target.removeAttribute('data-reveal'));
  };
}

export const pageSections = sections
  .filter(({ id }) => !LEFT_OUT.has(id))
  .map(({ id, render }, index) => ({
    id,
    position: 1 + index * 0.1,

    render(state, slot) {
      const element = render({ scene: true });
      slot.appendChild(element);

      const disposers = [];

      const stopReveal = mountReveal(element);
      if (stopReveal) disposers.push(stopReveal);

      if (id === 'hero') {
        const modelSlot = element.querySelector('.ds-hero-model');
        if (modelSlot) {
          const heroViewer = ModelView(HERO_MODEL);
          modelSlot.appendChild(heroViewer.element);
          disposers.push(() => heroViewer.dispose());
        }
        element.querySelector('.ds-hero-action')?.addEventListener('click', (event) => {
          const href = event.currentTarget.getAttribute('href');
          const target = href?.startsWith('#') ? document.querySelector(href) : null;
          if (!target) return;
          event.preventDefault();
          scrollToElement(target, { offset: 10 });
        });
      }

      if (id === 'statement') {
        const stopWhy = mountWhy(element.querySelector('.ds-band .ds-wordmark'));
        if (stopWhy) disposers.push(stopWhy);
      }

      if (id === 'api') {
        const tabs = element.querySelector('.ds-tabs');
        if (tabs) {
          const layerViewer = mountLayerViewer(tabs);
          disposers.push(() => layerViewer.dispose());
        }
      }

      return {
        controller: {
          dispose: () => disposers.forEach((fn) => fn()),
        },
      };
    },
  }));

export default pageSections;
