// Picking, component explorer and the information panel.
import * as THREE from 'three';
import { INFO, FIELDS, CATEGORIES, wireInfo } from './information.js';

const $ = (s) => document.querySelector(s);
function el(tag, props = {}, ...children) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
}

export function createInteractions(registry, world) {
  const tree = $('#tree'), infoBody = $('#infoBody'), infoPanel = $('#info');
  const rows = new Map(), groups = [];

  for (const [cat, title] of Object.entries(CATEGORIES)) {
    const members = registry.all().filter((p) => p.category === cat);
    const check = el('input', { type: 'checkbox', checked: true, title: `Show or hide ${title}` });
    check.addEventListener('click', (e) => e.stopPropagation());
    check.addEventListener('change', () => registry.setMany((p) => p.category === cat, check.checked));
    const details = el('details', { open: true }, el('summary', {}, check, ` ${title}`));
    for (const p of members) {
      const eye = el('input', { type: 'checkbox', checked: true, title: `Show or hide ${p.name}` });
      eye.addEventListener('change', () => registry.setVisible(p.id, eye.checked));
      const name = el('button', { className: 'name', textContent: p.name });
      name.addEventListener('click', () => choose(p.id));
      const row = el('div', { className: 'row' }, eye, name);
      rows.set(p.id, { row, eye });
      details.append(row);
    }
    groups.push({ check, members });
    tree.append(details);
  }

  $('#search').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    rows.forEach(({ row }, id) => { row.hidden = !registry.get(id).name.toLowerCase().includes(q); });
  });

  function choose(id) {
    registry.select(id);
    infoPanel.classList.toggle('open', !!id);
    if (world.gizmo.object) id ? world.gizmo.attach(registry.get(id).object) : world.gizmo.detach();
    render();
  }

  function render() {
    const id = registry.selectedId;
    $('#tools').hidden = !id;
    infoBody.replaceChildren();
    if (!id) {
      infoBody.append(el('p', { className: 'hint', textContent: 'Tap a part on the model or in the explorer to see its engineering details.' }));
      return;
    }
    const p = registry.get(id);
    const data = p.wire ? wireInfo(p.wire, p.name, registry.get(p.wire.from).name, registry.get(p.wire.to).name) : INFO[id];
    infoBody.append(el('small', { textContent: CATEGORIES[p.category] }), el('h2', { textContent: p.name }));
    for (const [key, label] of FIELDS) infoBody.append(el('h3', { textContent: label }), el('p', { textContent: data[key] }));
  }

  registry.onChange(() => {
    rows.forEach(({ row, eye }, id) => {
      eye.checked = registry.get(id).object.visible;
      row.classList.toggle('selected', id === registry.selectedId);
    });
    groups.forEach(({ check, members }) => {
      const n = members.filter((p) => p.object.visible).length;
      check.checked = n === members.length;
      check.indeterminate = n > 0 && n < members.length;
    });
    if (world.gizmo.object && !world.gizmo.object.visible) world.gizmo.detach();
  });

  // A tap selects; a drag only rotates the camera.
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
  let down = null;
  const dom = world.renderer.domElement;
  dom.addEventListener('pointerdown', (e) => { down = world.gizmo.axis ? null : [e.clientX, e.clientY]; });
  dom.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = dom.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, world.camera);
    const visible = registry.all().filter((p) => p.object.visible).map((p) => p.object);
    let hit = ray.intersectObjects(visible, true).find((h) => h.object.isMesh)?.object;
    while (hit && !hit.userData.componentId) hit = hit.parent;
    choose(hit ? hit.userData.componentId : null);
  });

  render();
  return { choose };
}
