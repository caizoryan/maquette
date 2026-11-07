export const DEFAULT_POSE = {
  camera: { position: [10, 10, 12], target: [0, 1, 0], zoom: 1 },
  modelRotation: [0, 0, 0],
  effects: { disturbance: 10, vicinity: 12, lineColor: '#ba5c38', lineWidth: 0.8 },
};

export function validatePose(pose) {
  for (const vector of [pose?.camera?.position, pose?.camera?.target, pose?.modelRotation]) {
    if (!Array.isArray(vector) || vector.length !== 3 || !vector.every(Number.isFinite)) throw new TypeError('Pose vectors need three finite numbers.');
  }
  for (const value of [pose.camera.zoom, pose.effects?.disturbance, pose.effects?.vicinity, pose.effects?.lineWidth]) {
    if (!Number.isFinite(value) || value < 0) throw new TypeError('Pose numbers must be finite and non-negative.');
  }
  if (pose.camera.zoom === 0 || !/^#[\da-f]{6}$/i.test(pose.effects.lineColor)) throw new TypeError('Pose needs positive zoom and a #RRGGBB line color.');
  return pose;
}

const vector = ([x, y, z]) => ({ x, y, z });
export function poseToValues(pose) {
  validatePose(pose);
  const color = pose.effects.lineColor;
  const [r, g, b] = [1, 3, 5].map((offset) => parseInt(color.slice(offset, offset + 2), 16) / 255);
  return {
    camera: { position: vector(pose.camera.position), target: vector(pose.camera.target), zoom: pose.camera.zoom },
    modelRotation: vector(pose.modelRotation),
    effects: { ...pose.effects, lineColor: { r, g, b, a: 1 } },
  };
}

export function valuesToPose(values) {
  const array = ({ x, y, z }) => [x, y, z];
  const { r, g, b } = values.effects.lineColor;
  const lineColor = '#' + [r, g, b].map((channel) => Math.round(Math.max(0, Math.min(1, channel)) * 255).toString(16).padStart(2, '0')).join('');
  return validatePose({
    camera: { position: array(values.camera.position), target: array(values.camera.target), zoom: Math.max(0.01, values.camera.zoom) },
    modelRotation: array(values.modelRotation),
    effects: {
      disturbance: Math.max(0, values.effects.disturbance), vicinity: Math.max(0, values.effects.vicinity),
      lineWidth: Math.max(0, values.effects.lineWidth), lineColor,
    },
  });
}
