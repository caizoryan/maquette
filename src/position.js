// Opt in with component.attributes.trackPosition === true. Subscribers receive viewport-space
// bounds, visibility, and progress through the viewport: progress 0 begins when the
// element's top reaches the viewport bottom; progress 1 ends when its bottom reaches the top.
export function createPositionReporter(state) {
  const records = new Set();
  let frame = null;

  function schedule() {
    if (frame !== null || records.size === 0) return;
    frame = requestAnimationFrame(measure);
  }

  function measure() {
    frame = null;

    const viewportHeight = Number(state.windowHeight?.value?.() || window.innerHeight || 0);
    const measurements = [];
    records.forEach((record) => {
      const rect = record.element.getBoundingClientRect();
      const top = rect.top;
      const bottom = rect.bottom;
      const range = rect.height + viewportHeight;
      measurements.push({ record, position: {
        x: rect.left,
        y: top,
        width: rect.width,
        height: rect.height,
        top,
        right: rect.right,
        bottom,
        left: rect.left,
        visible: rect.bottom > 0 && rect.top < viewportHeight,
        progress: range > 0 ? Math.max(0, Math.min(1, (viewportHeight - rect.top) / range)) : 0,
      } });
    });

    // Complete every geometry read before publishing any result or invoking consumer code.
    if (!measurements.length) return;
    state.componentPositions.next((positions) => {
      const next = { ...positions };
      measurements.forEach(({ record, position }) => { next[record.id] = position; });
      return next;
    });
    measurements.forEach(({ record, position }) => record.hook?.(position, state, record.controller));
  }

  function subscribe(id, element, hook, controller) {
    const record = { id, element, hook, controller };
    records.add(record);
    schedule();
    return () => records.delete(record);
  }

  return { schedule, subscribe };
}
