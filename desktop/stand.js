// Load the printable geometry only when someone reaches the case study's viewer.
const host = document.querySelector('#stand figure');
const canvas = host.querySelector('canvas');
const controls = host.querySelector('figcaption');
function poster() {
  host.classList.remove('loaded');
  controls.hidden = true;
}
canvas.addEventListener('webglcontextlost', poster);
const observer = new IntersectionObserver(
  ([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (canvas.getContext('webgl2', { alpha: true, antialias: true })) mount().catch(poster);
  },
  { rootMargin: '240px' },
);
observer.observe(host);

async function mount() {
  const [T, parts] = await Promise.all([
    import('../hardware/vendor/three.min.js'),
    fetch(new URL('./stand.json', import.meta.url)).then((r) => r.json()),
  ]);
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-65, 65, 40, -40, 1, 500);
  const assembly = new T.Group(),
    plate = new T.Group();
  scene.add(assembly);
  assembly.add(plate);
  // stand.json holds the triangles from both OpenSCAD STLs in millimetres.
  // Expand the indexed triangles before computing normals to keep the cut edges sharp.
  function part([verts, indices], color) {
    const g = new T.PlaneGeometry();
    const FloatAttribute = g.getAttribute('position').constructor;
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    g.setIndex(null);
    g.setAttribute(
      'position',
      new FloatAttribute(
        indices.flatMap((i) => verts[i]),
        3,
      ),
    );
    g.computeVertexNormals();
    const piece = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: 0.62 }));
    piece.castShadow = piece.receiveShadow = true;
    return piece;
  }
  const base = part(parts.base, 0x25374c);
  base.rotation.x = -Math.PI / 2;
  assembly.add(base);
  const face = part(parts.face, 0x3bb89a);
  face.position.z = -1;
  plate.add(face);
  const angle = Math.PI / 12;
  plate.rotation.x = -angle;
  // These two 128 x 64 buffers are output from the actual firmware with a sample serial packet.
  function oled(x, bits) {
    const panel = new T.Mesh(new T.BoxGeometry(26, 17, 1.5), new T.MeshStandardMaterial({ color: 0x061322 }));
    panel.position.set(x, 27, -1.8);
    panel.castShadow = true;
    plate.add(panel);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#02111d';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#77fbff';
    for (let i = 0; i < bits.length; i += 2) {
      const byte = parseInt(bits.slice(i, i + 2), 16);
      for (let n = 0; n < 8; n++) {
        const j = i * 4 + n;
        if (byte & (128 >> n)) ctx.fillRect((j % 128) * 4, Math.floor(j / 128) * 4, 3.8, 3.8);
      }
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const glass = new T.Mesh(new T.PlaneGeometry(22.6, 11.3), new T.MeshBasicMaterial({ map: tex }));
    glass.position.set(x, 27, -1.02);
    plate.add(glass);
  }
  oled(-20, parts.cpu);
  oled(20, parts.net);
  const light = new T.DirectionalLight(0xfff7ef, 2.2);
  light.position.set(-50, 105, 80);
  light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -98, right: 98, top: 98, bottom: -98, near: 1, far: 300 });
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.normalBias = 0.1;
  light.shadow.bias = -0.00012;
  scene.add(light, new T.HemisphereLight(0xf7fcff, 0xcedeef, 1.78));
  const fill = new T.DirectionalLight(0xe9f2ff, 1.5);
  fill.position.set(60, 52, -74);
  scene.add(fill);
  const floor = new T.Mesh(new T.PlaneGeometry(300, 300), new T.ShadowMaterial({ opacity: 0.24 }));
  floor.receiveShadow = true;
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.08;
  scene.add(floor);
  let yaw = -0.32,
    pitch = 0.4,
    split = 0,
    open = false,
    last = 0,
    frame = 0,
    drag;
  const button = host.querySelector('.split');
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    const k = 1 - Math.exp(-Math.min(60, now - last) / 88);
    last = now;
    split += (Number(open) - split) * k;
    if (document.documentElement.dataset.motion === 'off' || Math.abs(split - Number(open)) < 0.002)
      split = Number(open);
    else request();
    plate.position.set(0, 3 + split * 23 * Math.cos(angle), 7 - split * 23 * Math.sin(angle));
    assembly.rotation.y = yaw;
    const aspect = canvas.clientWidth / canvas.clientHeight;
    const h = Math.max(
      124 / aspect,
      74 + split * 22 + Math.max(0, pitch - 0.4) * 29 + Math.sin(yaw) ** 2 * 13,
    );
    const y = 22 + split * 11;
    Object.assign(camera, { top: h / 2, bottom: -h / 2, left: (-h * aspect) / 2, right: (h * aspect) / 2 });
    camera.position.set(0, y + 200 * Math.sin(pitch), 200 * Math.cos(pitch));
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (!host.classList.contains('loaded')) {
      host.classList.add('loaded');
      controls.hidden = false;
    }
  }
  function toggle(value) {
    open = value;
    button.setAttribute('aria-pressed', String(open));
    button.textContent = open ? 'Assemble' : 'Separate parts';
    last = performance.now();
    request();
  }
  function reset() {
    yaw = -0.32;
    pitch = 0.4;
    toggle(false);
  }
  function turn(x, y) {
    yaw += x;
    pitch = T.MathUtils.clamp(pitch + y, 0.035, 1.46);
    request();
  }
  button.onclick = () => toggle(!open);
  host.querySelector('.recenter').onclick = reset;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = e;
  };
  canvas.onpointermove = (e) => {
    if (drag?.pointerId !== e.pointerId) return;
    turn((e.clientX - drag.clientX) * 0.012, (e.clientY - drag.clientY) * 0.008);
    drag = e;
  };
  canvas.onlostpointercapture = canvas.onpointercancel = () => {
    drag = null;
  };
  canvas.onkeydown = (e) => {
    const dir = { ArrowRight: [0.2, 0], ArrowLeft: [-0.2, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[
      e.key
    ];
    if (dir) turn(...dir);
    else if (e.key === 'Home') reset();
    else return;
    e.preventDefault();
  };
  new ResizeObserver(() => {
    renderer.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio || 1)));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    request();
  }).observe(canvas);
}
