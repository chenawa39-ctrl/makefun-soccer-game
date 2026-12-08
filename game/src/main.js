(() => {
  const query = new URLSearchParams(location.search);
  const requestedSeed = Number(query.get('seed') ?? 1);
  const seed = Number.isFinite(requestedSeed) ? requestedSeed : 1;
  const canvas = document.querySelector('#game');
  const status = document.querySelector('#status');
  const world = Soccer.createWorld(seed);
  const renderer = createRenderer(canvas, seed);
  const shot = query.get('shot');
  const staged = ['start', 'play', 'goal', 'end'].includes(shot);
  const maxSteps = 6;
  const pacing = { steps: 0 };
  window.__matchPacing = pacing;

  let title = !staged || shot === 'start';
  let muted = false;
  let audio;
  let accumulator = 0;
  let previous;
  let titleTime = 0;

  function unlock() {
    if (muted || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  }

  function tone(from, to, delay, duration, volume, shape = 'sine') {
    const start = audio.currentTime + delay;
    const end = start + duration;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, end);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + 0.014);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(envelope).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(end);
  }

  function sound(event) {
    if (muted || audio?.state !== 'running') return;
    switch (event) {
      case 'kick':
        tone(122, 44, 0, 0.13, 0.19, 'triangle');
        break;
      case 'save':
        tone(295, 120, 0, 0.16, 0.07);
        break;
      case 'whistle':
      case 'final':
        tone(1640, 2250, 0, 0.14, 0.075);
        tone(2240, 1930, 0.15, event === 'final' ? 0.36 : 0.15, 0.075);
        break;
      case 'goal':
        [392, 523.25, 659.25, 783.99, 1046.5].forEach((note, index) => {
          const delay = index * 0.085;
          tone(note, note, delay, 0.26, 0.08, 'triangle');
          tone(note * 1.5, note * 1.5, delay + 0.01, 0.19, 0.022);
        });
        break;
    }
  }

  const messages = {
    whistle: () => 'Kickoff whistle',
    save: () => 'Keeper saves',
    goal: () => `${world.lastGoal.scorer} scores · ${world.scores.join('–')}`,
    final: () => `Full time · ${world.finalScore.join('–')}`,
  };

  function consumeEvents(audible) {
    for (const event of world.events) {
      if (audible) sound(event);
      const message = messages[event];
      if (!message) continue;
      const seconds = Math.ceil(world.ticks / 60);
      const clock = [Math.floor(seconds / 60), seconds % 60]
        .map(part => String(part).padStart(2, '0')).join(':');
      world.feed.push({ clock, text: message() });
      if (world.feed.length > 3) world.feed.shift();
    }
  }

  function announce() {
    let message;
    if (title) message = 'Riverside Rovers versus Harbor City. Press Enter to kick off.';
    else if (world.paused) message = 'Match paused. Press P or Escape to resume.';
    else {
      switch (world.phase) {
        case 'kickoff':
          message = 'Kickoff in three seconds.';
          break;
        case 'play':
          message = 'Match underway.';
          break;
        case 'goal':
          message = `Goal by ${world.lastGoal.scorer}. Score ${world.scores.join(' to ')}.`;
          break;
        case 'end':
          message = `Full time. Riverside Rovers ${world.scores[0]}, Harbor City ${world.scores[1]}. Press Enter to play again.`;
          break;
      }
    }
    status.textContent = message;
  }

  if (staged) {
    // Run the screenshot pilot through the same feed handling as a live match.
    const step = world.step;
    world.step = input => {
      step(input);
      consumeEvents(false);
    };
    try {
      stageShot(shot, world);
    } finally {
      world.step = step;
    }
    const drawShot = () => renderer.draw(world, title, muted, world.frame);
    drawShot();
    window.addEventListener('resize', drawShot);
    window.__shotReady = true;
    return;
  }

  function setPaused(paused) {
    if (title || world.phase === 'end' || world.paused === paused) return;
    world.paused = paused;
    world.charge = 0;
    accumulator = 0;
    previous = undefined;
    announce();
  }

  const input = createInput(canvas, renderer, {
    unlock,
    start() {
      title = false;
      accumulator = 0;
      previous = undefined;
      world.restart();
      announce();
    },
    pause: () => setPaused(!world.paused),
    blur: () => setPaused(true),
    mute() {
      muted = !muted;
      if (!muted) unlock();
    },
  });

  function frame(now) {
    const elapsed = previous === undefined ? 0 : Math.max(0, (now - previous) / 1000);
    previous = now;
    pacing.steps = 0;

    if (title) titleTime += Math.min(elapsed, 0.1);
    if (!title && !world.paused && world.phase !== 'end') {
      accumulator += Math.min(elapsed, Soccer.STEP * maxSteps);
      while (accumulator >= Soccer.STEP && pacing.steps < maxSteps && world.phase !== 'end') {
        accumulator -= Soccer.STEP;
        pacing.steps++;
        const before = world.phase;
        world.step(input.sample());
        consumeEvents(true);
        if (world.phase !== before) announce();
      }
      if (pacing.steps === maxSteps) accumulator %= Soccer.STEP;
    }

    const animationFrame = title ? Math.floor(titleTime / Soccer.STEP) : world.frame;
    renderer.draw(world, title, muted, animationFrame);
    requestAnimationFrame(frame);
  }

  announce();
  requestAnimationFrame(frame);
})();
