import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { gsap } from 'gsap';

export const HOME = { target: [-2, 2, 0], position: [5, 6, 44] };

export function createScene(container) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 500);
  camera.position.set(...HOME.position);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.domElement.className = 'label-layer';
  container.appendChild(labels.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(8, 14, 18);
  const rim = new THREE.DirectionalLight(0x35c8ff, 1.4);
  rim.position.set(-14, 4, -12);
  scene.add(key, rim, new THREE.HemisphereLight(0xbfd9ff, 0x0a1630, 0.6));

  const grid = new THREE.GridHelper(80, 40, 0x1d4f7c, 0x122b4a);
  grid.position.y = -18;
  scene.add(grid);

  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.minDistance = 1.2;
  orbit.maxDistance = 140;
  orbit.target.set(...HOME.target);

  const gizmo = new TransformControls(camera, renderer.domElement);
  gizmo.setSize(0.8);
  scene.add(gizmo);
  gizmo.addEventListener('dragging-changed', (e) => { orbit.enabled = !e.value; });

  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    camera.aspect = w / h;
    // Widen the vertical field of view on tall (phone) screens so the model still fits.
    camera.fov = camera.aspect < 1 ? Math.min(75, 40 / Math.max(camera.aspect, 0.5)) : 40;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    labels.setSize(w, h);
  }
  new ResizeObserver(resize).observe(container);
  resize();

  function flyTo(position, target) {
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(orbit.target);
    const o = { duration: 0.9, ease: 'power2.inOut' };
    gsap.to(camera.position, { x: position[0], y: position[1], z: position[2], ...o });
    gsap.to(orbit.target, { x: target[0], y: target[1], z: target[2], ...o });
  }
  function view(direction) {
    const d = camera.position.distanceTo(orbit.target);
    const t = orbit.target.toArray();
    flyTo(t.map((v, i) => v + direction[i] * d), t);
  }
  function zoom(factor) {
    const offset = camera.position.clone().sub(orbit.target);
    offset.setLength(Math.min(orbit.maxDistance, Math.max(orbit.minDistance, offset.length() * factor)));
    const p = orbit.target.clone().add(offset);
    flyTo(p.toArray(), orbit.target.toArray());
  }
  function focus(object) {
    const box = new THREE.Box3().setFromObject(object);
    const centre = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    const dir = camera.position.clone().sub(orbit.target).normalize();
    const dist = Math.max(2.5, size * 1.5);
    flyTo(centre.clone().addScaledVector(dir, dist).toArray(), centre.toArray());
  }

  return { scene, camera, renderer, labels, orbit, gizmo, flyTo, view, zoom, focus };
}
