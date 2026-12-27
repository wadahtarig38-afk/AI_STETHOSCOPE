// Working-principle mode: moving signal pulses plus an illustrative waveform.
import * as THREE from 'three';
import { STAGES } from './information.js';

const PERIOD = 0.833; // seconds per beat (72 bpm)
const bump = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
const heart = (t) => {
  const p = ((t % PERIOD) + PERIOD) % PERIOD;
  return Math.sin(p * 330) * bump(p, 0.1, 0.035) + 0.65 * Math.sin(p * 430) * bump(p, 0.42, 0.028);
};

function buildPhone() {
  const g = new THREE.Group();
  g.position.set(10, 2, 0);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(4.2, 8.4, 0.4), new THREE.MeshStandardMaterial({ color: 0x0b0d12, metalness: 0.6, roughness: 0.3 })));
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#0a1a33'; x.fillRect(0, 0, 256, 512);
  x.fillStyle = '#fff'; x.font = 'bold 24px sans-serif'; x.textAlign = 'center';
  x.fillText('Heart Analysis', 128, 50);
  x.strokeStyle = '#27c8ff'; x.lineWidth = 2; x.beginPath();
  for (let i = 10; i < 246; i++) x.lineTo(i, 160 - heart(i / 110) * 60);
  x.stroke();
  x.fillStyle = '#146b45'; x.fillRect(20, 260, 216, 56);
  x.fillStyle = '#fff'; x.fillText('Normal Rhythm', 128, 296);
  x.fillText('Heart rate  72 bpm', 128, 372);
  x.font = '18px sans-serif'; x.fillStyle = '#9fb4d0'; x.fillText('SIMULATED DATA', 128, 470);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 7.6), new THREE.MeshBasicMaterial({ map }));
  screen.position.z = 0.22;
  g.add(screen);
  g.visible = false;
  return g;
}

