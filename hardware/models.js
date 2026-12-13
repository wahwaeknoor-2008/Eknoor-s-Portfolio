// Model space uses centimetres for the two board kits. Project scenes use a shared display scale.
import * as T from './vendor/three.min.js';

const graphite = 0x181e27,
  plastic = 0x262e38,
  steel = 0xbcc9d4,
  gold = 0xe7ae51,
  blue = 0x087ba4,
  mint = 0x32bf9c,
  white = 0xf0f5f6;
const materialCache = new Map();
function finish(color) {
  if (color?.isMaterial) return color;
  if (!materialCache.has(color)) {
    const metal = color === gold || color === steel;
    materialCache.set(
      color,
      new T.MeshStandardMaterial({ color, roughness: metal ? 0.33 : 0.65, metalness: metal ? 0.36 : 0.08 }),
    );
  }
  return materialCache.get(color);
}
function add(root, object, x = 0, y = 0, z = 0) {
  object.position.set(x, y, z);
  root.add(object);
  return object;
}
function group(root, ...pos) {
  return add(root, new T.Group(), ...pos);
}
function box(g, c, x, y, z, w, h, d, r = 0) {
  const geom = r ? new T.RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d);
  return add(g, new T.Mesh(geom, finish(c)), x, y, z);
}
function drum(g, c, x, y, z, r, h, front = false) {
  const part = add(g, new T.Mesh(new T.CylinderGeometry(r, r, h, 32), finish(c)), x, y, z);
  if (front) part.rotation.x = Math.PI / 2;
  return part;
}
function wire(g, c, points, width = 0.035) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return add(g, new T.Mesh(new T.TubeGeometry(curve, 32, width, 7, false), finish(c)));
}
// Combine fixed pieces by material while preserving individual movable assemblies.
function bake(g) {
  const sets = new Map();
  for (const mesh of g.children.slice()) {
    if (!mesh.isMesh) continue;
    mesh.updateMatrix();
    const shape = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    shape.applyMatrix4(mesh.matrix);
    if (!sets.has(mesh.material)) sets.set(mesh.material, []);
    sets.get(mesh.material).push(shape);
    g.remove(mesh);
  }
  for (const [mat, list] of sets) {
    const mesh = add(g, new T.Mesh(T.mergeGeometries(list), mat));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    for (const shape of list) shape.dispose();
  }
}
function face(g, x, y, z, w, d, draw, vertical = false) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * 190);
  canvas.height = Math.round(d * 190);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / w, canvas.height / d);
  ctx.translate(w / 2, d / 2);
  draw(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({ map, roughness: 0.68, transparent: true, alphaTest: 0.15 });
  const surface = add(g, new T.Mesh(new T.PlaneGeometry(w, d), mat), x, y, z);
  if (!vertical) surface.rotation.x = -Math.PI / 2;
  return surface;
}
function print(ctx, msg, x, z, size, c = '#f6fbff', align = 'center') {
  ctx.fillStyle = c;
  ctx.font = 'bold ' + size * 100 + 'px monospace';
  ctx.save();
  ctx.translate(x, z);
  ctx.scale(0.01, 0.01);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(msg, 0, 0);
  ctx.restore();
}
function marks(g, w, d, esp) {
  face(g, 0, 0.006, 0, w - 0.15, d - 0.15, (ctx) => {
    const ink = esp ? '#969fae' : '#6ecae5';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.014;
    ctx.globalAlpha = 0.32;
    for (let i = 0; i < 42; i++) {
      const a = ((i % 21) - 10) * 0.225,
        s = i < 21 ? -1 : 1,
        h = d * 0.45 * s;
      ctx.beginPath();
      ctx.moveTo(a, h);
      ctx.lineTo(a, h * (0.73 - 0.16 * Math.sin(i * 0.76)));
      ctx.lineTo(a * 0.63, h * 0.46);
      ctx.lineTo(a * 0.63, s * 0.22);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 0.012;
    ctx.strokeStyle = '#d6ebf0';
    if (!esp) {
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const t = (i * Math.PI) / 60;
        ctx.lineTo(0.82 * Math.cos(t), -0.68 + 0.74 * Math.sin(t) * Math.cos(t));
      }
      ctx.lineWidth = 0.108;
      ctx.stroke();
      print(ctx, '−', -0.48, -0.68, 0.34);
      print(ctx, '+', 0.48, -0.68, 0.34);
      print(ctx, 'ARDUINO', 0, -0.01, 0.24);
      ctx.lineWidth = 0.025;
      ctx.strokeRect(1.13, -1.04, 1.02, 0.67);
      print(ctx, 'UNO', 1.64, -0.69, 0.44);
      print(ctx, 'DIGITAL (PWM ~)', 1.1, -1.72, 0.135);
      print(ctx, 'POWER', 0.54, 1.79, 0.14);
      print(ctx, 'ANALOG IN', 2.33, 1.79, 0.14);
      print(ctx, 'RESET', -2.86, -1.7, 0.115);
      print(ctx, 'ON', 2.67, -0.86, 0.115);
      print(ctx, 'L', -0.99, -1.14, 0.13);
      print(ctx, 'TX', -1.04, -0.52, 0.128);
      print(ctx, 'RX', -1.04, -0.29, 0.128);
      print(ctx, 'R3', -2.83, 1.3, 0.16);
      ctx.strokeRect(-0.61, 0.51, 3.74, 0.96);
    } else {
      print(ctx, 'ESP32  DEVKIT', -1.03, -0.86, 0.156);
      print(ctx, 'EN', -1.9, 0.48, 0.115);
      print(ctx, 'BOOT', -1.9, -0.48, 0.115);
    }
  });
}
function headers(g, start, z, n) {
  const pitch = 0.254;
  box(g, graphite, start + ((n - 1) * pitch) / 2, 0.43, z, n * pitch, 0.86, 0.265, 0.024);
  for (let i = 0; i < n; i++) {
    const x = start + pitch * i;
    box(g, 0x444953, x, 0.86, z, 0.184, 0.009, 0.184);
    box(g, 0x070910, x, 0.866, z, 0.128, 0.012, 0.128);
    box(g, gold, x, 0.874, z - 0.053, 0.09, 0.007, 0.016);
    box(g, steel, x, -0.23, z, 0.052, 0.22, 0.052);
  }
}
function pads(g, x, z, n, labels) {
  for (let i = 0; i < n; i++) {
    drum(g, gold, x + i * 0.254, 0.015, z, 0.082, 0.02);
    drum(g, 0x0d2434, x + i * 0.254, 0.028, z, 0.041, 0.018);
  }
  if (labels)
    face(g, x + (n - 1) * 0.127, 0.014, z - Math.sign(z) * 0.29, n * 0.254, 0.22, (ctx) => {
      labels.forEach((t, i) => print(ctx, t, (i - (n - 1) / 2) * 0.254, 0, 0.114));
    });
}
function chip(g, x, z, w, d, n, angle = 0) {
  const s = group(g, x, 0, z);
  s.rotation.y = angle;
  box(s, graphite, 0, 0.116, 0, w, 0.192, d, 0.029);
  for (let i = 0; i < n; i++)
    for (const side of [-1, 1]) {
      const a = (i - (n - 1) * 0.5) * (w / n);
      box(s, steel, a, 0.07, side * (d / 2 + 0.039), (w / n) * 0.52, 0.09, 0.145);
    }
  drum(s, 0x46505b, -w * 0.34, 0.216, -d * 0.28, 0.034, 0.012);
  bake(s);
}
function button(g, x, z, r = 0.48, color = 0xd43a3b) {
  box(g, graphite, x, 0.113, z, r, 0.225, r, 0.04);
  box(g, steel, x, 0.25, z, r * 0.97, 0.084, r * 0.97, 0.03);
  drum(g, color, x, 0.34, z, r * 0.31, 0.15);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) drum(g, plastic, x + r * s * 0.36, 0.3, z + r * t * 0.36, 0.032, 0.028);
}
function smd(g, x, z, c = 0xa67b48) {
  box(g, steel, x, 0.043, z, 0.223, 0.078, 0.098);
  box(g, c, x, 0.055, z, 0.14, 0.077, 0.105);
}
function usb(g, esp) {
  const x = esp ? -2.43 : -2.99,
    z = esp ? 0 : -0.83,
    w = esp ? 0.64 : 1.49,
    h = esp ? 0.31 : 1.1,
    d = esp ? 0.82 : 1.18;
  box(g, steel, x, h / 2, z, w, h, d, 0.063);
  box(g, 0x434f5b, x - w / 2, h / 2, z, 0.04, h * 0.87, d * 0.89, 0.04);
  box(g, 0x10151a, x - w / 2 - 0.02, h / 2, z, 0.03, h * 0.77, d * 0.8, 0.026);
  box(g, esp ? graphite : white, x - w / 2 - 0.04, h / 2, z, 0.038, h * 0.35, d * 0.52, 0.018);
  for (const t of [-1, 1]) box(g, 0x5b646d, x, h, z + t * d * 0.25, w * 0.34, 0.012, 0.053);
}
function createBoard(esp = false) {
  const root = new T.Group(),
    base = group(root),
    elements = [];
  const w = esp ? 5.26 : 6.86,
    d = esp ? 2.78 : 5.34;
  const part = () => {
    const item = group(root);
    elements.push(item);
    return item;
  };
  box(base, esp ? 0x18202a : blue, 0, -0.084, 0, w, 0.168, d, 0.066);
  marks(base, w, d, esp);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const a = x * (w / 2 - 0.255),
        b = z * (d / 2 - (esp ? 0.5 : 0.66));
      drum(base, steel, a, 0.009, b, 0.16, 0.026);
      drum(base, 0x101820, a, 0.024, b, 0.115, 0.016);
    }
  if (!esp) {
    const ports = [
      [-1.45, -2.37, 10, ['SCL', 'SDA', 'REF', 'GND', '13', '12', '11', '10', '9', '8']],
      [1.24, -2.37, 8, ['7', '6', '5', '4', '3', '2', 'TX', 'RX']],
      [-0.32, 2.35, 8, ['IO', 'RST', '3V', '5V', 'G', 'G', 'VIN', '+']],
      [1.75, 2.35, 6, ['A0', 'A1', 'A2', 'A3', 'A4', 'A5']],
    ];
    const rails = part();
    for (const [x, z, n, labels] of ports) {
      pads(base, x, z, n, labels);
      headers(rails, x, z, n);
    }
    const processor = part();
    box(processor, plastic, 1.25, 0.18, 0.98, 3.58, 0.31, 0.89, 0.032);
    box(processor, 0x171921, 1.25, 0.461, 0.98, 3.51, 0.32, 0.7, 0.048);
    face(processor, 1.25, 0.626, 0.98, 3.35, 0.56, (c) => {
      print(c, 'ATMEGA328P–PU', 0, 0, 0.193, '#959ba4');
    });
    drum(processor, 0x434750, -0.26, 0.622, 0.81, 0.073, 0.016);
    for (let i = 0; i < 14; i++)
      for (const side of [-1, 1]) {
        const x = 1.25 + (i - 6.5) * 0.254,
          z = 0.98 + side * 0.372;
        drum(base, gold, x, 0.024, z, 0.071, 0.028);
        box(processor, steel, x, 0.32, z, 0.098, 0.27, 0.114);
      }
    usb(part(), false);
    const power = part();
    box(power, graphite, -2.88, 0.49, 1.82, 1.29, 0.97, 0.89, 0.05);
    const socket = group(power, -3.49, 0.52, 1.82);
    socket.rotation.z = Math.PI / 2;
    drum(socket, plastic, 0, 0, 0, 0.447, 0.36);
    drum(socket, 0x060709, 0, 0.182, 0, 0.305, 0.025);
    drum(socket, steel, 0, 0.214, 0, 0.092, 0.082);
    bake(socket);
    button(part(), -2.62, -2.21, 0.596);
    for (const x of [-1.81, -1.15]) {
      drum(base, graphite, x, 0.351, 1.86, 0.298, 0.702);
      drum(base, steel, x, 0.712, 1.86, 0.295, 0.038);
      box(base, plastic, x, 0.738, 1.86, 0.077, 0.012, 0.53);
    }
    chip(base, -1.73, -0.8, 0.59, 0.59, 7, 0.785);
    chip(base, -0.55, 0.26, 0.57, 0.28, 5);
    chip(base, -2.33, 0.79, 0.48, 0.64, 3);
    box(base, steel, -1.31, 0.17, 0.85, 0.67, 0.23, 0.28, 0.11);
    for (const [x, z] of [
      [-1.95, -1.73],
      [2.71, 0.04],
    ]) {
      box(base, graphite, x, 0.164, z, 0.54, 0.3, 0.71, 0.025);
      for (let i = -1; i <= 1; i++)
        for (const t of [-1, 1]) box(base, gold, x + t * 0.126, 0.44, z + i * 0.237, 0.054, 0.56, 0.054);
    }
    for (let j = 0; j < 6; j++)
      for (const z of [-1.42, -1.24, 0.29]) smd(base, 0.42 + j * 0.36, z, j % 2 ? graphite : 0xceb086);
    for (let i = 0; i < 6; i++) smd(base, -2.03 + i * 0.295, -0.045);
    for (const x of [-1.29, 2.68]) for (const z of [-1.12, -0.54, -0.31]) smd(base, x, z, 0xeac75a);
  } else {
    const mod = part();
    box(mod, 0x14212b, 1.22, 0.12, 0, 2.66, 0.216, 1.81, 0.045);
    box(mod, steel, 0.89, 0.34, 0, 1.93, 0.28, 1.66, 0.083);
    face(mod, 0.89, 0.485, 0, 1.9, 1.64, (c) => {
      print(c, 'ESP32', 0, -0.26, 0.32, '#3a4852');
      print(c, 'WROOM-32', 0, 0.07, 0.17, '#34404a');
      print(c, '▥  ▥  ▥  ▥', 0, 0.47, 0.19, '#51616a');
    });
    for (let i = 0; i < 11; i++) box(mod, gold, 2.19, 0.239, -0.72 + i * 0.14, 0.38, 0.026, 0.048);
    for (let i = 0; i < 10; i++)
      box(mod, gold, 2.19 + 0.17 * (i % 2 ? 1 : -1), 0.239, -0.65 + i * 0.14, 0.045, 0.026, 0.16);
    for (let i = 0; i < 13; i++)
      for (const side of [-1, 1]) box(mod, gold, 0.062 + i * 0.14, 0.16, side * 0.9, 0.076, 0.11, 0.125);
    const rails = part();
    for (const side of [-1, 1]) {
      const z = side * 1.2;
      pads(base, -2.285, z, 19);
      box(rails, graphite, 0, 0.1, z, 4.84, 0.2, 0.252);
      for (let i = 0; i < 19; i++) box(rails, gold, -2.285 + 0.254 * i, 0.01, z, 0.065, 1.16, 0.065);
    }
    usb(part(), true);
    const keys = part();
    for (const z of [-0.78, 0.78]) button(keys, -1.74, z, 0.41, graphite);
    const reg = part();
    box(reg, steel, -0.69, 0.073, 0.57, 0.805, 0.125, 0.44);
    box(reg, graphite, -0.69, 0.165, 0.57, 0.62, 0.217, 0.431, 0.02);
    for (let i = 0; i < 3; i++) box(reg, steel, -0.91 + i * 0.22, 0.086, 0.26, 0.106, 0.118, 0.28);
    chip(base, -1.44, 0, 0.53, 0.52, 8, 0.785);
    for (let i = 0; i < 4; i++)
      for (const z of [-0.48, -0.27, 0.915]) smd(base, -1.17 + i * 0.278, z, i % 2 ? graphite : 0xdfb974);
  }
  bake(base);
  elements.forEach(bake);
  return { root, elements };
}
function light(g, x, y, z, size = 0.085) {
  const material = new T.MeshBasicMaterial({ color: 0x788480 });
  drum(g, material, x, y, z, size, 0.076);
  return (on, c = 0x53ff99) => material.color.setHex(on ? c : 0x788480);
}
function sonar(g) {
  box(g, 0x1655ac, 0, 0, 0, 2.1, 1.01, 0.09, 0.04);
  for (const x of [-0.543, 0.543]) {
    drum(g, steel, x, 0.031, 0.304, 0.407, 0.54, true);
    drum(g, graphite, x, 0.031, 0.589, 0.35, 0.04, true);
    drum(g, 0x657887, x, 0.031, 0.615, 0.281, 0.02, true);
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        if (i * i + j * j < 10) drum(g, graphite, x + 0.08 * i, 0.031 + 0.08 * j, 0.629, 0.029, 0.02, true);
  }
  face(g, 0, 0, 0.058, 2, 1, (c) => print(c, 'HC–SR04', 0, -0.43, 0.101), true);
  for (let i = 0; i < 4; i++) box(g, gold, -0.19 + i * 0.126, -0.536, 0, 0.037, 0.24, 0.037);
}
function servo(g) {
  box(g, 0x1558af, 0, 0, 0, 1.31, 1.13, 0.79, 0.08);
  box(g, 0x2a73c8, 0, 0.28, 0, 1.64, 0.11, 0.82, 0.03);
  face(
    g,
    0,
    -0.096,
    0.401,
    1.21,
    0.65,
    (c) => {
      c.fillStyle = '#172333';
      c.fillRect(-0.57, -0.26, 1.14, 0.52);
      print(c, 'SERVO', 0, 0, 0.21, '#e6c060');
    },
    true,
  );
  drum(g, white, 0, 0.69, 0, 0.228, 0.26);
}
function assembly(id) {
  const root = new T.Group(),
    base = group(root),
    elements = [];
  function part(x, y, z) {
    const p = group(root, x, y, z);
    elements.push(p);
    return p;
  }
  const board = createBoard().root;
  const isBin = id === 'bin',
    isRadar = id === 'radar';
  const surface = 0x495968;
  box(base, 0x202a34, 0, -0.24, 0, 7.8, 0.45, 4.89, 0.19);
  box(base, surface, 0, -0.036, 0, 7.69, 0.095, 4.8, 0.045);
  for (const x of [-3.55, 3.55])
    for (const z of [-2.06, 2.06]) {
      drum(base, steel, x, 0.025, z, 0.126, 0.064);
      box(base, graphite, x, 0.062, z, 0.154, 0.01, 0.027);
    }
  const uno = part(-1.945, 0.226, 0.55);
  uno.add(board);
  board.scale.setScalar(0.47);
  let update;
  const cable = part(0, 0, 0);
  for (let i = 0; i < 3; i++) {
    const p = 0.21 * i;
    wire(
      cable,
      [0xff765e, 0xf2c75c, 0x1d2c39][i],
      [
        [-1.2 - p, 0.58, -0.559],
        [-1.3 - p, 1.16 + i * 0.071, -1.17],
        [-0.45, 0.8 + i * 0.076, -1.61],
        [0.32, 0.35, -1.3 + p],
        isBin ? [1.59, 0.32, -0.42 + p] : isRadar ? [1.48, 0.32, 0.2 + p] : [2.18, 0.27, -1 + p],
      ],
      0.049,
    );
    box(cable, graphite, -1.2 - p, 0.64, -0.559, 0.114, 0.28, 0.117);
  }
  if (isBin) {
    const x = 1.75;
    // Open container and hinge. The lid pivots around the rear edge.
    for (const s of [-1, 1]) {
      box(base, 0x99aaba, x + s * 1.32, 1.63, 0.07, 0.17, 3.24, 2.85, 0.069);
      box(base, 0xb9c8d2, x, 1.63, 0.07 + s * 1.35, 2.72, 3.24, 0.175, 0.07);
    }
    box(base, plastic, x, 1.32, 0, 2.5, 2.5, 2.5);
    const detector = part(x, 2.5, 1.58);
    sonar(detector);
    const motor = part(0.38, 2.64, -0.78);
    servo(motor);
    motor.rotation.y = -Math.PI / 2;
    const lid = part(x, 3.32, -1.36);
    box(lid, 0x22ae98, 0, 0.048, 1.45, 3.06, 0.29, 3.01, 0.11);
    box(lid, 0x128675, 0, 0.22, 1.44, 2.75, 0.082, 2.69, 0.05);
    const pin = drum(lid, graphite, 0, 0.08, 0, 0.132, 3.26);
    pin.rotation.z = Math.PI / 2;
    update = (v) => {
      lid.rotation.x = v < 22 ? -1.23 : 0;
    };
  } else if (isRadar) {
    const motor = part(1.65, 0.63, 0.47);
    servo(motor);
    const scanner = part(1.65, 1.52, 0.47);
    drum(scanner, graphite, 0, -0.05, 0, 0.87, 0.212);
    const detector = group(scanner, 0, 0.589, 0.028);
    sonar(detector);
    bake(detector);
    const screen = part(1.32, 1.33, -1.706);
    box(screen, graphite, 0, 0, 0, 3.58, 2.11, 0.2, 0.09);
    box(screen, 0x11342f, 0, 0, 0.119, 3.35, 1.85, 0.047, 0.032);
    box(screen, plastic, 0, -1.11, 0, 0.71, 0.57, 0.17);
    const display = face(screen, 0, 0, 0.149, 3.31, 1.79, () => {}, true).material.map;
    const ctx = display.image.getContext('2d');
    update = (v) => {
      const a = ((v - 90) * Math.PI) / 180;
      scanner.rotation.y = a;
      ctx.fillStyle = '#09221f';
      ctx.fillRect(-1.68, -0.91, 3.36, 1.82);
      ctx.strokeStyle = '#298e73';
      ctx.lineWidth = 0.012;
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(0, 0.74, i * 0.38, Math.PI, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.strokeStyle = '#65ffc6';
      ctx.lineWidth = 0.026;
      ctx.beginPath();
      ctx.moveTo(0, 0.74);
      ctx.lineTo(Math.sin(a) * 1.51, 0.74 - Math.cos(a) * 1.51);
      ctx.stroke();
      ctx.fillStyle = '#ffbb54';
      ctx.beginPath();
      ctx.arc(0.55, -0.18, 0.078, 0, 2 * Math.PI);
      ctx.fill();
      print(ctx, v + '°', -1.32, -0.68, 0.19, '#baffed');
      display.needsUpdate = true;
    };
  } else {
    const sensor = part(1.43, 0.5, 1.44);
    box(sensor, 0x1655ac, 0, 0, 0, 2.3, 0.83, 0.11, 0.03);
    box(sensor, graphite, -0.35, 0.07, 0.086, 0.46, 0.29, 0.128);
    box(sensor, 0x2f7ccc, 0.48, 0, 0.208, 0.51, 0.49, 0.38);
    drum(sensor, steel, 0.48, 0.08, 0.413, 0.159, 0.07, true);
    drum(sensor, graphite, -0.93, 0, 0.192, 0.126, 0.26, true);
    for (let i = 0; i < 3; i++) box(sensor, gold, 0.825 + i * 0.124, -0.33, 0, 0.045, 0.29, 0.054);
    const alarm = part(2.46, 0.24, -0.79);
    drum(alarm, graphite, 0, 0.47, 0, 0.767, 1.29);
    drum(alarm, 0x353a46, 0, 1.103, 0, 0.683, 0.065);
    drum(alarm, 0x050607, 0, 1.145, 0, 0.212, 0.034);
    face(alarm, 0, 1.146, 0, 1.12, 1.12, (c) => print(c, '+', 0, 0.413, 0.25));
    const beacon = part(0.59, 0, -0.24);
    drum(beacon, graphite, 0, 0.205, 0, 0.49, 0.39);
    drum(beacon, steel, 0, 0.438, 0, 0.44, 0.087);
    const lamp = new T.MeshBasicMaterial({ color: 0x9a2933 });
    drum(beacon, lamp, 0, 0.93, 0, 0.399, 0.91);
    drum(beacon, plastic, 0, 1.43, 0, 0.417, 0.11);
    update = (v) => lamp.color.setHex(v >= 60 ? 0xff3525 : 0x742333);
  }
  bake(base);
  elements.forEach(bake);
  return { root, elements, update };
}

export function createModel(id) {
  if (id !== 'uno' && id !== 'esp32') return assembly(id);
  const model = createBoard(id === 'esp32');
  const led = id === 'uno' ? light(model.root, 2.65, 0.119, -1.13) : light(model.root, -0.31, 0.112, -0.49);
  model.update = (v) => led(v === 1);
  return model;
}

export function disposeModel(model) {
  model.root.traverse((item) => {
    if (!item.isMesh) return;
    item.geometry.dispose();
    if (materialCache.get(item.material.color.getHex()) !== item.material) {
      item.material.map?.dispose();
      item.material.dispose();
    }
  });
}
