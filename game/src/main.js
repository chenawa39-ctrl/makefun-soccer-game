(() => {
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') ?? 1);
  const world = Soccer.createWorld(Number.isFinite(seed) ? seed : 1);
  const canvas = document.querySelector('#game');
  const renderer = createRenderer(canvas, Number.isFinite(seed) ? seed : 1);
  const status = document.querySelector('#status');
  const shot = ['start', 'play', 'goal', 'end'].find(name => name === params.get('shot'));
  let title = !shot || shot === 'start';
  let muted = false;
  let audio;

  function unlock() {
    if (muted || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  }

  function tone(from, to, delay, time, volume, shape = 'sine') {
    if (!audio || muted || audio.state !== 'running') return;
    const start = audio.currentTime + delay;
    const voice = audio.createOscillator();
    const gain = audio.createGain();
    voice.type = shape;
    voice.frequency.setValueAtTime(from, start);
    voice.frequency.exponentialRampToValueAtTime(to, start + time);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + time);
    voice.connect(gain).connect(audio.destination);
    voice.start(start);
    voice.stop(start + time);
  }

  function sound(event) {
    if (event === 'kick') tone(122, 44, 0, 0.13, 0.19, 'triangle');
    if (event === 'save') tone(295, 120, 0, 0.16, 0.07);
    if (event === 'whistle' || event === 'final') {
      tone(1640, 2250, 0, 0.14, 0.075);
      tone(2240, 1930, 0.15, event === 'final' ? 0.36 : 0.15, 0.075);
    }
    if (event === 'goal') {
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((note, i) => {
        tone(note, note, i * 0.085, 0.26, 0.08, 'triangle');
        tone(note * 1.5, note * 1.5, i * 0.085 + 0.01, 0.19, 0.022);
      });
    }
  }

  if (shot) {
    stageShot(shot, world);
    renderer.draw(world, title, muted);
    window.addEventListener('resize', () => renderer.draw(world, title, muted));
    window.__shotReady = true;
    return;
  }

  function announce() {
    if (title) status.textContent = 'Riverside Rovers versus Harbor City. Press Enter to kick off.';
    else if (world.paused) status.textContent = 'Match paused. Press P or Escape to resume.';
    else if (world.phase === 'goal') status.textContent = `Goal by ${world.lastGoal.scorer}. Score ${world.scores.join(' to ')}.`;
    else if (world.phase === 'end') status.textContent = `Full time. Riverside Rovers ${world.scores[0]}, Harbor City ${world.scores[1]}. Press Enter to play again.`;
    else status.textContent = world.phase === 'kickoff' ? 'Kickoff in three seconds.' : 'Match underway.';
  }

  const input = createInput(canvas, renderer, {
    unlock,
    start() {
      title = false;
      world.restart();
      announce();
    },
    pause() {
      if (title || world.phase === 'end') return;
      world.paused = !world.paused;
      world.charge = 0;
      announce();
    },
    blur() {
      if (!title && world.phase !== 'end' && !world.paused) {
        world.paused = true;
        world.charge = 0;
        announce();
      }
    },
    mute() {
      muted = !muted;
      if (!muted) unlock();
    },
  });

  let previous = performance.now();
  let accumulator = 0;
  let idleFrames = 0;
  function frame(now) {
    accumulator += Math.min((now - previous) / 1000, 0.10);
    previous = now;
    while (accumulator >= Soccer.STEP) {
      accumulator -= Soccer.STEP;
      idleFrames++;
      if (!title && !world.paused) {
        const phase = world.phase;
        world.step(input.sample());
        for (const event of world.events) sound(event);
        if (phase !== world.phase) announce();
      }
    }
    renderer.draw(world, title, muted, title ? idleFrames : world.frame);
    requestAnimationFrame(frame);
  }
  announce();
  requestAnimationFrame(frame);
})();
