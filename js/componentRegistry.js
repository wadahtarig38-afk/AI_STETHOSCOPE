// Central store: original transforms, exploded offsets, manual edits, visibility, highlight.
import * as THREE from 'three';

export class ComponentRegistry {
  constructor(root) {
    this.root = root;
    this.items = new Map();
    this.explosion = { t: 0 };
    this.selectedId = null;
    this.listeners = [];
  }

  register(part) {
    const { object } = part;
    Object.assign(part, {
      originPosition: object.position.clone(),
      originQuaternion: object.quaternion.clone(),
      originScale: object.scale.clone(),
      manual: new THREE.Vector3(),
      manualRotation: new THREE.Quaternion(),
    });
    part.explodedPosition = part.originPosition.clone().add(part.explode);
    object.userData.componentId = part.id;
    this.items.set(part.id, part);
    this.root.add(object);
  }

  get(id) { return this.items.get(id); }
  all() { return [...this.items.values()]; }
  onChange(fn) { this.listeners.push(fn); }
  emit() { this.listeners.forEach((fn) => fn()); }

  displacement(id) {
    const p = this.get(id);
    return p.explode.clone().multiplyScalar(this.explosion.t).add(p.manual);
  }

  // Positions are always recomputed from the stored originals, so no drift can build up.
  apply() {
    for (const p of this.items.values()) {
      p.object.position.copy(p.originPosition).add(this.displacement(p.id));
      p.object.quaternion.copy(p.manualRotation).multiply(p.originQuaternion);
      p.object.scale.copy(p.originScale);
    }
    for (const p of this.items.values()) if (p.wire) this.updateWire(p);
  }

  // Stretch a wire so that its ends follow the components it connects.
  updateWire(p) {
    const a = this.displacement(p.wire.from);
    const b = this.displacement(p.wire.to);
    const key = [...a.toArray(), ...b.toArray()].map((n) => n.toFixed(3)).join();
    if (key === p.wire.key) return;
    p.wire.key = key;
    const last = p.wire.points.length - 1;
    const pts = p.wire.points.map((pt, i) => pt.clone().add(a.clone().lerp(b, i / last)));
    const m = p.object.children.find((c) => c.isMesh);
    m.geometry.dispose();
    m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, p.wire.radius, 8, false);
  }

  // Record a gizmo drag as a manual offset, separate from the assembly data.
  captureManual(id) {
    const p = this.get(id);
    p.manual.copy(p.object.position).sub(p.originPosition)
      .sub(p.explode.clone().multiplyScalar(this.explosion.t));
    p.manualRotation.copy(p.object.quaternion).multiply(p.originQuaternion.clone().invert());
  }

  restore(id) {
    const p = this.get(id);
    p.manual.set(0, 0, 0);
    p.manualRotation.identity();
    this.apply();
  }

  setVisible(id, visible) {
    this.get(id).object.visible = visible;
    this.emit();
  }
  setMany(filter, visible) {
    this.all().filter(filter).forEach((p) => { p.object.visible = visible; });
    this.emit();
  }

  tint(id, color) {
    this.get(id)?.object.traverse((o) => {
      const m = o.material;
      if (!o.isMesh || !m.emissive) return;
      if (m.userData.baseEmissive === undefined) {
        m.userData.baseEmissive = m.emissive.getHex();
        m.userData.baseIntensity = m.emissiveIntensity;
      }
      m.emissive.setHex(color ?? m.userData.baseEmissive);
      m.emissiveIntensity = color === null ? m.userData.baseIntensity : 0.55;
    });
  }

  select(id) {
    if (this.selectedId) this.tint(this.selectedId, null);
    this.selectedId = id;
    if (id) this.tint(id, 0x00a8d6);
    this.emit();
  }
}
