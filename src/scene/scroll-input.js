// Exponential lerp: the response is per second, rather than a frame-dependent fixed alpha.
export function createScrollInterpolator({ initial = 0, response = 12, epsilon = 0.05 } = {}) {
  if (![initial, response, epsilon].every(Number.isFinite) || response < 0 || epsilon < 0) {
    throw new TypeError('Scroll interpolation needs finite values and non-negative response/epsilon.');
  }
  let current = initial;
  let target = initial;
  return {
    setTarget(value) {
      if (!Number.isFinite(value)) throw new TypeError('Scroll target must be finite.');
      target = value;
    },
    update(dt) {
      const alpha = response === 0 ? 1 : 1 - Math.exp(-response * Math.max(0, Math.min(0.064, dt)));
      current += (target - current) * alpha;
      const moving = Math.abs(target - current) > epsilon;
      if (!moving) current = target;
      return { scroll: current, moving };
    },
    get value() { return current; },
  };
}

// Smooth only the director's input. DOM scrolling and shared browser state remain untouched.
export function createScrollInput({ state, onChange, response = 12, reducedMotion = false }) {
  const interpolation = createScrollInterpolator({
    initial: state.scrollPosition.value(), response: reducedMotion ? 0 : response,
  });
  let positions = state.componentPositions.value();
  let measurementScroll = state.scrollPosition.value();
  let height = state.windowHeight.value();
  let frame = null;
  let lastTime = null;
  let disposed = false;

  function value() {
    // Bounds were read at measurementScroll, not at the interpolated scroll position.
    return { scroll: interpolation.value, measurementScroll, positions, height };
  }

  function tick(now) {
    frame = null;
    if (disposed) return;
    const dt = lastTime === null ? 1 / 60 : (now - lastTime) / 1000;
    lastTime = now;
    const { moving } = interpolation.update(dt);
    onChange(value());
    if (moving) schedule();
    else lastTime = null;
  }

  function schedule() {
    if (!disposed && frame === null) frame = requestAnimationFrame(tick);
  }

  const unsubscribeScroll = state.scrollPosition.subscribe((scroll) => {
    interpolation.setTarget(scroll);
    schedule();
  });
  const unsubscribePositions = state.componentPositions.subscribe((next) => {
    positions = next;
    measurementScroll = state.scrollPosition.value();
    height = state.windowHeight.value();
    schedule();
  });

  return {
    value,
    dispose() {
      disposed = true;
      if (frame !== null) cancelAnimationFrame(frame);
      unsubscribeScroll();
      unsubscribePositions();
    },
  };
}
