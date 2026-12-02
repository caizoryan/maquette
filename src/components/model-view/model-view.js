import * as THREE from 'https://esm.sh/three@0.187.0';
import { GLTFLoader } from 'https://esm.sh/three@0.187.0/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'https://esm.sh/three@0.187.0/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'https://esm.sh/three@0.187.0/addons/controls/OrbitControls.js';
import { PCDLoader } from 'https://esm.sh/three@0.187.0/addons/loaders/PCDLoader.js';
import { mergeGeometries, mergeVertices } from 'https://esm.sh/three@0.187.0/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'https://esm.sh/three@0.187.0/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://esm.sh/three@0.187.0/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'https://esm.sh/three@0.187.0/addons/postprocessing/OutputPass.js';
import { FullScreenQuad, Pass } from 'https://esm.sh/three@0.187.0/addons/postprocessing/Pass.js';
import { dom } from '../../libs/dom.js';

const TURN = (Math.PI * 2) / 180; // radians a second: one slow turn every three minutes
const SWAY = 60; // seconds for one rock there and back
const ELEVATION = Math.PI / 6; // 30° above the ground, the layer icons' 2:1 angle

const INK = '#5a4635'; // the page's ink, for the outline
const GAUGE = 1.435; // metres between the rails of a standard-gauge track
const STREAM = 15; // metres: how wide a watercourse's line is drawn as water
const WATER = '#8fdcff'; // the icons' water blue
const POINT_SIZE = 0.9; // metres: a point cloud's points
const PAPER_ONLY = 1; // the layer of what is drawn but never outlined
const OBJECTS = { buildings: true, trees: true, furniture: true, barriers: true };
const DETAIL = 3;

function layerOf(part) {
  let node = part;
  while (node.parent && node.parent.name !== 'Maquette' && node.parent.parent) node = node.parent;
  return node.name;
}

