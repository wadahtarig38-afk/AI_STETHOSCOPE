// Builds every physical part as its own THREE.Group with its own geometry and materials.
// Units: 1 unit is roughly 10 mm (illustrative proportions, not manufacturing dimensions).
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// A new material on every call, so highlighting one part never affects another.
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1, ...o });
const rubber = () => mat(0x151619, { roughness: 0.62 });
const plastic = () => mat(0x202329, { roughness: 0.42, metalness: 0.2 });
const steel = () => mat(0xd4d8de, { roughness: 0.22, metalness: 1 });
const gold = () => mat(0xd6ab45, { roughness: 0.3, metalness: 1 });
const chip = () => mat(0x111214, { roughness: 0.35 });

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const box = (g, w, h, d, m, x, y, z) => mesh(g, new THREE.BoxGeometry(w, h, d), m, x, y, z);
// Cylinder whose axis points along Z (toward the viewer).
function disc(g, rTop, rBottom, h, m, x, y, z) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, h, 48);
  geo.rotateX(Math.PI / 2);
  return mesh(g, geo, m, x, y, z);
}
const torus = (g, r, t, m, x, y, z) => mesh(g, new THREE.TorusGeometry(r, t, 16, 64), m, x, y, z);
const tube = (g, pts, r, m, seg = 64) =>
  mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 16, false), m);
// Surface of revolution around Z. profile = [[radius, z], ...]
function lathe(g, profile, m) {
  const geo = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), 56);
  geo.rotateX(Math.PI / 2);
  m.side = THREE.DoubleSide;
  return mesh(g, geo, m);
}

function roundedRect(path, w, h, r, cx = 0, cy = 0) {
  const x = cx - w / 2, y = cy - h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}
function plate(g, w, h, r, depth, holes, m, z) {
  const shape = roundedRect(new THREE.Shape(), w, h, r);
  shape.holes.push(...holes);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 });
  return mesh(g, geo, m, 0, 0, z);
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function silk(g, text, w, h, x, y, z) {
  const map = canvasTexture(256, 64, (c) => {
    c.fillStyle = '#eef6ff'; c.font = 'bold 34px sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 128, 32);
  });
  mesh(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true }), x, y, z);
}

function drawScreen(c, w, h) {
  c.fillStyle = '#02060c'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#47e06a'; c.lineWidth = 3; c.strokeRect(180, 16, 44, 22);
  c.fillStyle = '#47e06a'; c.fillRect(184, 20, 34, 14);
  c.fillStyle = '#ff6b7d';
  c.beginPath(); c.moveTo(128, 130);
  c.bezierCurveTo(60, 85, 80, 40, 128, 75);
  c.bezierCurveTo(176, 40, 196, 85, 128, 130); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center';
  c.font = 'bold 82px sans-serif'; c.fillText('72', 128, 220);
  c.font = '30px sans-serif'; c.fillText('bpm', 128, 258);
  c.strokeStyle = '#27c8ff'; c.lineWidth = 4; c.beginPath();
  for (let x = 14; x < 242; x++) {
    const p = (x % 76) / 76;
    const a = Math.exp(-((p - 0.25) ** 2) / 0.004) * 42 + Math.exp(-((p - 0.65) ** 2) / 0.002) * 28;
    c.lineTo(x, 335 + Math.sin(x * 0.55) * a);
  }
  c.stroke();
  c.fillStyle = '#7f93ad'; c.font = '17px sans-serif'; c.fillText('SIMULATED DATA', 128, 398);
}

