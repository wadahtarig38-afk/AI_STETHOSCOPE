import { gsap } from 'gsap';
import { HOME } from './scene.js';

export function createExplodedView(registry, world, slider) {
  const state = registry.explosion;

  function set(t) {
    gsap.killTweensOf(state);
    state.t = t;
    registry.apply();
    slider.value = Math.round(t * 100);
  }
  function animate(t, done) {
    gsap.killTweensOf(state);
    gsap.to(state, {
      t, duration: 1.8, ease: 'power3.inOut',
      onUpdate: () => { registry.apply(); slider.value = Math.round(state.t * 100); },
      onComplete: () => { state.t = t; registry.apply(); done?.(); },
    });
  }

  slider.addEventListener('input', () => set(slider.value / 100));

  return {
    set,
    animate,
    explode() {
      animate(1);
      world.flyTo([48, 14, 40], [-3, 1, 0]);
    },
    // Also clears every manual move and rotation, returning the exact original transforms.
    assemble() {
      world.gizmo.detach();
      registry.all().forEach((p) => { p.manual.set(0, 0, 0); p.manualRotation.identity(); });
      registry.apply();
      animate(0);
      world.flyTo(HOME.position, HOME.target);
    },
  };
}
