import * as THREE from 'https://esm.sh/three';

const MIN_ZOOM = 0.15;
const MAX_ZOOM = 5;


const CONTOUR_VERTEX_SHADER = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const CONTOUR_FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D uColorTexture;
  uniform sampler2D uIdTexture;
  uniform vec2 uTexelSize;
  uniform float uLineWidth;
  uniform vec3 uLineColor;
  uniform float uLineOpacity;
  uniform float uIdThreshold;
  uniform vec3 uBackgroundColor;
  uniform float uBackgroundOpacity;
  uniform float uDisturbance;
  uniform float uVicinity;
  uniform float uSeed;

  varying vec2 vUv;

  vec3 idAt(vec2 uv) {
    return texture2D(uIdTexture, clamp(uv, vec2(0.0), vec2(1.0))).rgb;
  }

  float differs(vec3 first, vec3 second) {
    vec3 delta = abs(first - second);
    return step(uIdThreshold, max(max(delta.r, delta.g), delta.b));
  }

  float hash(vec2 point) {
    return fract(sin(dot(point, vec2(127.1, 311.7)) + uSeed * 19.19) * 43758.5453);
  }

  vec2 disturbanceOffset(vec2 uv) {
    vec2 cellSize = max(uTexelSize * max(1.0, uVicinity), uTexelSize);
    vec2 cell = floor(uv / cellSize);
    float angle = hash(cell) * 6.28318530718;
    return vec2(cos(angle) * uDisturbance * uTexelSize.x, sin(angle) * uDisturbance * uTexelSize.y);
  }

  void main() {
    vec4 source = texture2D(uColorTexture, vUv);
    vec3 baseColor = mix(uBackgroundColor, source.rgb, source.a);
    float baseOpacity = mix(uBackgroundOpacity, 1.0, source.a);

    if (uLineWidth <= 0.0 || uLineOpacity <= 0.0) {
      gl_FragColor = vec4(baseColor, baseOpacity);
      return;
    }

    vec2 sampleUv = vUv + disturbanceOffset(vUv);
    vec3 center = idAt(sampleUv);
    float radius = max(1.0, uLineWidth);
    vec2 xStep = vec2(uTexelSize.x * radius, 0.0);
    vec2 yStep = vec2(0.0, uTexelSize.y * radius);
    vec2 diagonal = vec2(uTexelSize.x * radius, uTexelSize.y * radius);
    float edge = 0.0;

    edge = max(edge, differs(center, idAt(sampleUv + xStep)));
    edge = max(edge, differs(center, idAt(sampleUv - xStep)));
    edge = max(edge, differs(center, idAt(sampleUv + yStep)));
    edge = max(edge, differs(center, idAt(sampleUv - yStep)));
    edge = max(edge, differs(center, idAt(sampleUv + diagonal)));
    edge = max(edge, differs(center, idAt(sampleUv - diagonal)));
    edge = max(edge, differs(center, idAt(sampleUv + vec2(diagonal.x, -diagonal.y))));
    edge = max(edge, differs(center, idAt(sampleUv + vec2(-diagonal.x, diagonal.y))));

    float alpha = edge * uLineOpacity;
    float outputAlpha = alpha + baseOpacity * (1.0 - alpha);
    vec3 outputPremultiplied = uLineColor * alpha + baseColor * baseOpacity * (1.0 - alpha);
    gl_FragColor = vec4(outputPremultiplied, outputAlpha);
  }
`;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function finiteNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function integer(value, fallback) {
  const number = Math.round(finiteNumber(value, fallback));
  return Number.isFinite(number) ? number : fallback;
}

function asVectorArray(value, fallback) {
  if (Array.isArray(value) && value.length >= 3) {
    const vector = value.slice(0, 3).map(Number);
    if (vector.every(Number.isFinite)) return vector;
  }

  if (value && typeof value === 'object') {
    const vector = [Number(value.x), Number(value.y), Number(value.z)];
    if (vector.every(Number.isFinite)) return vector;
  }

  return fallback.slice();
}

function normalizeColor(value, fallback) {
  if (value instanceof THREE.Color) return value.getHex();

  if (Array.isArray(value) && value.length >= 3) {
    const channels = value
      .slice(0, 3)
      .map((channel) => clamp(integer(channel, 0), 0, 255));
    return (channels[0] << 16) | (channels[1] << 8) | channels[2];
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return value >>> 0 & 0xffffff;
  }

  if (typeof value === 'string') {
    try {
      return new THREE.Color(value).getHex();
    } catch (error) {
      return fallback;
    }
  }

  return fallback;
}


function colorToHex(value) {
  return `#${(value >>> 0 & 0xffffff).toString(16).padStart(6, '0')}`;
}