function board(g, w, h, color, label) {
  plate(g, w, h, 0.12, 0.12, [], mat(color, { roughness: 0.5 }), -0.06);
  const pad = gold();
  for (let y = -h / 2 + 0.2; y <= h / 2 - 0.2; y += 0.28)
    for (const x of [-w / 2 + 0.11, w / 2 - 0.11]) disc(g, 0.065, 0.065, 0.15, pad, x, y, 0);
  if (label) silk(g, label, Math.min(w - 0.3, 1.6), 0.36, 0, -h / 2 + 0.22, 0.07);
}
function smd(g, list) {
  const body = mat(0x9c7b50), end = steel();
  list.forEach(([x, y]) => {
    box(g, 0.2, 0.1, 0.08, body, x, y, 0.1);
    box(g, 0.05, 0.11, 0.09, end, x - 0.11, y, 0.1);
    box(g, 0.05, 0.11, 0.09, end, x + 0.11, y, 0.1);
  });
}
function ic(g, w, h, x, y, legs = 4) {
  box(g, w, h, 0.14, chip(), x, y, 0.13);
  const leg = steel();
  for (let i = 0; i < legs; i++) {
    const ly = y - h / 2 + (h / legs) * (i + 0.5);
    box(g, 0.14, 0.06, 0.04, leg, x - w / 2 - 0.07, ly, 0.09);
    box(g, 0.14, 0.06, 0.04, leg, x + w / 2 + 0.07, ly, 0.09);
  }
}

