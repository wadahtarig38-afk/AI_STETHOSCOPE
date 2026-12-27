// Internal inspection: open the module, isolate electronics, restore the old state on exit.
const ELECTRONIC = ['processing', 'display', 'power', 'wiring', 'electronics'];

export function createInspection(registry, world, exploded, bar) {
  let saved = null;
  const covers = { front: 'front_cover', back: 'back_cover' };

  function sync() {
    for (const [key, id] of Object.entries(covers)) {
      const b = bar.querySelector(`[data-insp="${key}"]`);
      b.classList.toggle('on', registry.get(id).object.visible);
    }
    const wires = registry.all().filter((p) => p.wire);
    bar.querySelector('[data-insp="wires"]').classList.toggle('on', wires.some((p) => p.object.visible));
  }
  registry.onChange(() => { if (saved) sync(); });

  bar.addEventListener('click', (e) => {
    const key = e.target.closest('[data-insp]')?.dataset.insp;
    if (!key) return;
    if (covers[key]) registry.setVisible(covers[key], !registry.get(covers[key]).object.visible);
    if (key === 'wires') {
      const show = !registry.all().some((p) => p.wire && p.object.visible);
      registry.setMany((p) => p.wire, show);
    }
    if (key === 'only') {
      const on = !e.target.classList.contains('on');
      e.target.classList.toggle('on', on);
      registry.setMany((p) => !ELECTRONIC.includes(p.category), !on);
      if (!on) { registry.setVisible(covers.front, false); registry.setVisible(covers.back, false); }
    }
    if (key === 'layers') {
      const on = !e.target.classList.contains('on');
      e.target.classList.toggle('on', on);
      exploded.animate(on ? 0.55 : 0);
    }
  });

  return {
    get active() { return !!saved; },
    enter() {
      if (saved) return;
      saved = new Map(registry.all().map((p) => [p.id, p.object.visible]));
      bar.hidden = false;
      bar.querySelectorAll('.on').forEach((b) => b.classList.remove('on'));
      exploded.animate(0);
      registry.setVisible(covers.front, false);
      registry.setVisible(covers.back, false);
      sync();
      world.flyTo([13, 2, 17], [0, -0.3, 0]);
    },
    exit() {
      if (!saved) return;
      const old = saved;
      saved = null;
      bar.hidden = true;
      old.forEach((visible, id) => { registry.get(id).object.visible = visible; });
      exploded.animate(0);
      registry.emit();
    },
  };
}