// Glbs, point clouds, or aerial photos placed as a little isometric scene with light, a shadow on
// the paper, a depth/normal ink outline, slow turntable or sway/follow, and drag-to-orbit.
export function ModelView({
  assets = [],
  label = '3D model',
  colours = {},
  fit = 0.8,
  sway,
  follow,
  labels = [],
} = {}) {
  const element = dom('div.model-view', { role: 'img', 'aria-label': label });

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  element.append(renderer.domElement);

  const scene = new THREE.Scene();
  const sky = new THREE.HemisphereLight('#ffffff', '#888888', 1.5);
  scene.add(sky);
  const sun = new THREE.DirectionalLight('#ffffff', 1.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ color: '#000000', opacity: 0.14 }),
  );
  ground.receiveShadow = true;
  ground.layers.set(PAPER_ONLY);
  scene.add(ground);

  const camera = new THREE.OrthographicCamera();
  camera.layers.enable(PAPER_ONLY);
  let radius = 1;

  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }),
  );
  const outline = new OutlinePass(scene, camera);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(outline);
  composer.addPass(new OutputPass());

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minPolarAngle = controls.maxPolarAngle = Math.PI / 2 - ELEVATION;

  const pins = [];
  const turntable = new THREE.Group();
  scene.add(turntable);
  const turning = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  const gltfLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const loadAsset = async ({ src, width = 100 }) => {
    if (/\.(webp|png|jpe?g)$/.test(src)) {
      const photo = await new THREE.TextureLoader().loadAsync(src);
      photo.colorSpace = THREE.SRGBColorSpace;
      const { width: w, height: h } = photo.image;
      const sheet = new THREE.Mesh(
        new THREE.PlaneGeometry(width, (width * h) / w).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map: photo, transparent: true }),
      );
      sheet.layers.set(PAPER_ONLY);
      sheet.userData.photo = true;
      return sheet;
    }
    if (!src.endsWith('.pcd')) return (await gltfLoader.loadAsync(src)).scene;
    const points = await new PCDLoader().loadAsync(src);
    points.scale.setScalar(0.01);
    points.material = new THREE.PointsMaterial({ size: POINT_SIZE, vertexColors: true });
    points.layers.set(PAPER_ONLY);
    return points;
  };

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = element;
    if (!width || !height) return;
    renderer.setSize(width, height);
    composer.setSize(width, height);
    const aspect = width / height;
    const half = radius * Math.max(1, 1 / aspect);
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
  };

  let gone = false;
  Promise.all(assets.map(loadAsset)).then((loaded) => {
    if (gone) return;
    const model = new THREE.Group();
    loaded.forEach((object, index) => {
      const { at = [0, 0], turn = 0, smooth } = assets[index];
      object.position.set(at[0], 0, at[1]);
      object.rotation.y = THREE.MathUtils.degToRad(turn);
      if (smooth) {
        object.traverse((part) => {
          if (!(part instanceof THREE.Mesh) || layerOf(part) in OBJECTS) return;
          part.geometry.deleteAttribute('normal');
          part.geometry = mergeVertices(part.geometry, 0.01);
          part.geometry.computeVertexNormals();
          part.userData.ground = true;
        });
      }
      model.add(object);
    });

    model.traverse((object) => {
      if (object instanceof THREE.LineSegments && (object.name === 'rails' || object.parent?.name === 'rails')) {
        railsFor(object);
        return;
      }
      if (object instanceof THREE.LineSegments && (object.name === 'watercourses' || object.parent?.name === 'watercourses')) {
        waterFor(object, model);
        return;
      }
      if (object instanceof THREE.LineSegments) {
        object.material = new THREE.LineBasicMaterial({ color: INK });
        object.position.y += 0.15;
        object.layers.set(PAPER_ONLY);
        return;
      }
      if (!(object instanceof THREE.Mesh)) return;
      if (object.name === 'terrain' && model.getObjectByName('land_use')) object.position.y -= 0.2;
      if (object.userData.photo) return;
      object.castShadow = object.receiveShadow = true;
      if (object.userData.ground) object.receiveShadow = false;
      const colour = colours[object.material.name];
      if (colour) {
        object.material = object.userData.ground
          ? new THREE.MeshLambertMaterial({ color: colour, side: THREE.DoubleSide })
          : new THREE.MeshToonMaterial({ color: colour, side: THREE.DoubleSide });
      }
    });

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    const reach = Math.max(size.x, size.y, size.z);

    model.position.set(-centre.x, -box.min.y, -centre.z);
    turntable.add(model);

    ground.scale.setScalar(reach * 4);
    let hasGround = false;
    let standing = false;
    let solid = false;
    model.traverse((part) => {
      if (part.userData.ground) hasGround = true;
      if (part instanceof THREE.Mesh && layerOf(part) in OBJECTS) standing = true;
      if (part instanceof THREE.Mesh && !part.userData.photo) solid = true;
    });
    ground.visible = solid;
    if (hasGround && !standing) {
      sun.position.set(reach * 0.9, reach * 0.35, reach * 0.2);
      sun.intensity = 2.6;
      sky.intensity = 0.8;
    } else {
      sun.position.set(reach * 0.6, reach * 1.2, reach * 0.4);
    }
    const shadow = sun.shadow.camera;
    shadow.left = shadow.bottom = -reach;
    shadow.right = shadow.top = reach;
    shadow.far = reach * 4;
    shadow.updateProjectionMatrix();

    radius = box.getBoundingSphere(new THREE.Sphere()).radius * fit;
    const distance = radius * 4;
    camera.near = distance - radius * 2;
    camera.far = distance + radius * 2;
    controls.target.set(0, size.y / 2, 0);
    camera.position
      .setFromSphericalCoords(distance, Math.PI / 2 - ELEVATION, Math.PI / 4)
      .add(controls.target);

    turntable.updateMatrixWorld();
    for (const { on, text } of labels) {
      const object = model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(on));
      if (!object) continue;
      const top = new THREE.Box3().setFromObject(object);
      const at = turntable.worldToLocal(
        new THREE.Vector3((top.min.x + top.max.x) / 2, top.max.y, (top.min.z + top.max.z) / 2),
      );
      const tag = dom('div.model-label', dom('span', text));
      element.append(tag);
      pins.push({ at, tag });
    }
    resize();
    requestAnimationFrame(() => element.classList.add('is-loaded'));
  });

  const sizes = new ResizeObserver(resize);
  sizes.observe(element);

  const clock = new THREE.Clock();
  let shown = 0;
  let pointer = 0;
  let eased = 0;
  const track = (event) => { pointer = (event.clientX / innerWidth) * 2 - 1; };
  if (follow && turning) addEventListener('pointermove', track);

  const draw = () => {
    const seconds = clock.getDelta();
    shown += seconds;
    eased += (pointer - eased) * (1 - Math.exp(-3 * seconds));
    if (sway || follow) {
      const rock = turning && sway ? sway * Math.sin((shown * Math.PI * 2) / SWAY) : 0;
      turntable.rotation.y = THREE.MathUtils.degToRad(rock + (follow ?? 0) * eased);
    } else if (turning) {
      turntable.rotation.y += TURN * seconds;
    }
    controls.update();
    composer.render();
    for (const { at, tag } of pins) {
      const point = at.clone().applyMatrix4(turntable.matrixWorld).project(camera);
      tag.style.translate = `${((point.x + 1) / 2) * element.clientWidth}px ${((1 - point.y) / 2) * element.clientHeight}px`;
    }
  };

  const seen = new IntersectionObserver(([entry]) => {
    clock.getDelta();
    renderer.setAnimationLoop(entry.isIntersecting ? draw : null);
  });
  seen.observe(element);

  function dispose() {
    if (gone) return;
    gone = true;
    for (const { tag } of pins) tag.remove();
    removeEventListener('pointermove', track);
    seen.disconnect();
    sizes.disconnect();
    renderer.setAnimationLoop(null);
    controls.dispose();
    outline.dispose();
    composer.dispose();
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat()) {
        for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
        material.dispose();
      }
    });
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
    element.remove();
  }

  return { element, dispose };
}