export function buildComponents() {
  const parts = [];
  // part() places a group at the part's centre so it can rotate about itself.
  function part(id, name, category, position, explode, build, extra = {}) {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(...position);
    build(g);
    parts.push({ id, name, category, object: g, explode: V(...explode), ...extra });
    return g;
  }

  // ---------- Acoustic head (axis = Z; patient side faces -Z) ----------
  const CY = -10;
  part('chest_cover', 'Chestpiece Cover', 'acoustic', [0, CY, 0.8], [0, -3, 7], (g) => {
    disc(g, 1.45, 1.55, 0.3, steel(), 0, 0, 0);
    torus(g, 1.3, 0.09, steel(), 0, 0, 0.16);
    disc(g, 1.15, 1.15, 0.05, mat(0xb9bfc8, { metalness: 1, roughness: 0.38 }), 0, 0, 0.17);
  });
  part('microphone', 'MEMS / Electret Microphone', 'acoustic', [0, CY, 0.3], [0, -3, 4.6], (g) => {
    disc(g, 0.5, 0.5, 0.4, steel(), 0, 0, 0);
    disc(g, 0.4, 0.4, 0.04, mat(0x2b2b2e, { roughness: 0.95 }), 0, 0, -0.22);
    disc(g, 0.43, 0.43, 0.05, mat(0x1d6b45), 0, 0, 0.22);
    disc(g, 0.07, 0.07, 0.12, gold(), -0.18, 0, 0.27);
    disc(g, 0.07, 0.07, 0.12, gold(), 0.18, 0, 0.27);
  });
  part('chest_base', 'Chestpiece Base', 'acoustic', [0, CY, 0], [0, -3, 0], (g) => {
    lathe(g, [[1.95, -0.65], [2.1, -0.5], [2.1, -0.15], [1.65, 0], [1.55, 0.65], [1.3, 0.65], [1.3, 0.05], [1.75, -0.2], [1.75, -0.65], [1.95, -0.65]], steel());
    tube(g, [V(0, 1.5, 0.1), V(0, 2.2, 0.05), V(0, 2.65, 0)], 0.34, steel(), 24);
  });
  part('chamber', 'Internal Acoustic Chamber', 'acoustic', [0, CY, -0.35], [0, -3, -2.6], (g) => {
    lathe(g, [[1.7, -0.35], [1.25, -0.05], [0.55, 0.3], [0.52, 0.45]], mat(0x58c9e8, { metalness: 0.5, roughness: 0.3, transparent: true, opacity: 0.6 }));
  });
  part('led_ring', 'Blue Accent Ring', 'housing', [0, CY, -0.45], [0, -3, -4.2], (g) => {
    torus(g, 2.12, 0.075, mat(0x2b9dff, { emissive: 0x0b5fd0, emissiveIntensity: 0.9 }), 0, 0, 0);
  });
  part('diaphragm', 'Soft Contact Diaphragm', 'acoustic', [0, CY, -0.86], [0, -3, -5.8], (g) => {
    disc(g, 1.92, 1.92, 0.05, mat(0xdfe6ea, { transparent: true, opacity: 0.82, roughness: 0.35 }), 0, 0, 0);
    torus(g, 1.6, 0.025, mat(0xb8c2ca), 0, 0, -0.04);
  });
  part('diaphragm_rim', 'Diaphragm Retaining Rim', 'housing', [0, CY, -0.82], [0, -3, -7.6], (g) => {
    torus(g, 2.08, 0.23, rubber(), 0, 0, 0);
  });

  // ---------- Tubing ----------
  part('tube_chest', 'Flexible Tube (chestpiece side)', 'tubing', [0, -6.7, 0], [3.2, -1.6, 0], (g) => {
    tube(g, [V(0, 0.8, 0), V(0, 0, 0.05), V(0, -0.8, 0)], 0.46, rubber(), 24);
  });
  part('tube_main', 'Flexible Rubber Tube (ear side)', 'tubing', [0, 0, 0], [-4.5, 2.5, 0], (g) => {
    tube(g, [V(0, 5.9), V(0, 7.4), V(-1.4, 8.7), V(-2.9, 7.6), V(-3.5, 4.4), V(-4.7, 2.9), V(-6.1, 3.8), V(-6.5, 5.9)], 0.46, rubber(), 140);
  });
  part('y_connector', 'Y Connector', 'tubing', [-6.5, 6.8, 0], [-4.5, 4.4, 0], (g) => {
    tube(g, [V(0, -0.95), V(0, 0)], 0.54, rubber(), 8);
    tube(g, [V(0, -0.1), V(-0.3, 0.6), V(-0.85, 1.45)], 0.42, rubber(), 24);
    tube(g, [V(0, -0.1), V(0.3, 0.6), V(0.85, 1.45)], 0.42, rubber(), 24);
    mesh(g, new THREE.SphereGeometry(0.6, 24, 16), rubber(), 0, 0, 0);
  });
  for (const [side, s, label] of [['left', -1, 'Left'], ['right', 1, 'Right']]) {
    part(`ear_tube_${side}`, `Ear Tube (${label})`, 'tubing', [-6.5, 11.4, 0], [-4.5 + s * 1.8, 6.2, 0], (g) => {
      tube(g, [V(s * 0.85, -3.2), V(s * 1.75, -1.6), V(s * 2.3, 0.8), V(s * 1.8, 2.6, 0.2), V(s * 0.85, 3.4, 0.5)], 0.22, steel(), 80);
    });
    const tip = part(`ear_tip_${side}`, `Silicone Ear Tip (${label})`, 'tubing', [-6.5 + s * 0.68, 14.94, 0.55], [-4.5 + s * 1.3, 8.2, 0], (g) => {
      const geo = new THREE.LatheGeometry([[0.2, -0.45], [0.32, -0.4], [0.3, -0.05], [0.56, 0.02], [0.52, 0.3], [0.3, 0.48], [0.12, 0.5]].map(([r, y]) => new THREE.Vector2(r, y)), 40);
      const m = rubber(); m.side = THREE.DoubleSide;
      mesh(g, geo, m);
    });
    tip.rotation.z = -s * 1.0;
  }

  // ---------- Electronics pod housing ----------
  part('front_cover', 'Front Cover', 'housing', [0, 0, 0.7], [0, 0, 8], (g) => {
    plate(g, 3.9, 10.4, 1.7, 1.0, [roundedRect(new THREE.Path(), 3.55, 10.05, 1.55)], plastic(), -0.7);
    plate(g, 3.9, 10.4, 1.7, 0.2, [
      roundedRect(new THREE.Path(), 2.55, 4.3, 0.3, 0, 1.35),
      new THREE.Path().absarc(0, -2.4, 0.76, 0, Math.PI * 2, true),
    ], plastic(), 0.3);
  });
  part('back_cover', 'Back Cover', 'housing', [0, 0, -0.7], [0, 0, -8], (g) => {
    plate(g, 3.9, 10.4, 1.7, 1.0, [roundedRect(new THREE.Path(), 3.55, 10.05, 1.55)], plastic(), -0.3);
    plate(g, 3.9, 10.4, 1.7, 0.2, [], plastic(), -0.5);
  });
  part('coupler_top', 'Upper Tube Coupler', 'housing', [0, 5.55, 0], [0, 1.8, 0], (g) => {
    mesh(g, new THREE.CylinderGeometry(0.5, 0.75, 0.75, 32), rubber());
  });
  part('coupler_bottom', 'Lower Tube Coupler', 'housing', [0, -5.55, 0], [0, -1.8, 0], (g) => {
    mesh(g, new THREE.CylinderGeometry(0.75, 0.5, 0.75, 32), rubber());
  });

  // ---------- Display and controls ----------
  part('oled', 'OLED Display', 'display', [0, 1.35, 0.78], [0, 0.6, 5.6], (g) => {
    board(g, 2.85, 4.75, 0x1554a8);
    box(g, 2.6, 4.4, 0.1, mat(0x05070a, { roughness: 0.15, metalness: 0.5 }), 0, 0, 0.11);
    const map = canvasTexture(256, 420, drawScreen);
    mesh(g, new THREE.PlaneGeometry(2.42, 3.97), new THREE.MeshBasicMaterial({ map }), 0, 0, 0.17);
  });
  part('button_cap', 'Control Button (Power / Menu)', 'electronics', [0, -2.4, 1.22], [0, -0.4, 9.2], (g) => {
    disc(g, 0.66, 0.68, 0.24, plastic(), 0, 0, 0);
    torus(g, 0.57, 0.055, mat(0x35c8ff, { emissive: 0x1180c0 }), 0, 0, 0.13);
    const m = mat(0x9fe6ff, { emissive: 0x2f9ccc });
    mesh(g, new THREE.TorusGeometry(0.24, 0.035, 8, 40, Math.PI * 1.55), m, 0, 0, 0.14).rotation.z = Math.PI * 0.73;
    box(g, 0.07, 0.3, 0.04, m, 0, 0.2, 0.14);
  });
  part('tact_switch', 'Tactile Switch', 'electronics', [0, -2.4, 0.66], [0, -0.4, 6.8], (g) => {
    box(g, 0.75, 0.75, 0.22, steel(), 0, 0, 0);
    disc(g, 0.22, 0.22, 0.2, chip(), 0, 0, 0.2);
    for (const x of [-0.45, 0.45]) for (const y of [-0.25, 0.25]) box(g, 0.2, 0.07, 0.05, gold(), x, y, -0.08);
  });

  // ---------- Processing and analog boards ----------
  part('esp32', 'ESP32-S3 Board (N16R8)', 'processing', [0, 1.2, -0.05], [0, 0.4, 2.2], (g) => {
    board(g, 2.6, 5.6, 0x17202b, 'ESP32-S3');
    box(g, 1.8, 1.9, 0.22, steel(), 0, 1.25, 0.17);
    silk(g, 'WROOM-1 N16R8', 1.6, 0.4, 0, 1.25, 0.29);
    const tr = gold();
    for (let i = 0; i < 6; i++) box(g, 0.08, 0.42, 0.02, tr, -0.75 + i * 0.3, 2.45, 0.07);
    box(g, 1.58, 0.08, 0.02, tr, 0, 2.67, 0.07);
    ic(g, 0.55, 0.55, -0.45, -0.35);
    ic(g, 0.4, 0.5, 0.55, -0.6, 3);
    box(g, 0.75, 0.55, 0.26, steel(), 0, -2.3, 0.18);
    for (const x of [-0.75, 0.75]) box(g, 0.34, 0.34, 0.18, chip(), x, -1.75, 0.14);
    smd(g, [[-0.6, 0.05], [-0.2, 0.05], [0.3, -0.1], [0.7, 0], [-0.7, -1.05], [0, -1.2], [0.6, -1.15]]);
  });
  part('max4466', 'MAX4466 Pre-Amplifier', 'processing', [-0.82, -2.3, 0], [-4.6, -1.2, 2.2], (g) => {
    board(g, 1.45, 1.35, 0x1457b0, 'MAX4466');
    ic(g, 0.36, 0.34, -0.1, 0.12, 3);
    disc(g, 0.2, 0.2, 0.2, mat(0x3f7fd6), 0.35, 0.3, 0.16);
    box(g, 0.24, 0.04, 0.02, gold(), 0.35, 0.3, 0.27);
    smd(g, [[-0.1, 0.48], [-0.1, -0.22], [0.35, -0.1]]);
  });
  part('tlv9062', 'TLV9062 Op-Amp', 'processing', [0.82, -2.3, 0], [4.6, -1.2, 2.2], (g) => {
    board(g, 1.45, 1.35, 0x0f6b4a, 'TLV9062');
    ic(g, 0.5, 0.6, 0, 0.14, 4);
    disc(g, 0.04, 0.04, 0.01, steel(), -0.14, 0.34, 0.21);
    smd(g, [[0, 0.56], [0, -0.26]]);
  });
  part('pcm1808', 'PCM1808 ADC', 'processing', [0, -3.75, 0], [0, -4.2, 2.6], (g) => {
    board(g, 2.1, 1.35, 0x1457b0, 'PCM1808');
    ic(g, 0.55, 0.7, 0, 0.14, 7);
    for (const x of [-0.6, 0.6]) disc(g, 0.17, 0.17, 0.3, steel(), x, 0.25, 0.2);
    smd(g, [[-0.55, -0.15], [0.55, -0.15], [0, 0.57]]);
  });

  // ---------- Power ----------
  part('battery', 'Li-Po Battery (3.7 V)', 'power', [0, 1.2, -0.62], [0, 0.4, -3.2], (g) => {
    plate(g, 2.8, 5.5, 0.35, 0.55, [], mat(0x2374d8, { metalness: 0.55, roughness: 0.32 }), -0.27);
    box(g, 2.6, 0.3, 0.58, mat(0xe0a822), 0, -2.6, 0);
    silk(g, 'Li-Po 3.7V', 2.2, 0.55, 0, 0, -0.29);
    g.children[g.children.length - 1].rotation.y = Math.PI;
  });
  part('tp4056', 'TP4056 Charging Module (USB-C)', 'power', [0.45, -3.4, -0.62], [0, -2.2, -4.8], (g) => {
    board(g, 2.0, 1.9, 0x1457b0, 'TP4056');
    ic(g, 0.5, 0.6, -0.3, 0.15, 4);
    box(g, 0.72, 0.92, 0.34, steel(), 0.82, 0.1, 0.23);
    box(g, 0.05, 0.7, 0.16, chip(), 1.19, 0.1, 0.23);
    box(g, 0.14, 0.09, 0.08, mat(0xff4040, { emissive: 0x801010 }), -0.55, 0.7, 0.11);
    box(g, 0.14, 0.09, 0.08, mat(0x40a0ff, { emissive: 0x104080 }), -0.25, 0.7, 0.11);
    smd(g, [[0.1, 0.55], [0.1, -0.35], [-0.6, -0.4]]);
  });
  part('usb_cable', 'USB-C Charging Cable', 'power', [6, -3.6, 0], [3.5, -2, 0], (g) => {
    tube(g, [V(-1, 0.3), V(-0.4, 1.4), V(1.2, 1.2), V(1.6, -0.2), V(0.6, -1.3), V(-0.9, -1)], 0.12, rubber(), 80);
    for (const [x, y] of [[-1.25, 0.05], [-1.3, -0.85]]) {
      box(g, 0.75, 0.42, 0.26, plastic(), x + 0.2, y + 0.1, 0);
      box(g, 0.34, 0.3, 0.12, steel(), x - 0.3, y + 0.1, 0);
    }
  });

  // ---------- Connectors ----------
  const jst = (pins) => (g) => {
    box(g, 0.22 * pins + 0.16, 0.34, 0.3, mat(0xeae6da), 0, 0, 0);
    for (let i = 0; i < pins; i++) box(g, 0.07, 0.18, 0.07, gold(), (i - (pins - 1) / 2) * 0.22, 0.24, 0);
  };
  part('jst_battery', 'Battery Connector (JST 2-pin)', 'wiring', [-0.95, -2.3, -0.62], [-4, -1.6, -4], jst(2));
  part('jst_mic', 'Microphone Connector (JST 2-pin)', 'wiring', [0, -4.75, 0.3], [0, -6, 2.6], jst(2));

  // ---------- Wires: each one is selectable and stays attached to both ends ----------
  const wire = (id, name, color, from, to, points, signal, r = 0.045) => {
    const pts = points.map((p) => V(...p));
    const centre = pts.reduce((a, p) => a.add(p), V()).multiplyScalar(1 / pts.length);
    const local = pts.map((p) => p.clone().sub(centre));
    part(id, name, 'wiring', centre.toArray(), [0, 0, 0], (g) => tube(g, local, r, mat(color, { roughness: 0.4 }), 64),
      { wire: { from, to, points: local, radius: r, signal } });
  };
  wire('w_mic', 'Shielded Microphone Cable', 0x8a8f99, 'microphone', 'jst_mic',
    [[0, -10, 0.55], [0.25, -9, 0.55], [0, -7.4, 0.05], [0, -5.9, 0], [0, -4.75, 0.3]], 'Raw microphone signal and ground', 0.09);
  wire('w_pre', 'Wire: Mic Connector to Pre-Amp', 0xe8e8e8, 'jst_mic', 'max4466',
    [[0, -4.75, 0.3], [-1.3, -4.3, 0.4], [-1.45, -3.2, 0.3], [-1.1, -2.6, 0.12]], 'Microphone-level analog signal');
  wire('w_amp', 'Wire: Pre-Amp to Op-Amp', 0xffa630, 'max4466', 'tlv9062',
    [[-0.5, -2.1, 0.12], [-0.2, -1.8, 0.35], [0.2, -1.8, 0.35], [0.5, -2.1, 0.12]], 'Amplified analog signal');
  wire('w_filt', 'Wire: Op-Amp to ADC', 0xffd23f, 'tlv9062', 'pcm1808',
    [[1.0, -2.6, 0.12], [1.3, -3.0, 0.4], [1.0, -3.6, 0.35], [0.7, -3.75, 0.12]], 'Filtered analog signal (AC coupled into ADC)');
  [['w_bck', 'BCK', 0x45d483, -0.6, 'I2S bit clock'], ['w_lrc', 'LRCK', 0x3fd0ff, -0.3, 'I2S left/right word clock'],
    ['w_dout', 'DOUT', 0xb980ff, 0.3, 'I2S serial audio data'], ['w_scki', 'SCKI', 0xff7ac0, 0.6, 'ADC system (master) clock']]
    .forEach(([id, sig, color, x, desc]) => wire(id, `Wire: I2S ${sig}`, color, 'pcm1808', 'esp32',
      [[x, -3.35, 0.12], [x * 1.15, -2.95, 0.3], [x * 1.3, -1.9, 0.38], [x * 1.5, -1.25, 0.12]], desc));
  wire('w_sda', 'Wire: OLED SDA', 0x33c4ff, 'esp32', 'oled',
    [[-1.15, 2.9, 0], [-1.65, 3.1, 0.35], [-1.4, 3.3, 0.72]], 'I2C serial data');
  wire('w_scl', 'Wire: OLED SCL', 0xf4e04d, 'esp32', 'oled',
    [[1.15, 2.9, 0], [1.65, 3.1, 0.35], [1.4, 3.3, 0.72]], 'I2C serial clock');
  wire('w_btn', 'Wire: Button Signal', 0x7de0a0, 'tact_switch', 'esp32',
    [[-0.4, -2.35, 0.6], [-1.35, -2.1, 0.5], [-1.45, -1.2, 0.2], [-1.15, -0.7, 0]], 'Digital button input (GPIO)');
  wire('w_batp', 'Wire: Battery Positive', 0xe5383b, 'battery', 'jst_battery',
    [[-0.3, -1.55, -0.62], [-0.55, -2.0, -0.4], [-0.84, -2.15, -0.62]], 'Battery +, 3.0 to 4.2 V', 0.065);
  wire('w_batn', 'Wire: Battery Negative', 0x101012, 'battery', 'jst_battery',
    [[0, -1.55, -0.62], [-0.6, -2.45, -0.3], [-1.06, -2.15, -0.62]], 'Battery ground', 0.065);
  wire('w_chg', 'Wire: Connector to Charger', 0xc92a2a, 'jst_battery', 'tp4056',
    [[-0.95, -2.5, -0.62], [-1.1, -3.3, -0.5], [-0.45, -3.6, -0.62]], 'Battery terminals (B+ / B-)', 0.065);
  wire('w_pwr', 'Wire: System Power', 0xff6b35, 'tp4056', 'esp32',
    [[0.9, -2.55, -0.62], [1.55, -2.0, -0.35], [1.5, -0.9, -0.05], [1.15, -0.4, 0]], 'Battery-derived supply to the board input', 0.065);

  return parts;
}