export function createPrinciple(registry, world, panel) {
  const phone = buildPhone();
  const group = new THREE.Group();
  world.scene.add(phone, group);
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const list = panel.querySelector('#stageList');
  let active = false, playing = false, index = 0, curve = null, dots = [], line = null, stageStart = 0;
  let lit = [], saved = null;

  STAGES.forEach((s, i) => {
    const b = document.createElement('button');
    b.textContent = i + 1;
    b.title = s.title;
    b.addEventListener('click', () => { playing = false; show(i); });
    list.appendChild(b);
  });

  const centre = (id) => id === 'phone'
    ? phone.position.clone()
    : new THREE.Box3().setFromObject(registry.get(id).object).getCenter(new THREE.Vector3());

  function clear() {
    lit.forEach((id) => registry.tint(id, null));
    lit = [];
    group.children.slice().forEach((o) => { group.remove(o); o.geometry.dispose(); o.material.dispose(); });
    dots = []; line = null;
  }

  function buildPath() {
    const pts = STAGES[index].path.map(centre);
    pts.forEach((p) => { p.z += 0.5; });
    curve = new THREE.CatmullRomCurve3(pts);
    if (line) { group.remove(line); line.geometry.dispose(); line.material.dispose(); }
    line = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.05, 8, false),
      new THREE.MeshBasicMaterial({ color: 0x25d9ff, transparent: true, opacity: 0.55, depthTest: false }));
    group.add(line);
  }

  function show(i) {
    clear();
    index = i;
    const s = STAGES[i];
    s.parts.forEach((id) => { registry.tint(id, 0x0090ff); lit.push(id); });
    buildPath();
    for (let k = 0; k < 5; k++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 12), new THREE.MeshBasicMaterial({ color: 0x9ff2ff, depthTest: false }));
      group.add(d); dots.push(d);
    }
    phone.visible = i >= 9;
    panel.querySelector('#stageTitle').textContent = `${i + 1}. ${s.title}`;
    panel.querySelector('#stageText').textContent = s.text;
    [...list.children].forEach((b, k) => b.classList.toggle('on', k === i));
    panel.querySelector('#play').textContent = playing ? 'Pause' : 'Play all';
    stageStart = performance.now();
    if (i >= 9) world.flyTo([8, 4, 34], [4, 0, 0]);
    else if (i < 2) world.flyTo([14, -7, 16], [0, -8, 0]);
    else world.flyTo([10, 1, 19], [0, -0.5, 0]);
  }

  function drawWave(time) {
    const kind = STAGES[index].wave, w = canvas.width, h = canvas.height, mid = h / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = ctx.fillStyle = '#25d9ff';
    ctx.lineWidth = 2;
    ctx.font = '13px sans-serif';
    const tAt = (x) => time + (x / w) * 2.5;
    if (kind === 'ai') {
      [['Normal', 0.93], ['Abnormal', 0.07]].forEach(([n, v], k) => {
        ctx.fillText(`${n} ${Math.round(v * 100)}% (made up)`, 10, 24 + k * 42);
        ctx.fillRect(10, 32 + k * 42, (w - 20) * v, 10);
      });
    } else if (kind === 'sampled') {
      for (let x = 0; x < w; x += 4) ctx.fillRect(x, mid, 2, -heart(tAt(x)) * mid * 0.8 || 1);
    } else if (kind === 'ble') {
      for (let k = 0; k < 9; k++) ctx.fillRect(((k * 80 + time * 120) % (w + 60)) - 60, mid - 12, 44, 24);
    } else {
      const gain = kind === 'acoustic' ? 0.3 : 0.8;
      ctx.beginPath();
      for (let x = 0; x < w; x++) {
        const noise = kind === 'acoustic' || kind === 'amplified' ? Math.sin(tAt(x) * 911) * 0.06 : 0;
        ctx.lineTo(x, mid - (heart(tAt(x)) + noise) * mid * gain);
      }
      ctx.stroke();
      if (kind === 's1s2' || kind === 'rate') {
        ctx.fillStyle = '#ffd23f';
        for (let beat = Math.floor(time / PERIOD); beat < (time + 2.5) / PERIOD; beat++) {
          const x1 = ((beat * PERIOD + 0.1 - time) / 2.5) * w;
          const x2 = ((beat * PERIOD + 0.42 - time) / 2.5) * w;
          ctx.fillText(kind === 'rate' ? '| 0.833 s' : 'S1', x1, 13);
          if (kind === 's1s2') ctx.fillText('S2', x2, 13);
        }
      }
    }
  }

  panel.querySelector('#prev').addEventListener('click', () => { playing = false; show((index + STAGES.length - 1) % STAGES.length); });
  panel.querySelector('#next').addEventListener('click', () => { playing = false; show((index + 1) % STAGES.length); });
  panel.querySelector('#play').addEventListener('click', () => {
    playing = !playing;
    panel.querySelector('#play').textContent = playing ? 'Pause' : 'Play all';
    stageStart = performance.now();
  });

  return {
    get active() { return active; },
    enter() {
      if (active) return;
      active = true;
      panel.hidden = false;
      saved = new Map(registry.all().map((p) => [p.id, p.object.visible]));
      registry.setMany(() => true, true);
      registry.setMany((p) => p.id === 'front_cover' || p.id === 'back_cover', false);
      registry.select(null);
      playing = true;
      show(0);
    },
    exit() {
      if (!active) return;
      active = false; playing = false;
      clear();
      phone.visible = false;
      panel.hidden = true;
      saved.forEach((v, id) => { registry.get(id).object.visible = v; });
      registry.emit();
    },
    update(ms) {
      if (!active) return;
      const t = ms / 1000;
      if (playing && ms - stageStart > 6000) show((index + 1) % STAGES.length);
      buildPathIfMoved();
      dots.forEach((d, k) => d.position.copy(curve.getPoint((t * 0.4 + k / dots.length) % 1)));
      drawWave(t);
    },
  };

  // Keep the signal path on the components if the assembly is exploded or a part is moved.
  function buildPathIfMoved() {
    const key = STAGES[index].path.map((id) => centre(id).toArray().map((n) => n.toFixed(1))).join();
    if (key !== line.userData.key) { buildPath(); line.userData.key = key; }
  }
}
