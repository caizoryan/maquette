function readScrollPosition(source) {
  const scrollingElement = document.scrollingElement || document.documentElement;
  return Math.max(
    source.scrollY || 0,
    scrollingElement.scrollTop || 0,
    document.body?.scrollTop || 0,
  );
}

export function initWindow(state, source = window) {
  let resizeCount = 0;

  function updateSize() {
    state.windowWidth.next(source.innerWidth || document.documentElement.clientWidth || 0);
    state.windowHeight.next(source.innerHeight || document.documentElement.clientHeight || 0);
    resizeCount += 1;
    state.resizeSignal.next(resizeCount);
  }

  function updateScroll() {
    state.scrollPosition.next(readScrollPosition(source));
  }

  source.addEventListener('resize', updateSize, { passive: true });
  source.addEventListener('scroll', updateScroll, { passive: true });
  updateSize();
  updateScroll();

  return {
    updateSize,
    updateScroll,
    dispose() {
      source.removeEventListener('resize', updateSize);
      source.removeEventListener('scroll', updateScroll);
    },
  };
}
