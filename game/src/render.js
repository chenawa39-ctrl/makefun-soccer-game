/* Original match graphics, drawn at 1280 × 720 and scaled to the canvas. */
function createRenderer(canvas, seed) {
  const { P, teams, randomFrom } = Soccer;
  const c = canvas.getContext('2d', { alpha: false });
  const scene = document.createElement('canvas');
  scene.width = 1280;
  scene.height = 720;
  const s = scene.getContext('2d');
  const ink = '#122321';
  const paper = '#f7efdb';
  const gold = '#ffd481';
  const light = '#eddfbc';
  const muted = '#acb8a1';
  const red = '#ef6652';
  const blue = '#71bacd';
  const accent = [red, blue];
  const sans = 'system-ui, sans-serif';
  const serif = 'Georgia, serif';
  const mono = 'monospace';
  const rng = randomFrom(seed ^ 0xbdd11);
  const crowd = [];

  function rect(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function path(g, points, fill, stroke, width = 1) {
    g.beginPath();
    g.moveTo(...points[0]);
    for (const p of points.slice(1)) g.lineTo(...p);
    if (fill) {
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.lineWidth = width;
      g.strokeStyle = stroke;
      g.stroke();
    }
  }
  function circle(g, x, y, r, fill, stroke, width = 1) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  }
  function round(g, x, y, w, h, r, fill, stroke) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = 1;
      g.stroke();
    }
  }
  function text(value, x, y, size, color, options = {}) {
    c.font = `${options.italic ? 'italic ' : ''}${options.weight || 600} ${size}px ${options.family || sans}`;
    c.textBaseline = 'middle';
    c.textAlign = options.align || 'left';
    c.fillStyle = color;
    if (options.spacing) {
      const letters = [...value];
      const width = c.measureText(value).width + Math.max(0, letters.length - 1) * options.spacing;
      c.textAlign = 'left';
      let at = x - (options.align === 'center' ? width / 2 : options.align === 'right' ? width : 0);
      for (const letter of letters) {
        c.fillText(letter, at, y);
        at += c.measureText(letter).width + options.spacing;
      }
    } else c.fillText(value, x, y);
  }
  const center = { align: 'center' };
  const spaced = { spacing: 1.7, weight: 700 };
  const numerals = { family: mono, weight: 700, align: 'center' };

  function crest(x, y, side, size) {
    c.save();
    c.translate(x, y);
    c.scale(size / 40, size / 40);
    const color = side ? blue : red;
    path(c, [[-18, -17], [-10, -20], [10, -20], [18, -17], [17, 7], [12, 14],
      [0, 21], [-12, 14], [-17, 7]], side ? '#193a45' : '#572e29', color, 1.5);
    if (side) {
      path(c, [[-8, 5], [0, -9], [8, 5], [-8, 5]], color);
      path(c, [[-11, 8], [-6, 10], [0, 8], [6, 10], [11, 8]], null, paper, 1.4);
      path(c, [[-9, 12], [-4, 14], [0, 12], [4, 14], [9, 12]], null, color, 1);
    } else {
      circle(c, 0, -7, 4, color);
      path(c, [[-11, 6], [-6, 1], [0, 6], [6, 1], [11, 6]], null, paper, 2);
      path(c, [[-10, 10], [-5, 7], [0, 10], [5, 7], [10, 10]], null, color, 1.5);
    }
    c.restore();
  }

  function makeStands() {
    const tier = ['#1d322c', '#263932', '#31423a'];
    for (let i = 0; i < 3; i++) {
      rect(s, 38, 102 + i * 16, 1204, 14, tier[i]);
      rect(s, 38, 608 + i * 13, 1204, 11, tier[2 - i]);
      rect(s, 42 + i * 17, 155, 13, 448, tier[i]);
      rect(s, 1225 - i * 17, 155, 13, 448, tier[i]);
    }
    const shades = ['#a78361', '#607e6b', '#d3b389', '#779e8c', '#bc6450', '#6196a2', '#e1c7a0'];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 128; i++) {
        const x = 48 + i * 9.3;
        if (i % 26 < 2) continue;
        for (const y of [111 + row * 16, 612 + row * 13]) {
          if (rng() < 0.13) continue;
          crowd.push({ x: x + rng() * 4, y: y + rng() * 4, size: 1.1 + rng() * 1.6,
            color: shades[Math.floor(rng() * shades.length)], phase: rng() * 6.28 });
        }
      }
      for (let i = 0; i < 43; i++) {
        const y = 160 + i * 10.2;
        if (i % 17 < 2 || Math.abs(y - P.y) < 46) continue;
        for (const x of [48 + row * 17, 1231 - row * 17]) {
          crowd.push({ x: x + rng() * 3, y: y + rng() * 4, size: 1.2 + rng() * 1.6,
            color: shades[Math.floor(rng() * shades.length)], phase: rng() * 6.28 });
        }
      }
    }
    for (const x of [47, 286, 529, 759, 1001, 1232]) {
      path(s, [[x, 101], [x - 7, 149]], null, '#9b95705e', 2);
      path(s, [[x - 7, 609], [x, 645]], null, '#9b95705e', 2);
    }
    for (const y of [151, 605]) {
      path(s, [[35, y], [1245, y]], null, '#adab7a80', 1);
    }
    for (const [x, color] of [[115, '#ab4e40'], [1165, '#4f8b98']]) {
      path(s, [[x - 28, 152], [x + 28, 152], [x + 25, 168], [x - 25, 168]], color);
      path(s, [[x - 17, 157], [x + 17, 157]], null, '#ffffff70', 2);
      path(s, [[x - 12, 162], [x + 12, 162]], null, '#ffffff45', 1);
    }
  }

  function field() {
    rect(s, 0, 0, 1280, 720, '#16221f');
    makeStands();
    round(s, 98, 152, 1084, 455, 10, '#294a35', '#4c6548');
    const palette = ['#4c8352', '#42754b'];
    const strip = (P.right - P.left) / 12;
    for (let i = 0; i < 12; i++) rect(s, P.left + i * strip, P.top, strip + 0.5, P.bottom - P.top, palette[i % 2]);
    const sunlight = s.createLinearGradient(99, 165, 1100, 580);
    sunlight.addColorStop(0, '#f8d98343');
    sunlight.addColorStop(0.43, '#d8cc7915');
    sunlight.addColorStop(1, '#11291f46');
    rect(s, 99, 164, 1082, 432, sunlight);
    s.save();
    s.beginPath();
    s.rect(P.left, P.top, P.right - P.left, P.bottom - P.top);
    s.clip();
    for (let i = 0; i < 10600; i++) {
      const x = P.left + rng() * (P.right - P.left);
      const y = P.top + rng() * (P.bottom - P.top);
      rect(s, x, y, 1 + rng() * 4, 0.6, rng() < 0.48 ? '#e8e9af18' : '#11292020');
    }
    for (let i = 0; i < 6; i++) {
      path(s, [[1010 + i * 63, 171], [1022 + i * 63, 171], [1190 + i * 63, 590], [1160 + i * 63, 590]], '#14261f10');
    }
    s.restore();

    const lines = '#f3efc9b5';
    s.strokeStyle = lines;
    s.lineWidth = 2;
    s.strokeRect(P.left, P.top, P.right - P.left, P.bottom - P.top);
    path(s, [[P.x, P.top], [P.x, P.bottom]], null, lines, 2);
    circle(s, P.x, P.y, 61, null, lines, 2);
    circle(s, P.x, P.y, 3, lines);
    for (const dir of [-1, 1]) {
      const x = dir > 0 ? P.left : P.right;
      const penalty = x + dir * 161;
      path(s, [[x, P.y - 128], [penalty, P.y - 128], [penalty, P.y + 128], [x, P.y + 128]], null, lines, 2);
      path(s, [[x, P.y - 80], [x + dir * 60, P.y - 80], [x + dir * 60, P.y + 80], [x, P.y + 80]], null, lines, 2);
      const mark = x + dir * 119;
      circle(s, mark, P.y, 3, lines);
      s.beginPath();
      const angle = Math.acos(42 / 57);
      s.arc(mark, P.y, 57, dir === 1 ? -angle : Math.PI - angle, dir === 1 ? angle : Math.PI + angle);
      s.stroke();
      for (const [y, start] of [[P.top, dir === 1 ? 0 : Math.PI / 2], [P.bottom, dir === 1 ? -Math.PI / 2 : Math.PI]]) {
        s.beginPath();
        s.arc(x, y, 12, start, start + Math.PI / 2);
        s.stroke();
        path(s, [[x, y + 2], [x, y - 14]], null, '#f7edbe', 1.5);
        path(s, [[x, y - 14], [x + dir * 10, y - 11], [x, y - 7]], '#fbd083');
      }
      const back = x - dir * P.depth;
      const top = P.y - P.mouth;
      const bottom = P.y + P.mouth;
      path(s, [[x, top + 7], [back - dir * 4, top + 10], [back - dir * 4, bottom + 13], [x, bottom + 12]], '#0f231c90');
      path(s, [[x, top], [back, top + 4], [back, bottom - 4], [x, bottom]], '#1c3938b2');
      for (let i = 1; i <= 4; i++) {
        const t = i / 5;
        path(s, [[x - dir * P.depth * t, top + t * 4], [x - dir * P.depth * t, bottom - t * 4]], null, '#eae6c78f');
      }
      for (let i = 1; i < 16; i++) {
        const y = top + i * (bottom - top) / 16;
        path(s, [[x, y], [back, y + 4 - i * 0.5]], null, '#eae6c78f');
      }
      path(s, [[x, top], [back, top + 4], [back, bottom - 4], [x, bottom]], null, '#edebcc', 2);
      circle(s, x, top, 3.4, '#fff7da');
      circle(s, x, bottom, 3.4, '#fff7da');
    }
    const vignette = s.createRadialGradient(640, 354, 240, 640, 354, 697);
    vignette.addColorStop(0, '#0a171700');
    vignette.addColorStop(0.73, '#0717170b');
    vignette.addColorStop(1, '#07171784');
    rect(s, 0, 88, 1280, 565, vignette);
  }
  field();

  function drawCrowd(frame, celebration) {
    for (const person of crowd) {
      const lift = Math.max(0, Math.sin(frame * (celebration ? 0.18 : 0.062) + person.phase));
      const y = person.y - lift * (celebration ? 3.4 : 1.5);
      circle(c, person.x, y + 1.5, person.size + 0.25, '#0c211b8f');
      circle(c, person.x, y, person.size, person.color);
    }
  }

  function clock(ticks) {
    const seconds = Math.ceil(ticks / 60);
    return `0${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function scoreboard(world, title) {
    rect(c, 0, 0, 1280, 94, '#172623');
    rect(c, 28, 14, 1224, 1, '#53634b');
    rect(c, 28, 93, 1224, 1, '#c7ad6e73');
    path(c, [[44, 57], [63, 34], [82, 57]], null, gold, 1.4);
    circle(c, 63, 52, 6, gold);
    path(c, [[41, 61], [85, 61]], null, gold, 1);
    text('RIVERSIDE GROUND', 96, 43, 12, paper, spaced);
    text('GOLDEN HOUR SOCCER', 96, 62, 8.5, muted, spaced);
    path(c, [[257, 29], [257, 77]], null, '#546650');
    crest(314, 53, 0, 32);
    text('RIVERSIDE', 339, 43, 15, paper, spaced);
    text('ROVERS', 339, 64, 13, red, spaced);
    crest(966, 53, 1, 32);
    text('HARBOR', 941, 43, 15, paper, { ...spaced, align: 'right' });
    text('CITY', 941, 64, 13, blue, { ...spaced, align: 'right' });
    round(c, 512, 25, 256, 54, 8, '#101d1c', '#425447');
    round(c, 517, 30, 58, 44, 5, '#3e2925');
    round(c, 705, 30, 58, 44, 5, '#233c42');
    text(world.scores[0], 546, 52, 29, paper, numerals);
    text(world.scores[1], 734, 52, 29, paper, numerals);
    text(clock(world.ticks), 640, 46, 23, gold, numerals);
    const status = title ? 'MATCH CLOCK' : { kickoff: 'KICKOFF', play: 'LIVE', goal: 'GOAL!', end: 'FULL TIME' }[world.phase];
    if (world.phase === 'goal') {
      round(c, 602, 58, 76, 15, 4, world.timer % 24 > 9 ? gold : '#c28f55');
      text(status, 640, 65, 9, ink, { ...center, ...spaced });
    } else text(status, 640, 66, 8.5, muted, { ...center, ...spaced });
    path(c, [[1023, 29], [1023, 77]], null, '#546650');
    text('SHOT ATTEMPTS', 1050, 41, 9.5, muted, spaced);
    text(world.shots[0], 1062, 63, 17, red, numerals);
    text('·', 1087, 62, 17, muted, center);
    text(world.shots[1], 1112, 63, 17, blue, numerals);
  }

  function shadow(x, y, w, h, opacity) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const shade = c.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    shade.addColorStop(0, `rgba(11,25,18,${opacity})`);
    shade.addColorStop(1, '#101f1800');
    circle(c, 0, 0, 1, shade);
    c.restore();
  }

  function drawPlayer(p, world) {
    const controlled = p === world.player;
    const x = p.x;
    const y = p.y;
    const color = accent[p.team];
    shadow(x + 8, y + 10, 27, 13, 0.56);
    if (controlled) {
      circle(c, x, y, 22, '#ffe4a430', '#fff4ca', 2);
      circle(c, x, y, 25, null, '#ffe3a165');
      path(c, [[x - 7, y - 34], [x + 7, y - 34], [x, y - 25]], gold);
    }
    if (world.ball.owner === p && !controlled) circle(c, x, y, 19, null, '#fff1be78', 1.5);
    if (p.dive) {
      const d = Math.sign(world.ball.y - y);
      path(c, [[x - 9, y - d * 13], [x - 8, y - d * 26]], null, '#f4edb761', 2);
      circle(c, x + p.dir * 7, y + d * 17, 4, '#f8edc6');
    }
    const body = c.createLinearGradient(x - 10, y - 13, x + 10, y + 13);
    body.addColorStop(0, p.keeper ? '#f3cb6f' : p.team ? '#79c5d9' : '#fa8772');
    body.addColorStop(0.47, p.keeper ? '#cf9e47' : p.team ? '#408da9' : '#d94e40');
    body.addColorStop(1, p.keeper ? '#896333' : p.team ? '#235069' : '#9b312c');
    circle(c, x, y, 14.5, '#2d3327', '#243e30', 1.5);
    circle(c, x, y - 1, 12.6, body, p.keeper ? '#ffe6a2' : color, 1.5);
    c.beginPath();
    c.arc(x, y - 1, 10, Math.PI * 1.12, Math.PI * 1.78);
    c.strokeStyle = '#fff4cb99';
    c.lineWidth = 1.35;
    c.stroke();
    text(p.number, x, y, 11.5, '#fff7e1', { ...numerals, weight: 800 });
    path(c, [[x + p.fx * 12, y + p.fy * 12], [x + p.fx * 20, y + p.fy * 20]], null,
      controlled ? gold : '#f3e5c4', 2.1);
    if (p.call && world.phase === 'play') {
      circle(c, x, y - 25, 3, '#f4d993');
      circle(c, x, y - 25, 6 + (world.frame % 45) / 15, null, '#f4d9937a');
      text(p.name.toUpperCase(), x, y - 39, 9, '#fff2cb', { ...center, ...spaced });
    }
    if (controlled) {
      const label = `09  ${p.name.toUpperCase()}`;
      round(c, x - 33, y + 24, 66, 18, 4, '#1b3028eb', '#e8c77c80');
      text(label, x, y + 33, 9.5, '#fff0c5', { ...numerals, spacing: 0.5 });
    }
  }

  function drawShotPower(world) {
    const { charge, player, ball, phase, paused } = world;
    if (phase !== 'play' || paused || ball.owner !== player || charge <= 0) return;

    const width = 64;
    const x = player.x - width / 2;
    const y = player.y - 52;
    const color = charge < 1 / 3 ? '#6ee7a2' : charge < 2 / 3 ? '#ffca63' : '#ff685d';
    round(c, x - 3, y - 3, width + 6, 16, 7, '#172623', '#f7efdb');
    round(c, x, y, width, 10, 4, '#43534a');
    round(c, x, y, width * charge, 10, 4, color);
    rect(c, x + width / 3, y + 2, 1, 6, '#172623b0');
    rect(c, x + width * 2 / 3, y + 2, 1, 6, '#172623b0');
  }

  function drawBall(ball, celebrating) {
    const { x, y } = ball;
    shadow(x + 4, y + 5, 13, 8, 0.82);
    if (celebrating) circle(c, x, y, 13, '#ffd47838', '#ffe2a592', 1.5);
    circle(c, x, y, 7.3, '#fbf3d8', '#263b33', 1.2);
    c.save();
    c.translate(x, y);
    c.rotate(ball.spin);
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5;
      const points = Array.from({ length: 5 }, (_, j) => [
        Math.cos(angle + 1.25 * j) * 1.45 + Math.cos(angle) * 4.65,
        Math.sin(angle + 1.25 * j) * 1.45 + Math.sin(angle) * 4.65,
      ]);
      path(c, points, '#283b34');
    }
    path(c, [[-2, -1], [0, -2.3], [2, -0.7], [1, 1.7], [-1.6, 1.7]], '#283b34');
    c.restore();
  }

  function chip(label, x, y, w, color, background = '#1a2c28') {
    round(c, x, y, w, 29, 5, background, color + '75');
    text(label, x + w / 2, y + 14, 10, color, { ...center, ...spaced });
  }

  function footer(world, mutedSound, title) {
    rect(c, 0, 650, 1280, 70, '#172623');
    rect(c, 29, 650, 1222, 1, '#a8925e99');
    const owner = world.ball.owner;
    const side = owner?.team;
    const color = side == null ? gold : accent[side];
    circle(c, 48, 677, 4, color);
    text('POSSESSION', 62, 676, 9, muted, spaced);
    const possession = title ? 'Riverside kickoff' : world.phase === 'goal' ? 'Ball in the net'
      : side == null ? 'Loose ball' : `${owner.name}  /  ${side ? 'Harbor' : 'Rovers'}`;
    text(possession,
      62, 696, 13, paper, { weight: 700 });
    for (const x of [245, 438, 629, 827, 1024]) path(c, [[x, 668], [x, 703]], null, '#50614e');
    const keys = [
      ['WASD / ARROWS', 'Move  ·  Click to steer'],
      ['SPACE / X', 'Hold, then release to shoot'],
      ['Z / CLICK', 'Pass  ·  Call for the ball'],
      ['P / ESC', 'Pause match'],
      ['M', mutedSound ? 'Sound off' : 'Sound on'],
    ];
    keys.forEach(([key, description], i) => {
      const x = [266, 461, 652, 850, 1050][i];
      text(key, x, 676, 10, gold, spaced);
      text(description, x, 696, 12, paper, { weight: 500 });
    });
  }

  function title() {
    round(c, 154, 206, 439, 357, 12, '#0b1c1ba8');
    round(c, 144, 194, 439, 357, 10, '#152725', '#ebc473');
    c.save();
    c.beginPath();
    c.roundRect(144, 194, 439, 357, 10);
    c.clip();
    const wash = c.createLinearGradient(155, 194, 550, 553);
    wash.addColorStop(0, '#325043');
    wash.addColorStop(0.53, '#192d29');
    wash.addColorStop(1, '#10221f');
    rect(c, 145, 195, 436, 353, wash);
    for (const radius of [50, 67, 83, 103, 126]) circle(c, 568, 239, radius, null, '#e8c57c24');
    rect(c, 145, 195, 4, 353, gold);
    c.restore();
    circle(c, 173, 224, 3.2, gold);
    text('GOLDEN HOUR SOCCER', 186, 224, 11, gold, { ...spaced, spacing: 2.7 });
    text('Riverside', 169, 277, 60, paper, { family: serif, weight: 700 });
    text('Rovers', 167, 331, 69, gold, { family: serif, italic: true, weight: 700 });
    path(c, [[170, 373], [553, 373]], null, '#9aa38177');
    crest(190, 404, 1, 27);
    text('VS  HARBOR CITY', 216, 405, 13, paper, spaced);
    chip('ENTER  /  KICK OFF', 170, 438, 231, ink, gold);
    text('5-A-SIDE  /  90 SECONDS', 170, 503, 10, muted, spaced);
    text('ARROWS TO MOVE  ·  HOLD SPACE TO SHOOT', 170, 524, 9, paper, { ...spaced, spacing: 0.7 });
  }

  function goal(world) {
    const colors = ['#ffdb84', '#f78d6d', '#e8f0b5', '#8dd2d4', '#fff3cf'];
    for (const p of world.particles) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.angle);
      rect(c, -p.size / 2, -2, p.size, Math.max(2.4, p.size / 2), colors[p.color]);
      c.restore();
    }
    const info = world.lastGoal;
    const color = accent[info.side];
    path(c, [[390, 208], [890, 208], [873, 326], [407, 326]], '#102221b5');
    path(c, [[380, 199], [900, 199], [879, 313], [401, 313], [380, 199]], '#142c28', gold, 1.5);
    path(c, [[390, 206], [890, 206]], null, color, 2);
    crest(439, 255, info.side, 45);
    crest(841, 255, info.side, 45);
    text('GOAL!', 640, 247, 60, gold, { ...center, family: serif, italic: true, weight: 700 });
    text(`${info.scorer.toUpperCase()}  /  ${teams[info.side].name.toUpperCase()}`, 640, 287, 11, paper,
      { ...center, ...spaced, spacing: 2.5 });
  }

  function overlay(world, paused) {
    if (paused || world.phase === 'kickoff') {
      round(c, 521, 220, 238, 112, 10, '#142823f5', '#e8bf70');
      text(paused ? 'MATCH PAUSED' : 'KICKOFF', 640, 244, 10, gold, { ...center, ...spaced });
      text(paused ? 'Back to play' : Math.ceil(world.timer / 60), 640, 282, paused ? 28 : 50, paper,
        { ...center, family: serif, italic: true, weight: 700 });
      if (paused) text('P OR ESC TO RESUME', 640, 312, 9, muted, { ...center, ...spaced });
      return;
    }
    const [home, away] = world.finalScore;
    const winner = home === away ? 'Draw' : home > away ? 'Rovers win' : 'Harbor City win';
    c.save();
    c.translate(-222, 0);
    round(c, 400, 204, 480, 345, 11, '#0e211eb8');
    round(c, 390, 194, 500, 345, 10, '#172d28', '#efd083');
    path(c, [[411, 211], [869, 211]], null, '#b49a5b');
    text('FULL TIME', 640, 235, 12, gold, { ...center, ...spaced, spacing: 4 });
    text(winner, 640, 277, 42, paper, { ...center, family: serif, italic: true, weight: 700 });
    crest(503, 345, 0, 46);
    crest(777, 345, 1, 46);
    text(home, 580, 345, 64, paper, numerals);
    text('–', 640, 341, 38, gold, center);
    text(away, 700, 345, 64, paper, numerals);
    path(c, [[425, 391], [855, 391]], null, '#ac9e6178');
    const best = world.best;
    text('BEST GOAL', 640, 418, 9, gold, { ...center, ...spaced, spacing: 2.5 });
    text(best ? `${best.scorer}  /  ${teams[best.side].name}  /  ${clock(best.ticks)} left` : 'No goals scored',
      640, 444, 14, paper, { ...center, weight: 650 });
    chip('ENTER  /  PLAY AGAIN', 524, 477, 232, ink, gold);
    c.restore();
  }

  let view = { scale: 1, x: 0, y: 0 };
  function draw(world, start, mutedSound, frame = world.frame) {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const scale = Math.min(width / 1280, height / 720);
    view = { scale, x: (width - 1280 * scale) / 2, y: (height - 720 * scale) / 2, ratio };
    c.resetTransform();
    rect(c, 0, 0, width, height, '#121b1a');
    c.setTransform(scale, 0, 0, scale, view.x, view.y);
    c.drawImage(scene, 0, 0);
    const celebrating = !start && world.phase === 'goal';
    drawCrowd(frame, celebrating);
    for (const p of [...world.players].sort((a, b) => a.y - b.y)) drawPlayer(p, world);
    drawBall(world.ball, celebrating);
    drawShotPower(world);
    if (start) title();
    else if (world.paused) overlay(world, true);
    else if (celebrating) goal(world);
    else if (world.phase !== 'play') overlay(world, false);
    scoreboard(world, start);
    footer(world, mutedSound, start);
  }

  function point(event) {
    const box = canvas.getBoundingClientRect();
    return { x: ((event.clientX - box.left) * view.ratio - view.x) / view.scale,
      y: ((event.clientY - box.top) * view.ratio - view.y) / view.scale };
  }

  return { draw, point };
}
