import * as T from './vendor/three.min.js';
import { createModel, disposeModel } from './models.js';

export function studio(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
  scene.add(new T.HemisphereLight(0xe8f4ff, 0xbcd0ee, 1.68));
  const key = new T.DirectionalLight(0xfff6e8, 2.25);
  key.position.set(-5, 10, 3);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.1, far: 28 });
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.018;
  key.shadow.bias = -0.0002;
  scene.add(key);
  const fill = new T.DirectionalLight(0xbfe8ff, 1.88);
  fill.position.set(3, 5, -7);
  scene.add(fill);
  const grid = new T.GridHelper(60, 80, 0x507286, 0x507286);
  grid.material.transparent = true;
  grid.material.opacity = 0.17;
  grid.position.y = -0.91;
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: 0.58 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.9;
  floor.receiveShadow = true;
  scene.add(grid, floor);
  return { scene, renderer, camera, grid, floor };
}

export function createViewer(canvas, onFrame) {
  const { scene, renderer, camera } = studio(canvas);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = T.MathUtils.clamp;
  let model, id, board, yaw, pitch, zoom, width, height, frame, positions;
  let explode = 0,
    exploded = false,
    inspect = -1,
    building = false,
    open = false;
  let center = 0,
    dropping = null,
    lastFrame = 0;
  function project(coords) {
    const point = new T.Vector3(...coords).project(camera);
    return [((point.x + 1) * width) / 2, ((1 - point.y) * height) / 2];
  }
  function draw(now) {
    frame = 0;
    if (!model || !width || !height) return;
    const target = +exploded;
    // Keep the transition duration consistent on both software and GPU renderers.
    const step = 1 - Math.exp(-(lastFrame ? now - lastFrame : 16) / 60);
    const approach = (from, to) =>
      reduce.matches || Math.abs(from - to) < 0.005 ? to : from + (to - from) * step;
    explode = approach(explode, target);
    const lift = id === 'esp32' ? 0.39 : 0.61;
    const y = board ? 0.24 : id === 'bin' ? 1.55 : id === 'radar' ? 1 : 0.65;
    const goal = y + explode * lift * 1.4 + (open ? 1.2 : 0);
    center = approach(center, goal);
    let moving = explode !== target || center !== goal;
    if (moving) renderer.shadowMap.needsUpdate = true;
    model.elements.forEach((part, i) => {
      let shift = explode * (1 + ((i * 3) % 5)) * lift;
      if (inspect === i) shift += lift * 1.4;
      if (dropping === i) shift = 0;
      const to = positions[i].y + shift;
      if (part.position.y !== to) renderer.shadowMap.needsUpdate = true;
      part.position.y = approach(part.position.y, to);
      if (part.position.y !== to) moving = true;
      else if (dropping === i) dropping = null;
    });
    if (id === 'bin') {
      const lid = model.elements[4],
        angle = open ? -1.23 : 0;
      if (lid.rotation.x !== angle) renderer.shadowMap.needsUpdate = true;
      lid.rotation.x = approach(lid.rotation.x, angle);
      if (angle !== lid.rotation.x) moving = true;
    }
    const span = board ? (id === 'esp32' ? 6.8 : 9.9) : 10.65;
    const minHeight = board ? (id === 'esp32' ? 4.85 : 7.25) : 7.55;
    const extra = id === 'bin' ? 2 * Math.abs(model.elements[4].rotation.x / 1.23) : 0;
    const w = Math.max(span, ((minHeight + explode * 1.25 + extra) * width) / height) / zoom;
    const h = (w * height) / width;
    Object.assign(camera, { left: -w / 2, right: w / 2, bottom: -h / 2, top: h / 2 });
    camera.position.set(
      20 * Math.sin(yaw) * Math.cos(pitch),
      center + 20 * Math.sin(pitch),
      20 * Math.cos(yaw) * Math.cos(pitch),
    );
    camera.lookAt(0, center, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    onFrame(project, width, height);
    lastFrame = moving ? now : 0;
    if (moving) invalidate();
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    invalidate();
  }
  function reset() {
    yaw = board ? -0.51 : -0.52;
    pitch = board ? 0.82 : 0.55;
    zoom = 1;
    invalidate();
  }
  function setModel(next) {
    if (model) {
      scene.remove(model.root);
      disposeModel(model);
    }
    renderer.shadowMap.needsUpdate = true;
    id = next;
    board = id === 'uno' || id === 'esp32';
    model = createModel(id);
    scene.add(model.root);
    positions = model.elements.map((p) => p.position.clone());
    center = board ? 0.24 : id === 'bin' ? 1.55 : id === 'radar' ? 1 : 0.65;
    inspect = -1;
    explode = 0;
    exploded = false;
    open = false;
    dropping = null;
    reset();
  }
  function show(placed) {
    renderer.shadowMap.needsUpdate = true;
    building = !!placed;
    if (building) {
      zoom = 1;
      exploded = false;
      inspect = -1;
    }
    model.elements.forEach((p, i) => {
      p.visible = !placed || placed.has(i);
    });
    invalidate();
  }
  function place(i) {
    const part = model.elements[i];
    part.visible = true;
    part.position.y = positions[i].y + 1;
    dropping = i;
    invalidate();
  }
  function test(value) {
    if (id === 'radar') renderer.shadowMap.needsUpdate = true;
    if (id === 'bin') open = value < 22;
    else model.update(value);
    invalidate();
  }
  function rotate(x, y) {
    yaw += x;
    pitch = clamp(pitch + y, 0.12, 1.53);
    invalidate();
  }
  function scale(factor) {
    zoom = clamp(zoom * factor, 0.64, building ? 1.18 : 1.85);
    invalidate();
  }
  let pointer = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointer = e;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointer || e.pointerId !== pointer.pointerId) return;
    rotate((pointer.clientX - e.clientX) * 0.009, (e.clientY - pointer.clientY) * 0.008);
    pointer = e;
  });
  canvas.addEventListener('lostpointercapture', () => {
    pointer = null;
  });
  canvas.addEventListener('keydown', (e) => {
    const dir = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[
      e.key
    ];
    if (dir) rotate(...dir);
    else if (e.key === 'Home') reset();
    else if (e.key === '+' || e.key === '=') scale(1.13);
    else if (e.key === '-') scale(0.88);
    else return;
    e.preventDefault();
  });
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {
    setModel,
    show,
    place,
    test,
    reset,
    scale,
    explode(v) {
      exploded = v;
      invalidate();
    },
    inspect(i) {
      inspect = i;
      invalidate();
    },
  };
}
