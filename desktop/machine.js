// An original compact desktop. Y is up and +Z points toward the operator.
import * as T from '../hardware/vendor/three.min.js';
export function build(canvas, display) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene(),
    rig = new T.Group(),
    pc = new T.Group();
  const camera = new T.OrthographicCamera(-4, 4, 3.2, -3.2, 0.1, 80);
  scene.add(rig);
  rig.add(pc);
  pc.position.set(0, 0, -0.6);
  const material = (color, props = {}) => new T.MeshStandardMaterial({ color, roughness: 0.66, ...props });
  const ivory = material(0xebe4d4),
    sand = material(0xd8cfbe),
    putty = material(0xc3bbaa),
    inset = material(0x948b7b),
    dark = material(0x373737),
    rim = material(0x24231f),
    slit = material(0x130f0e),
    orange = material(0xff4c14),
    cord = material(0x514f49);
  function add(to, geometry, mat, x, y, z) {
    const o = new T.Mesh(geometry, mat);
    o.position.set(x, y, z);
    to.add(o);
    return o;
  }
  const box = (to, mat, x, y, z, w, h, d, r = 0) =>
    add(
      to,
      r ? new T.RoundedBoxGeometry(w, h, d, r > 0.08 ? 5 : 2, r) : new T.BoxGeometry(w, h, d),
      mat,
      x,
      y,
      z,
    );
  function tube(to, mat, r, ...points) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    return add(to, new T.TubeGeometry(curve, 65, r, 10, false), mat, 0, 0, 0);
  }
  function texture(w, h, draw) {
    const paper = document.createElement('canvas');
    paper.width = w;
    paper.height = h;
    draw(paper.getContext('2d'), w, h);
    const tex = new T.CanvasTexture(paper);
    tex.colorSpace = T.SRGBColorSpace;
    return new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  }
  function decal(to, mat, x, y, z, w, h) {
    return add(to, new T.PlaneGeometry(w, h), mat, x, y, z);
  }
  const shadow = texture(256, 256, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, 'rgba(32,20,9,.65)');
    grad.addColorStop(0.45, 'rgba(40,25,10,.40)');
    grad.addColorStop(0.8, 'rgba(44,25,10,.09)');
    grad.addColorStop(1, 'rgba(40,22,8,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
  function shade(to, x, z, w, d, y = 0.002) {
    const mesh = decal(to, shadow, x, y, z, w, d);
    mesh.rotation.x = -Math.PI / 2;
  }
  // Soft contact shadows remain attached to each part as the desk turns.
  shade(pc, 0.27, -0.15, 5.8, 5.3);
  shade(pc, 0, 0, 4.9, 3.9);
  shade(pc, 0, 0, 4.3, 3.8);
  shade(pc, 0.49, -0.42, 5.62, 5);
  box(pc, dark, 0, 0.073, 0, 3.15, 0.14, 2.43, 0.06);
  box(pc, putty, 0, 0.21, 0, 3.27, 0.26, 2.54, 0.06);
  box(pc, inset, 0, 0.338, 0, 3.24, 0.06, 2.5, 0.022);
  box(pc, sand, 0, 2.117, -0.25, 3.67, 3.59, 2.49, 0.205);
  box(pc, putty, 0, 2.117, 0.938, 3.68, 3.58, 0.25, 0.12);
  box(pc, rim, 0, 2.117, 1.071, 3.64, 3.54, 0.064, 0.032);
  box(pc, ivory, 0, 2.117, 1.295, 3.73, 3.65, 0.415, 0.166);
  // Deep-set rounded screen bezel. Each profile is a sweep along the same perimeter.
  function profile(mat, outer, inner, y) {
    const count = 48;
    const geo = new T.PlaneGeometry(1, 1, count, 1);
    [outer, inner].forEach(([w, h, r, z], j) => {
      for (let i = 0; i <= count; i++) {
        const corner = Math.floor(i / 12) % 4,
          a = (corner * Math.PI) / 2 + ((Math.PI / 2) * (i % 12)) / 11;
        const x0 = corner === 0 || corner === 3 ? w / 2 - r : r - w / 2;
        const y0 = corner < 2 ? h / 2 - r : r - h / 2;
        geo.attributes.position.setXYZ(j * (count + 1) + i, x0 + r * Math.cos(a), y0 + r * Math.sin(a), z);
      }
    });
    geo.computeVertexNormals();
    mat.side = 2;
    add(pc, geo, mat, 0, y, 0);
  }
  const cy = 2.456;
  const contour = [
    [3.29, 2.51, 0.228, 1.503],
    [3.235, 2.455, 0.215, 1.53],
    [3.16, 2.38, 0.19, 1.546],
    [3.035, 2.255, 0.175, 1.552],
    [2.95, 2.17, 0.166, 1.566],
    [2.895, 2.115, 0.16, 1.589],
  ];
  [putty, inset, material(0x655f58), rim, slit].forEach((mat, i) =>
    profile(mat, contour[i], contour[i + 1], cy),
  );
  const glass = new T.PlaneGeometry(2.93, 2.155, 52, 42);
  const v = glass.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const u = v.getX(i) / 1.465,
      t = v.getY(i) / 1.0775;
    const x = 1.447 * u * (1 - 0.057 * Math.pow(t, 12));
    const y = 1.057 * t * (1 - 0.075 * Math.pow(u, 12));
    v.setXYZ(i, x, y, 0.076 * (1 - t * t) * (1 - u * u));
  }
  const phosphor = new T.CanvasTexture(display);
  phosphor.colorSpace = T.SRGBColorSpace;
  const screen = add(pc, glass, new T.MeshBasicMaterial({ map: phosphor }), 0, cy, 1.591);
  box(pc, slit, 0, cy, 1.546, 2.925, 2.133, 0.077, 0.038);
  // Disk slot, recessed eject key, vents and a silk-screened badge.
  box(pc, putty, 0.73, 0.843, 1.5, 1.76, 0.206, 0.036, 0.016);
  box(pc, slit, 0.73, 0.865, 1.523, 1.672, 0.102, 0.036, 0.016);
  box(pc, dark, 0.73, 0.83, 1.542, 1.55, 0.018, 0.008);
  box(pc, orange, 1.393, 0.66, 1.53, 0.34, 0.083, 0.088, 0.024);
  box(pc, slit, -0.099, 0.654, 1.51, 0.094, 0.052, 0.028, 0.012);
  box(pc, new T.MeshBasicMaterial({ color: 0xff6921 }), -0.099, 0.655, 1.528, 0.058, 0.032, 0.008);
  box(pc, putty, -1.124, 0.832, 1.505, 0.931, 0.36, 0.019, 0.009);
  const badge = texture(480, 170, (c, w, h) => {
    c.fillStyle = '#eae4d6';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fa4b13';
    c.fillRect(28, 38, 92, 92);
    c.fillStyle = '#211f1c';
    c.font = 'bold 91px monospace';
    c.fillText('EW-01', 147, 117);
  });
  decal(pc, badge, -1.124, 0.832, 1.519, 0.89, 0.318);
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const z = 0.665 - i * 0.12;
      box(pc, inset, 1.835 * dir, 3.286, z, 0.006, 0.617, 0.08);
      box(pc, rim, 1.84 * dir, 3.29, z, 0.008, 0.582, 0.05);
      box(pc, inset, 1.835 * dir, 0.72, z, 0.006, 0.388, 0.079);
      box(pc, rim, 1.84 * dir, 0.722, z, 0.008, 0.36, 0.051);
    }
    for (let i = 0; i < 2; i++) {
      const bolt = add(
        pc,
        new T.CylinderGeometry(0.057, 0.057, 0.01, 18),
        inset,
        dir * 1.838,
        1.16,
        i ? -1.024 : 0.654,
      );
      bolt.rotation.z = Math.PI / 2;
      box(pc, dark, dir * 1.845, 1.16, i ? -1.024 : 0.654, 0.009, 0.016, 0.065);
    }
  }
  for (let i = 0; i < 21; i++) box(pc, rim, -1.42 + 0.142 * i, 3.425, -1.5, 0.072, 0.45, 0.018, 0.008);
  box(pc, inset, 0, 1.09, -1.503, 2.67, 0.806, 0.062, 0.029);
  box(pc, dark, 0, 1.1, -1.54, 2.49, 0.67, 0.06, 0.025);
  for (const x of [-0.85, -0.33, 0.28]) box(pc, slit, x, 1.12, -1.58, 0.32, 0.22, 0.08, 0.04);
  box(pc, orange, 0.93, 1.12, -1.579, 0.16, 0.31, 0.068, 0.023);
  box(pc, putty, 0, 2.37, -1.498, 1.48, 0.61, 0.025, 0.01);
  decal(pc, badge, 0, 2.37, -1.516, 1.3, 0.48).rotation.y = Math.PI;
  // Mechanical keyboard, individually modelled keycaps with printed legends.
  const kb = new T.Group();
  rig.add(kb);
  kb.position.set(-0.08, 0.16, 2.03);
  kb.rotation.x = 0.109;
  shade(rig, 0, 2.03, 5.6, 2.18);
  shade(rig, -0.14, 2, 5.4, 1.86);
  box(kb, putty, 0, -0.03, 0, 4.04, 0.173, 1.36, 0.065);
  box(kb, ivory, 0, 0.036, 0, 4.085, 0.141, 1.395, 0.062);
  box(kb, dark, 0, 0.112, 0, 3.908, 0.022, 1.22, 0.01);
  const rows = [
    'ESC 1 2 3 4 5 6 7 8 9 0 - DEL:2',
    'TAB:1.5 Q W E R T Y U I O P [ ]:1.5',
    'CTL:1.8 A S D F G H J K L ; RET:2.2',
    'ALT:1.5 Z X C SPACE:5 V B N M <:1.25 >:1.25',
  ];
  const legendCanvas = document.createElement('canvas');
  legendCanvas.width = 1024;
  legendCanvas.height = 512;
  const pen = legendCanvas.getContext('2d');
  pen.font = 'bold 37px monospace';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const groups = new Map();
  function collect(o) {
    o.updateMatrix();
    o.geometry.applyMatrix4(o.matrix);
    if (!groups.has(o.material)) groups.set(o.material, []);
    groups.get(o.material).push(o.geometry);
    kb.remove(o);
  }
  rows.forEach((row, j) => {
    const keys = row.split(' ').map((t) => {
      const [label, size] = t.split(':');
      return [label, Number(size || 1)];
    });
    const unit = 3.872 / keys.reduce((sum, k) => sum + k[1], 0);
    let left = -1.936;
    keys.forEach(([label, size]) => {
      const cx = left + (unit * size) / 2,
        z = (j - 1.5) * 0.301;
      const hot = label === 'ESC' || label === 'RET';
      const mat = hot ? orange : size > 1 && label !== 'SPACE' ? putty : ivory;
      collect(box(kb, hot ? orange : inset, cx, 0.17, z, unit * size - 0.018, 0.106, 0.277, 0.023));
      collect(box(kb, mat, cx, 0.228, z, unit * size - 0.044, 0.096, 0.252, 0.032));
      if (label !== 'SPACE') {
        pen.fillStyle = hot ? '#2b1a0b' : '#413b31';
        pen.fillText(label, 512 + (cx * 1024) / 3.88, 256 + (z * 512) / 1.21);
      }
      left += size * unit;
    });
  });
  for (const [mat, parts] of groups) kb.add(new T.Mesh(T.mergeGeometries(parts), mat));
  const letters = new T.CanvasTexture(legendCanvas);
  letters.colorSpace = T.SRGBColorSpace;
  decal(
    kb,
    new T.MeshBasicMaterial({ map: letters, transparent: true }),
    0,
    0.277,
    0,
    3.88,
    1.21,
  ).rotation.x = -Math.PI / 2;
  // Wired mouse and the two cables.
  const mouse = new T.Group();
  rig.add(mouse);
  mouse.position.set(2.61, 0, 1.84);
  mouse.rotation.y = -0.185;
  shade(mouse, 0.09, 0, 1.5, 1.8);
  shade(mouse, 0, 0, 1.24, 1.58);
  box(mouse, inset, 0, 0.098, 0, 0.778, 0.134, 1.17, 0.064);
  box(mouse, ivory, 0, 0.224, 0, 0.79, 0.26, 1.19, 0.121);
  box(mouse, putty, 0, 0.341, -0.261, 0.66, 0.055, 0.473, 0.026);
  box(mouse, sand, 0, 0.371, -0.269, 0.618, 0.063, 0.425, 0.028);
  tube(
    rig,
    cord,
    0.029,
    [2.728, 0.193, 1.29],
    [2.89, 0.057, 0.759],
    [3.17, 0.039, 0.065],
    [3.06, 0.043, -0.69],
    [2.48, 0.039, -1.32],
    [1.35, 0.04, -1.52],
  );
  tube(
    rig,
    cord,
    0.034,
    [-1.25, 0.243, 1.44],
    [-1.39, 0.147, 1.19],
    [-1.64, 0.09, 0.87],
    [-1.58, 0.11, 0.06],
  );
  // Combine repeated static pieces to keep the drawing cost down.
  const solids = new Map();
  for (const child of [...pc.children]) {
    if (!child.isMesh || child === screen || child.material.transparent || child.material.side === 2)
      continue;
    child.updateMatrix();
    const key = child.material;
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry;
    g.applyMatrix4(child.matrix);
    if (!solids.has(key)) solids.set(key, []);
    solids.get(key).push(g);
    pc.remove(child);
  }
  for (const [mat, parts] of solids) pc.add(new T.Mesh(T.mergeGeometries(parts), mat));
  scene.add(new T.HemisphereLight(0xfffbf5, 0xe0d4c4, 1.56));
  const sun = new T.DirectionalLight(0xfff8ef, 2.14);
  sun.position.set(-4, 7, 4.5);
  scene.add(sun);
  const edge = new T.DirectionalLight(0xeaf2ff, 1.35);
  edge.position.set(2, 4, -5);
  scene.add(edge);
  const bounce = new T.DirectionalLight(0xfff8e4, 0.37);
  bounce.position.set(2, -1, 3);
  scene.add(bounce);
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const res = Math.min(Math.max(1.5, window.devicePixelRatio || 1), 2, 1440 / w);
    renderer.setSize(Math.round(w * res), Math.round(h * res), false);
    camera.top = 3.13;
    camera.bottom = -3.13;
    camera.right = (3.13 * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
  }
  function draw(yaw, elevation, dirty, focus = 0) {
    yaw *= 1 - focus;
    elevation *= 1 - focus;
    if (dirty) phosphor.needsUpdate = true;
    rig.rotation.y = yaw;
    // Leave room for the keyboard and mouse when the desk turns toward the camera.
    const tilt = Math.max(0, elevation - 0.35);
    const turn = Math.sin((yaw + 0.39) * 0.5) ** 2;
    const normal = 1 / (1 + Math.min(0.36, tilt * 0.55) + 0.058 * turn);
    const zoom = normal + (2.22 - normal) * focus;
    if (zoom !== camera.zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    const y = 1.773 - tilt * 0.38 + focus * 0.608;
    camera.position.set(0, y + 18 * Math.sin(elevation), 18 * Math.cos(elevation));
    camera.lookAt(0, y, 0);
    renderer.render(scene, camera);
  }
  return { draw, resize };
}