function resolveHost(node) {
  if (typeof node === 'string') {
    const resolved = document.querySelector(node);
    if (!resolved) throw new Error(`Could not find component host: ${node}`);
    return resolved;
  }

  if (!node || typeof node.appendChild !== 'function') {
    throw new Error('A component host element or selector is required.');
  }

  return node;
}

function resolveSourceCanvas(source) {
  if (!source) return null;
  if (typeof source.getContext === 'function') return source;
  return source.canvas || source.renderer?.domElement || null;
}

function createSourceTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

/**
 * Creates a GPU screen-space edge shader from a canvas or a Three.js scene source.
 * A scene source exposes `renderer`, `scene`, and `camera`; optionally implement
 * `renderToTarget(target)` to handle scene-specific updates before drawing.
 *
 * @param {Element|string} node The component host receiving the output canvas.
 * @param {object} [options]
 * @param {HTMLCanvasElement|object} [options.source] Canvas, source controller, or object exposing a Three.js renderer, scene, and camera.
 * @returns {object} An instance-local controller.
 */
export function init(node, options = {}) {
  const host = resolveHost(node);
  const sourceController = options.source || null;
  const sourceRenderer = sourceController?.renderer || null;
  const sharedRenderer = sourceRenderer
    && sourceController?.scene
    && sourceController?.camera
    && typeof sourceRenderer.setRenderTarget === 'function'
    ? sourceRenderer
    : null;
  const ownsRenderer = !sharedRenderer;
  const sourceCanvas = resolveSourceCanvas(sourceController);
  if (!sourceCanvas || typeof sourceCanvas.getContext !== 'function') {
    throw new TypeError('init(node) requires options.source to be a canvas or a source controller exposing a canvas.');
  }
  if (sharedRenderer && sourceRenderer.domElement !== sourceCanvas) {
    throw new TypeError('A scene source must expose its renderer canvas as source.canvas.');
  }

  const initialWidth = Math.max(1, finiteNumber(options.width, 800));
  const initialHeight = Math.max(1, finiteNumber(options.height, 600));
  const settings = {
    backgroundColor: normalizeColor(options.backgroundColor ?? options.outputBackground, 0xffffff),
    backgroundTransparent: options.backgroundColor === null || options.outputBackground === null,
    lineColor: normalizeColor(options.lineColor, 0xeeeeee),
    lineWidth: Math.max(0, finiteNumber(options.contourStrokeWidth ?? options.lineWidth, 1.25)),
    lineOpacity: clamp(finiteNumber(options.disturbedOpacity ?? options.lineOpacity, 0.95), 0, 1),
    idThreshold: clamp(finiteNumber(options.idThreshold, 0.05), 0, 1),
    disturbance: Math.max(0, finiteNumber(options.disturbance, 0)),
    vicinity: Math.max(0, finiteNumber(options.vicinity, 12)),
    stableDisturbance: options.stableDisturbance === true,
    disturbanceEnabled: true,
    disturbedColorPairs: Array.isArray(options.disturbedColorPairs)
      ? options.disturbedColorPairs.map((pair) => ({ ...pair }))
      : [],
    disturbanceSeed: Math.random(),
    zoom: clamp(finiteNumber(options.zoom, 1), MIN_ZOOM, MAX_ZOOM),
    lensZoom: Math.max(0.01, finiteNumber(options.lensZoom, 1)),
  };

  const previousHostPosition = host.style.position;
  const hostPositionChanged = window.getComputedStyle(host).position === 'static';
  if (hostPositionChanged) host.style.position = 'relative';

  const renderer = sharedRenderer || new THREE.WebGLRenderer({
    antialias: options.antialias ?? true,
    alpha: true,
  });
  const previousAutoClear = renderer.autoClear;
  if (ownsRenderer) {
    renderer.setPixelRatio(clamp(
      finiteNumber(options.pixelRatio, Math.min(window.devicePixelRatio || 1, 2)),
      0.25,
      4,
    ));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  renderer.autoClear = false;
  const outputCanvas = renderer.domElement;
  const previousCanvasState = sharedRenderer
    ? {
      parent: outputCanvas.parentNode,
      nextSibling: outputCanvas.nextSibling,
      styles: {
        position: outputCanvas.style.position,
        inset: outputCanvas.style.inset,

        display: outputCanvas.style.display,
        width: outputCanvas.style.width,
        height: outputCanvas.style.height,
        touchAction: outputCanvas.style.touchAction,
      },
      ariaLabel: outputCanvas.getAttribute('aria-label'),
      dataLayer: outputCanvas.getAttribute('data-layer'),
    }
    : null;
  outputCanvas.setAttribute('aria-label', options.ariaLabel || 'Shader source contour output');
  outputCanvas.setAttribute('data-layer', 'shader-output');
  Object.assign(outputCanvas.style, {
    position: 'absolute',
    inset: '0',

    display: 'block',
    width: '100%',
    height: '100%',
    touchAction: 'none',
    pointerEvents: 'none',
  });
  if (ownsRenderer) host.appendChild(outputCanvas);
  else {
    if (!host.contains(outputCanvas)) host.appendChild(outputCanvas);
    sourceController.stop?.();
  }

  const renderTarget = sharedRenderer
    ? new THREE.WebGLRenderTarget(1, 1, {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true,
      stencilBuffer: false,
    })
    : null;
  if (renderTarget) {
    renderTarget.texture.colorSpace = sharedRenderer.outputColorSpace || THREE.SRGBColorSpace;
    renderTarget.texture.generateMipmaps = false;
  }
  let sourceTexture = renderTarget?.texture || createSourceTexture(sourceCanvas);
  let sourceTextureWidth = sourceCanvas.width;
  let sourceTextureHeight = sourceCanvas.height;

  const camera = sourceController?.camera || null;
  const controls = sourceController?.controls || sourceController?.orbitControls || null;
  const drawingSize = new THREE.Vector2(1, 1);

  const contourMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uColorTexture: { value: sourceTexture },
      uIdTexture: { value: sourceTexture },
      uTexelSize: { value: new THREE.Vector2(1, 1) },
      uLineWidth: { value: settings.lineWidth },
      uLineColor: { value: new THREE.Color(settings.lineColor) },
      uLineOpacity: { value: settings.lineOpacity },
      uIdThreshold: { value: settings.idThreshold },
      uBackgroundColor: { value: new THREE.Color(settings.backgroundColor) },
      uBackgroundOpacity: { value: settings.backgroundTransparent ? 0 : 1 },
      uDisturbance: { value: settings.disturbance },
      uVicinity: { value: settings.vicinity },
      uSeed: { value: settings.disturbanceSeed },
    },
    vertexShader: CONTOUR_VERTEX_SHADER,
    fragmentShader: CONTOUR_FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
    transparent: false,
    toneMapped: false,
  });
  const postScene = new THREE.Scene();
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), contourMaterial);
  postMesh.frustumCulled = false;
  postScene.add(postMesh);

  let resizeObserver = null;
  let windowResizeListener = null;
  let renderFrame = null;
  let disposed = false;
  let sceneChanged = true;
  let lastSize = { width: 0, height: 0 };
  const subscribers = new Set();
  let unsubscribeSource = null;
  let sourceControlsListener = null;

  function markSceneChanged() {
    sceneChanged = true;
  }



  function resize() {
    if (disposed) return lastSize;
    const hostWidth = finiteNumber(host.clientWidth, 0);
    const hostHeight = finiteNumber(host.clientHeight, 0);
    const width = Math.max(1, hostWidth || initialWidth);
    const height = Math.max(1, hostHeight || initialHeight);
    sourceController?.resize?.(width, height);
    if (!sourceController?.resize && camera?.isPerspectiveCamera) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    const wasSized = lastSize.width > 0 && lastSize.height > 0;
    const sizeChanged = width !== lastSize.width || height !== lastSize.height;
    lastSize = { width, height };
    if (sizeChanged) renderer.setSize(width, height, false);
    renderer.getDrawingBufferSize(drawingSize);
    if (renderTarget && (renderTarget.width !== drawingSize.x || renderTarget.height !== drawingSize.y)) {
      renderTarget.setSize(drawingSize.x, drawingSize.y);
    }
    const textureWidth = renderTarget?.width || sourceCanvas.width;
    const textureHeight = renderTarget?.height || sourceCanvas.height;
    contourMaterial.uniforms.uTexelSize.value.set(
      1 / Math.max(1, textureWidth),
      1 / Math.max(1, textureHeight),
    );
    contourMaterial.uniforms.uLineWidth.value = settings.lineWidth * renderer.getPixelRatio();
    if (sizeChanged) {
      markSceneChanged();
      if (wasSized && options.autoRender !== false) render();
    }
    return { ...lastSize };
  }

  function getCamera() {
    if (typeof sourceController?.getCamera === 'function') return sourceController.getCamera();
    return {
      position: camera?.position?.toArray?.() || [0, 0, 0],
      target: controls?.target?.toArray?.() || [0, 0, 0],
      zoom: clamp(finiteNumber(sourceController?.getZoom?.() ?? sourceController?.zoom, settings.zoom), MIN_ZOOM, MAX_ZOOM),
      lensZoom: finiteNumber(camera?.zoom, settings.lensZoom),
      fov: camera?.fov,
      near: camera?.near,
      far: camera?.far,
    };
  }

  function setCameraPosition(value) {
    const position = asVectorArray(value, getCamera().position);
    if (typeof sourceController?.setCameraPosition === 'function') {
      sourceController.setCameraPosition(position);
    } else if (camera?.position?.fromArray) {
      camera.position.fromArray(position);
    }
    markSceneChanged();
    return controller;
  }

  function setCameraTarget(value) {
    const target = asVectorArray(value, getCamera().target);
    if (typeof sourceController?.setCameraTarget === 'function') {
      sourceController.setCameraTarget(target);
    } else if (controls?.target?.fromArray) {
      controls.target.fromArray(target);
    }
    markSceneChanged();
    return controller;
  }

  function getZoom() {
    return clamp(finiteNumber(sourceController?.getZoom?.() ?? sourceController?.zoom, settings.zoom), MIN_ZOOM, MAX_ZOOM);
  }

  function setZoom(value) {
    settings.zoom = clamp(finiteNumber(value, settings.zoom), MIN_ZOOM, MAX_ZOOM);
    if (typeof sourceController?.setZoom === 'function') sourceController.setZoom(settings.zoom);
    else if (sourceController && 'zoom' in sourceController) sourceController.zoom = settings.zoom;
    markSceneChanged();
    return controller;
  }

  function setLensZoom(value) {
    settings.lensZoom = Math.max(0.01, finiteNumber(value, settings.lensZoom));
    if (typeof sourceController?.setLensZoom === 'function') sourceController.setLensZoom(settings.lensZoom);
    else if (sourceController && 'lensZoom' in sourceController) sourceController.lensZoom = settings.lensZoom;
    markSceneChanged();
    return controller;
  }

  function setCamera(value = {}) {
    if (typeof sourceController?.setCamera === 'function') {
      sourceController.setCamera(value);
    } else {
      if (value.position !== undefined) setCameraPosition(value.position);
      if (value.target !== undefined) setCameraTarget(value.target);
      if (value.zoom !== undefined) setZoom(value.zoom);
      if (value.lensZoom !== undefined) setLensZoom(value.lensZoom);
      if (camera && (value.fov !== undefined || value.near !== undefined || value.far !== undefined)) {
        if (value.fov !== undefined) camera.fov = finiteNumber(value.fov, camera.fov);
        if (value.near !== undefined) camera.near = finiteNumber(value.near, camera.near);
        if (value.far !== undefined) camera.far = finiteNumber(value.far, camera.far);
        camera.updateProjectionMatrix();
      }
    }
    markSceneChanged();
    return controller;
  }

  function renderSourceToTarget() {
    if (typeof sourceController?.renderToTarget === 'function') {
      sourceController.renderToTarget(renderTarget);
      return;
    }

    sourceController?.resize?.();
    controls?.update?.();
    const previousTarget = renderer.getRenderTarget();
    const previousClearColor = renderer.getClearColor(new THREE.Color()).clone();
    const previousClearAlpha = renderer.getClearAlpha();
    try {
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(renderTarget);
      renderer.clear(true, true, true);
      renderer.render(sourceController.scene, sourceController.camera);
    } finally {
      renderer.setRenderTarget(previousTarget);
      renderer.setClearColor(previousClearColor, previousClearAlpha);
    }
  }

  function render() {
    if (disposed) return controller;
    if (renderTarget) {
      renderSourceToTarget();
    } else {
      if (typeof sourceController?.renderThree === 'function') sourceController.renderThree();
      else if (typeof sourceController?.render === 'function') sourceController.render();
      if (sourceCanvas.width !== sourceTextureWidth || sourceCanvas.height !== sourceTextureHeight) {
        sourceTexture.dispose();
        sourceTexture = createSourceTexture(sourceCanvas);
        sourceTextureWidth = sourceCanvas.width;
        sourceTextureHeight = sourceCanvas.height;
        contourMaterial.uniforms.uColorTexture.value = sourceTexture;
        contourMaterial.uniforms.uIdTexture.value = sourceTexture;
      }
      sourceTexture.needsUpdate = true;
    }
    renderer.setRenderTarget(null);
    renderer.setClearColor(
      settings.backgroundTransparent ? 0x000000 : settings.backgroundColor,
      settings.backgroundTransparent ? 0 : 1,
    );
    renderer.clear(true, true, true);
    renderer.render(postScene, postCamera);
    sceneChanged = false;
    return controller;
  }

  function renderThree() {
    return render();
  }

  function update(updateOptions = {}) {
    if (Object.prototype.hasOwnProperty.call(updateOptions, 'disturb')) {
      settings.disturbanceEnabled = Boolean(updateOptions.disturb);
      updateDisturbanceUniforms();
    }
    if (updateOptions.randomize === true && !settings.stableDisturbance) {
      settings.disturbanceSeed = Math.random();
      contourMaterial.uniforms.uSeed.value = settings.disturbanceSeed;
    }
    render();
    return getState();
  }

  function start() {
    if (disposed) return controller;
    if (!renderTarget) sourceController?.start?.();
    if (renderFrame !== null) return controller;
    const frame = () => {
      if (disposed) return;
      render();
      renderFrame = requestAnimationFrame(frame);
    };
    renderFrame = requestAnimationFrame(frame);
    return controller;
  }

  function stop(stopSource = true) {
    if (renderFrame !== null) {
      cancelAnimationFrame(renderFrame);
      renderFrame = null;
    }
    if (stopSource) sourceController?.stop?.();
    return controller;
  }


  function setLineColor(value) {
    settings.lineColor = normalizeColor(value, settings.lineColor);
    contourMaterial.uniforms.uLineColor.value.setHex(settings.lineColor);
    markSceneChanged();
    return controller;
  }

  function setLineWidth(value) {
    settings.lineWidth = Math.max(0, finiteNumber(value, settings.lineWidth));
    contourMaterial.uniforms.uLineWidth.value = settings.lineWidth * renderer.getPixelRatio();
    markSceneChanged();
    return controller;
  }

  function setDisturbance(value) {
    settings.disturbance = Math.max(0, finiteNumber(value, settings.disturbance));
    updateDisturbanceUniforms();
    return controller;
  }

  function setVicinity(value) {
    settings.vicinity = Math.max(0, finiteNumber(value, settings.vicinity));
    updateDisturbanceUniforms();
    return controller;
  }

  function setDisturbedColorPairs(values) {
    if (!Array.isArray(values) || values.length === 0) return controller;
    settings.disturbedColorPairs = values.map((pair) => ({ ...pair }));
    return controller;
  }

  function updateDisturbanceUniforms() {
    contourMaterial.uniforms.uDisturbance.value = settings.disturbanceEnabled === false
      ? 0
      : settings.disturbance;
    contourMaterial.uniforms.uVicinity.value = settings.vicinity;
    contourMaterial.uniforms.uSeed.value = settings.disturbanceSeed;
    markSceneChanged();
  }

  function setLineOpacity(value) {
    settings.lineOpacity = clamp(finiteNumber(value, settings.lineOpacity), 0, 1);
    contourMaterial.uniforms.uLineOpacity.value = settings.lineOpacity;
    markSceneChanged();
    return controller;
  }

  function setBackgroundColor(value) {
    settings.backgroundTransparent = value === null;
    if (value !== null) {
      settings.backgroundColor = normalizeColor(value, settings.backgroundColor);
      contourMaterial.uniforms.uBackgroundColor.value.setHex(settings.backgroundColor);
    }
    contourMaterial.uniforms.uBackgroundOpacity.value = settings.backgroundTransparent ? 0 : 1;
    markSceneChanged();
    return controller;
  }

  function setColors(values = {}) {
    if (values.background !== undefined || values.backgroundColor !== undefined) {
      const background = values.background !== undefined
        ? values.background
        : values.backgroundColor;
      setBackgroundColor(background);
    }
    if (values.line !== undefined || values.lineColor !== undefined) {
      setLineColor(values.line ?? values.lineColor);
    }
    return controller;
  }

  function setParameters(values = {}) {
    if (values.colors) setColors(values.colors);
    if (values.backgroundColor !== undefined) setBackgroundColor(values.backgroundColor);
    if (values.outputBackground !== undefined) setBackgroundColor(values.outputBackground);
    if (values.lineColor !== undefined) setLineColor(values.lineColor);
    if (values.lineWidth !== undefined || values.contourStrokeWidth !== undefined) {
      setLineWidth(values.contourStrokeWidth ?? values.lineWidth);
    }
    if (values.lineOpacity !== undefined || values.disturbedOpacity !== undefined) {
      setLineOpacity(values.disturbedOpacity ?? values.lineOpacity);
    }
    if (values.disturbance !== undefined) setDisturbance(values.disturbance);
    if (values.vicinity !== undefined) setVicinity(values.vicinity);
    if (values.stableDisturbance !== undefined) settings.stableDisturbance = values.stableDisturbance === true;
    if (values.disturbedColorPairs !== undefined) setDisturbedColorPairs(values.disturbedColorPairs);
    if (values.camera) setCamera(values.camera);
    if (values.cameraPosition !== undefined) setCameraPosition(values.cameraPosition);
    if (values.cameraTarget !== undefined) setCameraTarget(values.cameraTarget);
    if (values.zoom !== undefined) setZoom(values.zoom);
    if (values.lensZoom !== undefined) setLensZoom(values.lensZoom);
    return controller;
  }

  function getState() {
    const sourceState = sourceController?.getState?.() || sourceController?.state || {};
    return {
      backgroundColor: settings.backgroundTransparent ? null : colorToHex(settings.backgroundColor),
      lineColor: colorToHex(settings.lineColor),
      lineWidth: settings.lineWidth,
      lineOpacity: settings.lineOpacity,
      disturbance: settings.disturbance,
      vicinity: settings.vicinity,
      stableDisturbance: settings.stableDisturbance,
      dimensions: { ...lastSize },
      drawingBuffer: { width: drawingSize.x, height: drawingSize.y },
      camera: getCamera(),
      sourceState,
      dirty: sceneChanged || sourceController?.dirty === true,
    };
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    subscribers.add(listener);
    return () => subscribers.delete(listener);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    stop(false);
    resizeObserver?.disconnect();
    if (windowResizeListener) window.removeEventListener('resize', windowResizeListener);
    unsubscribeSource?.();
    if (sourceControlsListener) controls?.removeEventListener('change', sourceControlsListener);
    postMesh.geometry.dispose();
    contourMaterial.dispose();
    if (renderTarget) renderTarget.dispose();
    else sourceTexture.dispose();
    if (ownsRenderer) {
      renderer.dispose();
      renderer.domElement.remove();
    } else {
      renderer.autoClear = previousAutoClear;
      const canvas = renderer.domElement;
      Object.assign(canvas.style, previousCanvasState.styles);
      if (previousCanvasState.ariaLabel === null) canvas.removeAttribute('aria-label');
      else canvas.setAttribute('aria-label', previousCanvasState.ariaLabel);
      if (previousCanvasState.dataLayer === null) canvas.removeAttribute('data-layer');
      else canvas.setAttribute('data-layer', previousCanvasState.dataLayer);
      if (canvas.parentNode !== previousCanvasState.parent) {
        if (previousCanvasState.parent) {
          previousCanvasState.parent.insertBefore(
            canvas,
            previousCanvasState.nextSibling?.parentNode === previousCanvasState.parent
              ? previousCanvasState.nextSibling
              : null,
          );
        } else {
          canvas.remove();
        }
      }
    }
    subscribers.clear();
    if (hostPositionChanged) host.style.position = previousHostPosition;
  }

  const controller = {
    node: host,
    source: sourceController,
    sourceCanvas,
    renderer,
    canvas: outputCanvas,
    camera,
    controls,
    orbitControls: controls,
    contourMaterial,
    render,
    renderThree,
    update,
    start,
    stop,
    resize,
    setCamera,
    setCameraPosition,
    setCameraTarget,
    getCamera,
    setZoom,
    getZoom,
    setLensZoom,
    setLineColor,
    setLineWidth,
    setLineOpacity,
    setDisturbance,
    setVicinity,
    setColors,
    setParameters,
    getState,
    subscribe,
    dispose,
  };

  Object.defineProperties(controller, {
    backgroundColor: {
      enumerable: true,
      get: () => settings.backgroundTransparent ? null : colorToHex(settings.backgroundColor),
      set: setBackgroundColor,
    },
    lineColor: {
      enumerable: true,
      get: () => colorToHex(settings.lineColor),
      set: setLineColor,
    },
    lineWidth: { enumerable: true, get: () => settings.lineWidth, set: setLineWidth },
    lineOpacity: { enumerable: true, get: () => settings.lineOpacity, set: setLineOpacity },
    disturbance: { enumerable: true, get: () => settings.disturbance, set: setDisturbance },
    vicinity: { enumerable: true, get: () => settings.vicinity, set: setVicinity },
    stableDisturbance: {
      enumerable: true,
      get: () => settings.stableDisturbance,
      set: (value) => { settings.stableDisturbance = value === true; },
    },
    disturbedColorPairs: {
      enumerable: true,
      get: () => settings.disturbedColorPairs.map((pair) => ({ ...pair })),
      set: setDisturbedColorPairs,
    },
    cameraPosition: { enumerable: true, get: () => getCamera().position, set: setCameraPosition },
    cameraTarget: { enumerable: true, get: () => getCamera().target, set: setCameraTarget },
    zoom: { enumerable: true, get: getZoom, set: setZoom },
    lensZoom: { enumerable: true, get: () => getCamera().lensZoom, set: setLensZoom },
    dirty: { enumerable: true, get: () => sceneChanged || sourceController?.dirty === true },
    state: { enumerable: true, get: getState },
  });

  const handleSourceChange = (source, event) => {
    markSceneChanged();
    if (event?.type === 'controls' && typeof options.onOrbitalChange === 'function') {
      options.onOrbitalChange(getCamera(), event.originalEvent || event);
    }
    if (options.autoUpdateOnControlChange === true) render();
    subscribers.forEach((listener) => listener(getState(), event));
  };
  if (typeof sourceController?.subscribe === 'function') {
    unsubscribeSource = sourceController.subscribe(handleSourceChange);
  } else if (controls?.addEventListener) {
    sourceControlsListener = (event) => handleSourceChange(sourceController, { type: 'controls', originalEvent: event });
    controls.addEventListener('change', sourceControlsListener);
  }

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
  updateDisturbanceUniforms();
  render();
  if (options.autoRender !== false) start();

  return controller;
}

export default init;
