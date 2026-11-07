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

  function updatePointer(event) {
    if (event.pointerType === 'touch') return;
    state.mouseX.next(event.clientX);
    state.mouseY.next(event.clientY);
    state.pointerPosition.next({ x: event.clientX, y: event.clientY });
  }

  function resetPointer() {
    const x = state.windowWidth.value() * 0.5;
    const y = state.windowHeight.value() * 0.5;
    state.mouseX.next(x);
    state.mouseY.next(y);
    state.pointerPosition.next({ x, y });
  }

  source.addEventListener('blur', resetPointer);
  document.addEventListener('mouseleave', resetPointer);
  source.addEventListener('resize', updateSize, { passive: true });
  source.addEventListener('scroll', updateScroll, { passive: true });
  source.addEventListener('pointermove', updatePointer, { passive: true });
  updateSize();
  updateScroll();
  resetPointer();

  return {
    updateSize,
    updateScroll,
    dispose() {
      source.removeEventListener('resize', updateSize);
      source.removeEventListener('scroll', updateScroll);
      source.removeEventListener('pointermove', updatePointer);
      source.removeEventListener('blur', resetPointer);
      document.removeEventListener('mouseleave', resetPointer);
    },
  };
}
