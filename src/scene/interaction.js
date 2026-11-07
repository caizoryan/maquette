const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// All numeric offsets are additive; zoom 0 is neutral. Color is an optional override.
export function createOffsets() {
  return {
    camera: { position: [0, 0, 0], target: [0, 0, 0], zoom: 0 },
    modelRotation: [0, 0, 0],
    effects: { disturbance: 0, vicinity: 0, lineWidth: 0, lineColor: null },
  };
}

export function applyOffsets(desired, offsets) {
  const pose = structuredClone(desired);
  const add = (values, delta) => values.map((value, index) => value + delta[index]);
  pose.camera.position = add(pose.camera.position, offsets.camera.position);
  pose.camera.target = add(pose.camera.target, offsets.camera.target);
  pose.camera.zoom = Math.max(0.01, pose.camera.zoom + offsets.camera.zoom);
  pose.modelRotation = add(pose.modelRotation, offsets.modelRotation);
  for (const key of ['disturbance', 'vicinity', 'lineWidth']) {
    pose.effects[key] = Math.max(0, pose.effects[key] + offsets.effects[key]);
  }
  if (offsets.effects.lineColor !== null) pose.effects.lineColor = offsets.effects.lineColor;
  return pose;
}

// Pointer interaction owns only offsets.camera.position. No page or scroll choreography here.
export function createInteraction({ offsets = createOffsets(), orbitAngle = 0.49 } = {}) {
  const current = { x: 0, y: 0 };
  let lastTime = null;

  function reset() {
    current.x = current.y = 0;
    offsets.camera.position.fill(0);
    lastTime = null;
  }

  function update(base, { pointer, width, height, now }) {
    const targets = {
      x: clamp(pointer.x / Math.max(1, width) * 2 - 1, -1, 1),
      y: clamp(pointer.y / Math.max(1, height) * 2 - 1, -1, 1),
    };
    const dt = lastTime === null ? 1 / 60 : Math.min(0.064, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    const damping = 1 - Math.exp(-8 * dt);
    let moving = false;
    for (const key of ['x', 'y']) {
      current[key] += (targets[key] - current[key]) * damping;
      if (Math.abs(targets[key] - current[key]) > 0.0005) moving = true;
      else current[key] = targets[key];
    }
    if (!moving) lastTime = null;

    const relative = base.camera.position.map((value, index) => value - base.camera.target[index]);
    const radius = Math.max(0.0001, Math.hypot(...relative));
    const yaw = Math.atan2(relative[0], relative[2]) - current.x * orbitAngle;
    const pitch = clamp(Math.asin(clamp(relative[1] / radius, -1, 1)) + current.y * orbitAngle, -Math.PI * 0.49, Math.PI * 0.49);
    const position = [
      base.camera.target[0] + radius * Math.cos(pitch) * Math.sin(yaw),
      base.camera.target[1] + radius * Math.sin(pitch),
      base.camera.target[2] + radius * Math.cos(pitch) * Math.cos(yaw),
    ];
    position.forEach((value, index) => { offsets.camera.position[index] = value - base.camera.position[index]; });
    return moving;
  }

  return { offsets, update, reset };
}
