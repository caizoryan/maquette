import { dom } from '../../libs/dom.js';
import { withClasses } from '../primitives/classes.js';
import { bindSwitcher } from './switcher.js';

let serial = 0;

const AUTO_SCROLL_SPEED = 14; // px per second
const MANUAL_PAUSE_MS = 1200;

function makeTabButton({ label, icon }, attrs = {}) {
  return dom(icon ? 'button.ds-tab.ds-tab--icon' : 'button.ds-tab', {
    type: 'button',
    role: 'tab',
    ...attrs,
  }, icon ? icon.cloneNode(true) : undefined, label);
}

function bindInfiniteTabList(list, primaryStart, clones, onSelectClone) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let loopWidth = 0;
  let initialized = false;
  let virtualScroll = 0;
  let isHovered = false;
  let isFocused = false;
  let isDragging = false;
  let lastProgrammaticScroll = 0;
  let manualPauseUntil = 0;
  let suppressClick = false;
  let lastTime = 0;
  let rafId = 0;

  const setScroll = (value) => {
    list.scrollLeft = value;
    lastProgrammaticScroll = list.scrollLeft;
  };

  const measure = () => {
    const firstClone = clones[0]?.[0];
    if (!firstClone || !primaryStart) return;
    const width = primaryStart.offsetLeft - firstClone.offsetLeft;
    if (width <= 0) return;
    loopWidth = width;
    if (!initialized) {
      initialized = true;
      setScroll(loopWidth);
      virtualScroll = list.scrollLeft;
    }
  };

  const normalize = () => {
    if (!loopWidth) return;
    if (list.scrollLeft < loopWidth * 0.5) {
      setScroll(list.scrollLeft + loopWidth);
      virtualScroll = list.scrollLeft;
    } else if (list.scrollLeft >= loopWidth * 1.5) {
      setScroll(list.scrollLeft - loopWidth);
      virtualScroll = list.scrollLeft;
    }
  };

  clones.forEach((group) => {
    group.forEach((button, index) => {
      button.addEventListener('click', () => onSelectClone(index));
    });
  });

  list.addEventListener('scroll', () => {
    if (!initialized) return;
    normalize();
    if (Math.abs(list.scrollLeft - lastProgrammaticScroll) > 2) {
      virtualScroll = list.scrollLeft;
      manualPauseUntil = performance.now() + MANUAL_PAUSE_MS;
    }
  }, { passive: true });

  list.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'touch') isHovered = true;
  });
  list.addEventListener('pointerleave', () => {
    isHovered = false;
  });
  list.addEventListener('focusin', () => {
    isFocused = true;
  });
  list.addEventListener('focusout', () => {
    isFocused = false;
  });
  list.addEventListener('touchstart', () => {
    manualPauseUntil = performance.now() + MANUAL_PAUSE_MS;
  }, { passive: true });

  // Drag-to-scroll on desktop without breaking button clicks.
  list.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.pointerType === 'touch') return;
    const startX = event.clientX;
    const startScroll = list.scrollLeft;
    let moved = false;

    const onMove = (moveEvent) => {
      const dx = moveEvent.clientX - startX;
      if (!moved && Math.abs(dx) > 5) {
        moved = true;
        isDragging = true;
        list.classList.add('is-dragging');
      }
      if (!moved) return;
      setScroll(startScroll - dx);
      normalize();
      virtualScroll = list.scrollLeft;
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (moved) {
        isDragging = false;
        list.classList.remove('is-dragging');
        manualPauseUntil = performance.now() + MANUAL_PAUSE_MS;
        suppressClick = true;
        requestAnimationFrame(() => { suppressClick = false; });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });

  list.addEventListener('click', (event) => {
    if (!suppressClick) return;
    event.stopPropagation();
    event.preventDefault();
    suppressClick = false;
  }, true);

  const resizeObserver = new ResizeObserver(measure);
  resizeObserver.observe(list);

  const tick = (now) => {
    if (!list.isConnected) {
      resizeObserver.disconnect();
      return;
    }
    if (!initialized) measure();
    if (lastTime && initialized && !reducedMotion.matches && !isHovered && !isFocused && !isDragging && now >= manualPauseUntil) {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      virtualScroll += AUTO_SCROLL_SPEED * dt;
      setScroll(virtualScroll);
      normalize();
    }
    lastTime = now;
    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(rafId);
    resizeObserver.disconnect();
  };
}

// items: [{ label, panel: Element, icon?: Element }]; an icon sits before its label.
export function Tabs({ label, items = [], selected = 0, infinite = false, className } = {}) {
  const id = `ds-tabs-${serial += 1}`;
  const buttons = items.map((item, index) => makeTabButton(item, {
    id: `${id}-tab-${index}`,
    'aria-controls': `${id}-panel-${index}`,
  }));
  const panels = items.map(({ panel }, index) => dom('div.ds-tab-panel', {
    role: 'tabpanel',
    id: `${id}-panel-${index}`,
    'aria-labelledby': `${id}-tab-${index}`,
  }, panel));

  const beforeClones = infinite ? items.map((item) => makeTabButton(item, { 'aria-hidden': 'true', tabindex: '-1' })) : [];
  const afterClones = infinite ? items.map((item) => makeTabButton(item, { 'aria-hidden': 'true', tabindex: '-1' })) : [];
  const list = dom('div.ds-tab-list', { role: 'tablist', 'aria-label': label }, ...beforeClones, ...buttons, ...afterClones);

  const element = withClasses(dom(
    infinite ? 'div.ds-tabs.ds-tabs--infinite' : 'div.ds-tabs',
    list,
    dom('div.ds-tab-panels', ...panels),
  ), className);

  const switcher = bindSwitcher(buttons, panels, {
    selected,
    arrows: true,
    onSelect: infinite
      ? (index) => {
          [...beforeClones, ...afterClones].forEach((button, i) => {
            button.setAttribute('aria-selected', String(i % items.length === index));
          });
        }
      : undefined,
  });

  if (infinite && buttons.length) {
    bindInfiniteTabList(list, buttons[0], [beforeClones, afterClones], (index) => switcher.select(index));
  }

  return element;
}

export default Tabs;