export class OutlinePass extends Pass {
  constructor(scene, camera) {
    super();
    this.normals = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    this.normalMaterial = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
    this.scene = scene;
    this.camera = camera;
    this.normals.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tColour: { value: null },
        tNormal: { value: this.normals.texture },
        tDepth: { value: this.normals.depthTexture },
        resolution: { value: new THREE.Vector2(1, 1) },
        cameraNear: { value: 0.1 },
        cameraFar: { value: 1000 },
        ink: { value: new THREE.Color(INK) },
        detail: { value: DETAIL },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        #include <packing>
        uniform sampler2D tColour, tNormal, tDepth;
        uniform vec2 resolution;
        uniform float cameraNear, cameraFar, detail;
        uniform vec3 ink;
        varying vec2 vUv;

        float nearness(vec2 uv) {
          float distance = -orthographicDepthToViewZ(texture2D(tDepth, uv).x, cameraNear, cameraFar);
          return (cameraFar - distance) / (cameraFar - cameraNear) + 0.5;
        }
        vec3 normalAt(vec2 uv) {
          return texture2D(tNormal, uv).xyz * 2.0 - 1.0;
        }
        float jump(float reach, float here) {
          vec2 x = vec2(reach / resolution.x, 0.0), y = vec2(0.0, reach / resolution.y);
          float around = nearness(vUv - x) + nearness(vUv + x) + nearness(vUv - y) + nearness(vUv + y);
          return max(4.0 * here - around, 0.0) / here;
        }
        float turn(vec2 side, vec3 n) {
          float next = 1.0 - abs(dot(n, normalAt(vUv + side)));
          float beyond = 1.0 - abs(dot(n, normalAt(vUv + side * detail)));
          float behind = 1.0 - abs(dot(n, normalAt(vUv - side * detail)));
          return behind < 0.13 ? min(next, beyond) : 0.0;
        }
        void main() {
          vec2 x = vec2(1.0 / resolution.x, 0.0), y = vec2(0.0, 1.0 / resolution.y);
          float here = nearness(vUv);
          float silhouette = smoothstep(0.05, 0.1, min(jump(1.0, here), jump(detail, here)));
          vec3 n = normalAt(vUv);
          float crease = smoothstep(0.13, 0.2, max(turn(x, n), turn(y, n)));
          float line = max(silhouette, crease);
          vec4 colour = texture2D(tColour, vUv);
          gl_FragColor = vec4(mix(colour.rgb, ink, line), max(colour.a, line));
        }`,
    });
    this.quad = new FullScreenQuad(this.material);
  }

  setSize(width, height) {
    this.normals.setSize(width, height);
    this.material.uniforms.resolution.value.set(width, height);
  }

  render(renderer, writeBuffer, readBuffer) {
    const mask = this.camera.layers.mask;
    const clear = renderer.getClearColor(new THREE.Color());
    const clearAlpha = renderer.getClearAlpha();
    this.camera.layers.set(0);
    this.scene.overrideMaterial = this.normalMaterial;
    renderer.setClearColor(0x8080ff, 1);
    renderer.setRenderTarget(this.normals);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    this.scene.overrideMaterial = null;
    this.camera.layers.mask = mask;
    renderer.setClearColor(clear, clearAlpha);

    const uniforms = this.material.uniforms;
    uniforms.tColour.value = readBuffer.texture;
    uniforms.cameraNear.value = this.camera.near;
    uniforms.cameraFar.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  dispose() {
    this.normals.dispose();
    this.normals.depthTexture?.dispose();
    this.normalMaterial.dispose();
    this.material.dispose();
    this.quad.dispose();
  }
}

function railsFor(line) {
  const p = line.geometry.attributes.position;
  const index = line.geometry.index;
  const at = (i) => new THREE.Vector3().fromBufferAttribute(p, index ? index.getX(i) : i);
  const count = index ? index.count : p.count;
  const bars = [];
  for (let i = 0; i < count; i += 2) {
    const a = at(i);
    const b = at(i + 1);
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 0.01) continue;
    const across = new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize().multiplyScalar(GAUGE / 2);
    for (const side of [1, -1]) {
      const bar = new THREE.BoxGeometry(length + 0.3, 0.3, 0.5);
      bar.rotateZ(Math.atan2(b.y - a.y, length));
      bar.rotateY(-Math.atan2(b.z - a.z, b.x - a.x));
      bar.translate((a.x + b.x) / 2 + across.x * side, (a.y + b.y) / 2 + 0.15, (a.z + b.z) / 2 + across.z * side);
      bars.push(bar);
    }
  }
  if (!bars.length) return;
  const rails = new THREE.Mesh(mergeGeometries(bars), new THREE.MeshToonMaterial({ color: INK }));
  rails.layers.set(PAPER_ONLY);
  line.parent?.add(rails);
  line.visible = false;
}

function waterFor(line, model) {
  const p = line.geometry.attributes.position;
  const index = line.geometry.index;
  const count = index ? index.count : p.count;
  const at = (i) => new THREE.Vector3().fromBufferAttribute(p, index ? index.getX(i) : i);
  const key = (v) => `${v.x.toFixed(2)},${v.z.toFixed(2)}`;

  const near = new Map();
  const point = new Map();
  for (let i = 0; i < count; i += 2) {
    const a = at(i);
    const b = at(i + 1);
    const ka = key(a);
    const kb = key(b);
    if (ka === kb) continue;
    point.set(ka, a);
    point.set(kb, b);
    near.set(ka, [...(near.get(ka) ?? []), kb]);
    near.set(kb, [...(near.get(kb) ?? []), ka]);
  }
  const walked = new Set();
  const raw = [];
  const ends = [...near.keys()].filter((k) => near.get(k).length !== 2);
  for (const start of [...ends, ...near.keys()]) {
    if (walked.has(start)) continue;
    const run = [point.get(start)];
    walked.add(start);
    let here = start;
    for (;;) {
      const step = near.get(here).find((k) => !walked.has(k));
      if (!step) break;
      walked.add(step);
      run.push(point.get(step));
      here = step;
    }
    if (run.length > 1) raw.push(run);
  }

  const lines = raw.map((run) => {
    const lengths = [0];
    for (let i = 1; i < run.length; i++) lengths.push(lengths[i - 1] + run[i].distanceTo(run[i - 1]));
    const total = lengths.at(-1);
    const even = [];
    for (let d = 0, k = 0; d < total - 1.5; d += 3) {
      while (k < run.length - 2 && lengths[k + 1] < d) k++;
      even.push(run[k].clone().lerp(run[k + 1], (d - lengths[k]) / Math.max(lengths[k + 1] - lengths[k], 1e-6)));
    }
    even.push(run.at(-1).clone());
    return even;
  });

  model.updateMatrixWorld(true);
  const groundMeshes = [];
  model.traverse((o) => {
    if (o instanceof THREE.Mesh && !(o.parent?.name === 'watercourses')) groundMeshes.push(o);
  });
  const ray = new THREE.Raycaster();
  const over = (v) => {
    ray.set(new THREE.Vector3(v.x, v.y + 1000, v.z), new THREE.Vector3(0, -1, 0));
    return ray.intersectObjects(groundMeshes, false).length > 0;
  };
  const keep = (centre, edge) => {
    if (over(edge)) return edge;
    let inside = 0;
    let outside = 1;
    for (let k = 0; k < 8; k++) {
      const t = (inside + outside) / 2;
      if (over(centre.clone().lerp(edge, t))) inside = t;
      else outside = t;
    }
    return centre.clone().lerp(edge, inside);
  };

  const corners = [];
  for (const run of lines) {
    const sides = run.map((v, i) => {
      const before = run[Math.max(i - 1, 0)];
      const after = run[Math.min(i + 1, run.length - 1)];
      const d1 = new THREE.Vector3(v.x - before.x, 0, v.z - before.z).normalize();
      const d2 = new THREE.Vector3(after.x - v.x, 0, after.z - v.z).normalize();
      const along = (i === 0 ? d2 : i === run.length - 1 ? d1 : d1.add(d2)).normalize();
      const across = new THREE.Vector3(-along.z, 0, along.x);
      const mitre = i === 0 || i === run.length - 1 ? 1 : 1 / Math.max(across.dot(new THREE.Vector3(-d2.z, 0, d2.x)), 0.8);
      const n = across.multiplyScalar((STREAM / 2) * mitre);
      return [keep(v, v.clone().add(n)), keep(v, v.clone().sub(n))];
    });
    let left = sides.map((side) => side[0]);
    let right = sides.map((side) => side[1]);
    for (let round = 0; round < 2; round++) {
      left = subdivide(left);
      right = subdivide(right);
    }
    for (let i = 0; i < left.length - 1; i++) {
      const [l0, r0, l1, r1] = [left[i], right[i], left[i + 1], right[i + 1]];
      for (const v of [l0, r0, l1, l1, r0, r1]) corners.push(v.x, v.y + 0.6, v.z);
    }
  }
  if (!corners.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  geometry.computeVertexNormals();
  const water = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: WATER, side: THREE.DoubleSide }));
  water.layers.set(PAPER_ONLY);
  line.parent?.add(water);
  line.visible = false;
}

function subdivide(points) {
  const out = [points[0].clone()];
  for (let i = 0; i < points.length - 1; i++) {
    if (i > 0) {
      out.push(
        points[i - 1].clone().multiplyScalar(1 / 8)
          .add(points[i].clone().multiplyScalar(6 / 8))
          .add(points[i + 1].clone().multiplyScalar(1 / 8)),
      );
    }
    out.push(points[i].clone().add(points[i + 1]).multiplyScalar(0.5));
  }
  out.push(points.at(-1).clone());
  return out;
}

export default ModelView;
