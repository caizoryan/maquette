import * as THREE from 'https://esm.sh/three';
import { OrbitControls } from 'https://esm.sh/three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'https://esm.sh/three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'https://esm.sh/three/addons/libs/meshopt_decoder.module.js';
import { CITY_MODEL_URL } from '../content/models.js';

// One colour per way a face can point, in the order FACINGS lists them. The line drawing traces
// where the colour changes, so it follows every edge where a surface turns.
const DEFAULT_CITY_PALETTE = [
  '#FBEFF9',
  '#FBEFF9',
  '#F0FBF0',
  '#F0FBF0',
  '#FFFFFF',
  '#FFFFFF',
];
// Model-space directions, by palette slot: +x, -x, up, +z, -z, down.
const FACINGS = [
  [0, 1],
  [0, -1],
  [1, 1],
  [2, 1],
  [2, -1],
  [1, -1],
].map(([axis, sign]) => ({ axis, sign }));

function finiteNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function vectorArray(value, fallback) {
  if (Array.isArray(value) && value.length >= 3) {
    const coordinates = value.slice(0, 3).map(Number);
    if (coordinates.every(Number.isFinite)) return coordinates;
  }
  return fallback;
}

function resolveHost(node) {
  const host = typeof node === 'string' ? document.querySelector(node) : node;
  if (!host || typeof host.appendChild !== 'function') {
    throw new TypeError('initCity(node) expects a DOM element or selector.');
  }
  return host;
}

function facingSlot(normal) {
  const components = [normal.x, normal.y, normal.z];
  let axis = 0;
  if (Math.abs(components[1]) > Math.abs(components[axis])) axis = 1;
  if (Math.abs(components[2]) > Math.abs(components[axis])) axis = 2;
  const sign = components[axis] < 0 ? -1 : 1;
  return FACINGS.findIndex((facing) => facing.axis === axis && facing.sign === sign);
}

// A copy of the geometry that shares its vertices, with its triangles sorted into one group per
// facing, so each group can take that facing's palette material. Facing is measured in the
// model's space, so the same geometry placed at another turn needs its own copy.
function groupByFacing(geometry, normalMatrix) {
  const position = geometry.attributes.position;
  const index = geometry.index;
  const count = index ? index.count : position.count;
  const slots = FACINGS.map(() => []);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (let i = 0; i + 2 < count; i += 3) {
    const corners = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2];
    a.fromBufferAttribute(position, corners[0]);
    b.fromBufferAttribute(position, corners[1]);
    c.fromBufferAttribute(position, corners[2]);
    THREE.Triangle.getNormal(a, b, c, normal).applyMatrix3(normalMatrix);
    slots[facingSlot(normal)].push(...corners);
  }
  const grouped = new THREE.BufferGeometry();
  Object.entries(geometry.attributes).forEach(([name, attribute]) => grouped.setAttribute(name, attribute));
  grouped.setIndex(slots.flat());
  let start = 0;
  slots.forEach((corners, slot) => {
    if (corners.length > 0) grouped.addGroup(start, corners.length, slot);
    start += corners.length;
  });
  return grouped;
}

