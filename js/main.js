import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createScene, HOME } from './scene.js';
import { buildComponents } from './components.js';
import { ComponentRegistry } from './componentRegistry.js';
import { createExplodedView } from './explodedView.js';
import { createInspection } from './inspection.js';
import { createPrinciple } from './animations.js';
import { createInteractions } from './interactions.js';

const $ = (s) => document.querySelector(s);
const world = createScene($('#viewport'));
const assembly = new THREE.Group();
world.scene.add(assembly);
const registry = new ComponentRegistry(assembly);
buildComponents().forEach((p) => registry.register(p));
registry.apply();

const labels = registry.all().filter((p) => !p.wire).map((p) => {
  const div = document.createElement('div');
  div.className = 'tag';
  div.textContent = p.name;
  const label = new CSS2DObject(div);
  label.visible = false;
  p.object.add(label);
  return { p, label };
});

const exploded = createExplodedView(registry, world, $('#slider'));
const inspection = createInspection(registry, world, exploded, $('#inspectBar'));
const principle = createPrinciple(registry, world, $('#principle'));
const ui = createInteractions(registry, world);
let labelsOn = true, panMode = false;

function leaveModes() {
  inspection.exit();
  principle.exit();
}
const selected = () => registry.get(registry.selectedId);

const actions = {
  explode: () => { leaveModes(); exploded.explode(); },
  assemble: () => { leaveModes(); registry.setMany(() => true, true); exploded.assemble(); },
  inspect: () => { if (inspection.active) inspection.exit(); else { principle.exit(); inspection.enter(); } },
  principle: () => { if (principle.active) principle.exit(); else { inspection.exit(); exploded.animate(0); principle.enter(); } },
  explorer: () => { $('#app').classList.toggle(window.innerWidth > 900 ? 'no-explorer' : 'show-explorer'); },
  showAll: () => registry.setMany(() => true, true),
  hideAll: () => { ui.choose(null); registry.setMany(() => true, false); },
  reset: () => world.flyTo(HOME.position, HOME.target),
  fullscreen: () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  },
  zoomIn: () => world.zoom(0.7),
  zoomOut: () => world.zoom(1.4),
  focus: () => world.focus(selected().object),
  front: () => world.view([0, 0, 1]),
  back: () => world.view([0, 0, -1]),
  top: () => world.view([0, 1, 0.001]),
  bottom: () => world.view([0, -1, 0.001]),
  spin: (b) => { world.orbit.autoRotate = !world.orbit.autoRotate; b.classList.toggle('on', world.orbit.autoRotate); },
  pan: (b) => {
    panMode = !panMode;
    world.orbit.mouseButtons.LEFT = panMode ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    world.orbit.touches.ONE = panMode ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    b.classList.toggle('on', panMode);
  },
  labels: (b) => { labelsOn = !labelsOn; b.classList.toggle('on', labelsOn); },
  move: () => { world.gizmo.setMode('translate'); world.gizmo.attach(selected().object); },
  rotate: () => { world.gizmo.setMode('rotate'); world.gizmo.attach(selected().object); },
  done: () => world.gizmo.detach(),
  restore: () => registry.restore(registry.selectedId),
  hide: () => { const { id } = selected(); ui.choose(null); world.gizmo.detach(); registry.setVisible(id, false); },
  isolate: () => { const { id } = selected(); registry.setMany((p) => p.id !== id, false); registry.setVisible(id, true); world.focus(selected().object); },
  closeInfo: () => $('#info').classList.remove('open'),
};

document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-action]');
  if (button) actions[button.dataset.action](button);
});
world.gizmo.addEventListener('objectChange', () => {
  registry.captureManual(registry.selectedId);
  registry.apply();
});

const outline = new THREE.BoxHelper(assembly, 0x25d9ff);
outline.visible = false;
world.scene.add(outline);

world.renderer.setAnimationLoop((ms) => {
  world.orbit.update();
  const sel = selected();
  outline.visible = !!sel && sel.object.visible;
  if (outline.visible) outline.setFromObject(sel.object);
  const showAll = labelsOn && (registry.explosion.t > 0.3 || inspection.active);
  // On narrow screens only the selected part is labelled, to keep the model readable.
  const narrow = window.innerWidth <= 900;
  labels.forEach(({ p, label }) => {
    label.visible = p.object.visible && showAll && (!narrow || p.id === registry.selectedId);
  });
  principle.update(ms);
  world.renderer.render(world.scene, world.camera);
  world.labels.render(world.scene, world.camera);
});

window.__booted = true;
window.__app = { registry, world, actions, ui };
$('#loading').remove();
