function createInput(canvas, renderer, actions) {
  const keys = new Set();
  const movement = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'];
  const used = new Set([...movement, 'Space', 'KeyX', 'KeyZ', 'KeyP', 'Escape', 'Enter', 'KeyM']);
  let target = null;
  let release = false;
  let pass = false;
  const charging = () => keys.has('Space') || keys.has('KeyX');

  function clear() {
    keys.clear();
    target = null;
    release = false;
    pass = false;
  }

  window.addEventListener('keydown', event => {
    if (!used.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    actions.unlock();
    if (event.code === 'Enter') {
      clear();
      actions.start();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      clear();
      actions.pause();
    } else if (event.code === 'KeyM') {
      actions.mute();
    } else {
      keys.add(event.code);
      if (movement.includes(event.code)) target = null;
      if (event.code === 'KeyZ') pass = true;
    }
  });

  window.addEventListener('keyup', event => {
    const held = charging();
    keys.delete(event.code);
    if (held && !charging()) release = true;
  });

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    const point = renderer.point(event);
    const { P, clamp } = Soccer;
    if (point.x < P.left || point.x > P.right || point.y < P.top || point.y > P.bottom) return;
    actions.unlock();
    target = { x: clamp(point.x, P.left + 13, P.right - 13), y: clamp(point.y, P.top + 13, P.bottom - 13) };
    pass = true;
  });

  window.addEventListener('blur', () => {
    clear();
    actions.blur();
  });

  return {
    sample() {
      const held = (a, b) => Number(keys.has(a) || keys.has(b));
      const input = {
        x: held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA'),
        y: held('ArrowDown', 'KeyS') - held('ArrowUp', 'KeyW'),
        target, charge: charging(), release, pass,
      };
      release = false;
      pass = false;
      return input;
    },
  };
}