function disposeModel(model, additionalMaterials = [], additionalTextures = []) {
  if (!model) return;
  const geometries = new Set();
  const materials = new Set(additionalMaterials);
  const textures = new Set(additionalTextures);
  model.traverse((node) => {
    if (!node.isMesh) return;
    if (node.geometry) geometries.add(node.geometry);
    const nodeMaterials = Array.isArray(node.material) ? node.material : [node.material];
    nodeMaterials.forEach((material) => {
      if (!material) return;
      materials.add(material);
      Object.values(material).forEach((value) => {
        if (value?.isTexture) textures.add(value);
      });
    });
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
}

/** Load the optimized city GLB and expose its renderer canvas as a component source. */
export async function init(node, options = {}) {
  const host = resolveHost(node);
  const cameraOptions = options.camera && typeof options.camera === 'object'
    ? options.camera
    : {};
  const previousHostPosition = host.style.position;
  const changedHostPosition = window.getComputedStyle(host).position === 'static';
  if (changedHostPosition) host.style.position = 'relative';

  const renderer = new THREE.WebGLRenderer({
    antialias: options.antialias ?? true,
    alpha: options.alpha ?? true,
    preserveDrawingBuffer: options.preserveDrawingBuffer ?? true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, finiteNumber(options.pixelRatio, 2)));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', options.ariaLabel || 'Three.js city model canvas');
  Object.assign(canvas.style, {
    position: 'absolute',
    inset: '0',

    display: 'block',
    width: '100%',
    height: '100%',
    pointerEvents: options.pointerEvents || 'auto',
  });
  host.insertBefore(canvas, host.firstChild);

  const scene = new THREE.Scene();
  scene.background = options.backgroundColor == null
    ? null
    : new THREE.Color(options.backgroundColor);
  const width = Math.max(1, host.clientWidth || finiteNumber(options.width, 800));
  const height = Math.max(1, host.clientHeight || finiteNumber(options.height, 600));
  const camera = new THREE.PerspectiveCamera(
    finiteNumber(cameraOptions.fov ?? options.fov, 45),
    width / height,
    finiteNumber(cameraOptions.near ?? options.near, 0.1),
    finiteNumber(cameraOptions.far ?? options.far, 1000),
  );
  camera.position.fromArray(vectorArray(
    cameraOptions.position ?? options.cameraPosition,
    [10, 10, 12],
  ));
  camera.zoom = Math.max(0.01, finiteNumber(cameraOptions.zoom ?? options.zoom ?? cameraOptions.lensZoom ?? options.lensZoom, 1));
  camera.updateProjectionMatrix();

  const controls = new OrbitControls(camera, canvas);
  controls.target.fromArray(vectorArray(
    cameraOptions.target ?? options.cameraTarget,
    [0, 0, 0],
  ));
  controls.enableDamping = options.enableDamping ?? true;
  controls.enableZoom = options.enableOrbitZoom ?? true;
  controls.minDistance = Math.max(0.001, finiteNumber(options.minDistance, 0.01));
  controls.maxDistance = finiteNumber(options.maxDistance, Infinity);

  let disposed = false;
  let frame = null;
  let resizeObserver = null;
  let windowResizeListener = null;
  let mixer = null;
  let lastRenderTime = null;
  let model = null;
  let modelRoot = null;
  const originalMaterials = new Set();
  const originalTextures = new Set();
  const subscribers = new Set();
  let lastWidth = 0;
  let lastHeight = 0;

  function notifyChange(event) {
    subscribers.forEach((subscriber) => subscriber(controller, event));
    if (typeof options.onChange === 'function') options.onChange(controller, event);
  }

  function resize(widthOverride, heightOverride) {
    if (disposed) return { width: lastWidth, height: lastHeight };
    const nextWidth = Math.max(
      1,
      finiteNumber(widthOverride, 0) || host.clientWidth || finiteNumber(options.width, 800),
    );
    const nextHeight = Math.max(
      1,
      finiteNumber(heightOverride, 0) || host.clientHeight || finiteNumber(options.height, 600),
    );
    if (nextWidth !== lastWidth || nextHeight !== lastHeight) {
      lastWidth = nextWidth;
      lastHeight = nextHeight;
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
      canvas.style.width = `${nextWidth}px`;
      canvas.style.height = `${nextHeight}px`;
      notifyChange({ type: 'resize' });
    }
    return { width: lastWidth, height: lastHeight };
  }

  function renderScene(timestamp = performance.now(), target = null) {
    if (disposed) return controller;
    resize();
    controls.update();
    if (mixer && lastRenderTime !== null) {
      mixer.update(Math.max(0, (timestamp - lastRenderTime) / 1000));
    }
    lastRenderTime = timestamp;

    if (!target) {
      renderer.render(scene, camera);
      return controller;
    }

    const previousTarget = renderer.getRenderTarget();
    const previousClearColor = renderer.getClearColor(new THREE.Color()).clone();
    const previousClearAlpha = renderer.getClearAlpha();
    try {
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(target);
      renderer.clear(true, true, true);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(previousTarget);
      renderer.setClearColor(previousClearColor, previousClearAlpha);
    }
    return controller;
  }

  function renderThree(timestamp = performance.now()) {
    return renderScene(timestamp);
  }

  function renderToTarget(target, timestamp = performance.now()) {
    if (!target?.isWebGLRenderTarget) {
      throw new TypeError('renderToTarget(target) expects a THREE.WebGLRenderTarget.');
    }
    return renderScene(timestamp, target);
  }

  function start() {
    if (disposed || frame !== null) return controller;
    const renderFrame = (timestamp) => {
      if (disposed) return;
      renderThree(timestamp);
      frame = requestAnimationFrame(renderFrame);
    };
    frame = requestAnimationFrame(renderFrame);
    return controller;
  }

  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastRenderTime = null;
    return controller;
  }

  function getZoom() {
    return camera.zoom;
  }

  function setCameraPosition(value) {
    camera.position.fromArray(vectorArray(value, camera.position.toArray()));
    controls.update();
    notifyChange({ type: 'camera' });
    return controller;
  }

  function setCameraTarget(value) {
    controls.target.fromArray(vectorArray(value, controls.target.toArray()));
    controls.update();
    notifyChange({ type: 'camera' });
    return controller;
  }

  function setZoom(value) {
    camera.zoom = Math.max(0.01, finiteNumber(value, camera.zoom));
    camera.updateProjectionMatrix();
    notifyChange({ type: 'camera' });
    return controller;
  }

  function setLensZoom(value) {
    camera.zoom = Math.max(0.01, finiteNumber(value, camera.zoom));
    camera.updateProjectionMatrix();
    notifyChange({ type: 'camera' });
    return controller;
  }

  function setCamera(value = {}) {
    if (value.position !== undefined) setCameraPosition(value.position);
    if (value.target !== undefined) setCameraTarget(value.target);
    if (value.zoom !== undefined) setZoom(value.zoom);
    if (value.lensZoom !== undefined) setLensZoom(value.lensZoom);
    if (value.fov !== undefined) camera.fov = finiteNumber(value.fov, camera.fov);
    if (value.near !== undefined) camera.near = finiteNumber(value.near, camera.near);
    if (value.far !== undefined) camera.far = finiteNumber(value.far, camera.far);
    if (value.fov !== undefined || value.near !== undefined || value.far !== undefined) {
      camera.updateProjectionMatrix();
      notifyChange({ type: 'camera' });
    }
    return controller;
  }

  function getCamera() {
    return {
      position: camera.position.toArray(),
      target: controls.target.toArray(),
      zoom: getZoom(),
      lensZoom: camera.zoom,
      fov: camera.fov,
      near: camera.near,
      far: camera.far,
    };
  }

  function subscribe(subscriber) {
    if (typeof subscriber !== 'function') throw new TypeError('subscribe expects a function.');
    subscribers.add(subscriber);
    return () => subscribers.delete(subscriber);
  }

  function handleControlsChange(event) {
    notifyChange({ type: 'controls', originalEvent: event });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    stop();
    resizeObserver?.disconnect();
    if (windowResizeListener) window.removeEventListener('resize', windowResizeListener);
    controls.removeEventListener('change', handleControlsChange);
    controls.dispose();
    mixer?.stopAllAction();
    if (mixer && model) mixer.uncacheRoot(model);
    disposeModel(model, originalMaterials, originalTextures);
    scene.remove(modelRoot);
    renderer.dispose();
    canvas.remove();
    subscribers.clear();
    if (changedHostPosition) host.style.position = previousHostPosition;
  }

  const controller = {
    node: host,
    canvas,
    renderer,
    scene,
    camera,
    modelRoot: null,
    controls,
    orbitControls: controls,
    renderThree,
    renderToTarget,
    render: renderThree,
    start,
    stop,
    resize,
    getCamera,
    setCamera,
    setCameraPosition,
    setCameraTarget,
    getZoom,
    setZoom,
    setLensZoom,
    subscribe,
    dispose,
  };

  Object.defineProperties(controller, {
    cameraPosition: { enumerable: true, get: () => camera.position.toArray(), set: setCameraPosition },
    cameraTarget: { enumerable: true, get: () => controls.target.toArray(), set: setCameraTarget },
    zoom: { enumerable: true, get: getZoom, set: setZoom },
    lensZoom: { enumerable: true, get: () => camera.zoom, set: setLensZoom },
    state: {
      enumerable: true,
      get: () => ({ camera: getCamera(), dimensions: { width: lastWidth, height: lastHeight } }),
    },
  });

  controls.addEventListener('change', handleControlsChange);
  if (options.autoResize !== false) {
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
    } else {
      windowResizeListener = resize;
      window.addEventListener('resize', windowResizeListener);
    }
  }
  resize();

  const modelUrl = new URL(options.modelUrl || CITY_MODEL_URL, import.meta.url).href;
  try {
    // Maquette's CDN models are meshopt-compressed.
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(modelUrl);
    model = gltf.scene;
    model.updateMatrixWorld(true);
    const sourceYOffset = finiteNumber(model.children[0]?.position?.y, 0);
    const bounds = new THREE.Box3().setFromObject(model);
    if (bounds.isEmpty()) throw new Error('The city model did not contain any renderable geometry.');

    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const largestDimension = Math.max(size.x, size.y, size.z, 0.0001);
    // modelScale (scene units per model unit) and groundY (where the lowest point sits) pin a
    // model to a fixed size and height; otherwise it is fitted to normalizeSize and centred.
    const scale = finiteNumber(options.modelScale, 0) > 0
      ? options.modelScale
      : Math.max(0.001, finiteNumber(options.normalizeSize, 20)) / largestDimension;
    model.scale.multiplyScalar(scale);
    model.position.multiplyScalar(scale).addScaledVector(center, -scale);
    if (Number.isFinite(options.groundY)) model.position.y = options.groundY - bounds.min.y * scale;
    // Keep the GLB's authored root offset after recentering the model bounds.
    else model.position.y += sourceYOffset * scale;

    const requestedPalette = Array.isArray(options.materialColors)
      ? options.materialColors
      : [];
    const materialPalette = DEFAULT_CITY_PALETTE.map((fallback, index) => (
      new THREE.Color(requestedPalette[index] ?? fallback)
    ));
    // Every face takes the palette colour of the way it points, whatever material it came with.
    const facingMaterials = materialPalette.map((color) => new THREE.MeshBasicMaterial({ color }));
    const groupedGeometries = new Map();
    const normalMatrix = new THREE.Matrix3();
    model.traverse((child) => {
      if (!child.isMesh) return;
      (Array.isArray(child.material) ? child.material : [child.material]).forEach((material) => {
        if (!material) return;
        originalMaterials.add(material);
        Object.values(material).forEach((value) => {
          if (value?.isTexture) originalTextures.add(value);
        });
      });
      normalMatrix.getNormalMatrix(child.matrixWorld);
      const key = `${child.geometry.uuid}:${normalMatrix.elements.map((value) => value.toFixed(3))}`;
      if (!groupedGeometries.has(key)) groupedGeometries.set(key, groupByFacing(child.geometry, normalMatrix));
      child.geometry = groupedGeometries.get(key);
      child.material = facingMaterials;
    });

    originalMaterials.forEach((material) => material.dispose());
    modelRoot = new THREE.Group();
    modelRoot.add(model);
    controller.modelRoot = modelRoot;
    scene.add(modelRoot);
    if (gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      gltf.animations.forEach((clip) => mixer.clipAction(clip).play());
    }
    if (options.zoom !== undefined) setZoom(options.zoom);
    renderThree();
    if (typeof options.onLoad === 'function') options.onLoad(controller, gltf);
    if (options.autoRender !== false) start();
    return controller;
  } catch (error) {
    dispose();
    throw error;
  }
}

export default init;
