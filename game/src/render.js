/* Paint the stadium once, then layer the match and its interface over it. */
function createRenderer(canvas, seed) {
  const { P, teams, randomFrom, CELEBRATION_TICKS } = Soccer;
  const width = 1280;
  const height = 720;
  const ctx = canvas.getContext('2d', { alpha: false });
  const stadium = document.createElement('canvas');
  stadium.width = width;
  stadium.height = height;
  const backdrop = stadium.getContext('2d');
  const random = randomFrom(seed ^ 0xbdd11);
  const crowd = [];

  const color = {
    ink: '#122321', board: '#172623', paper: '#f7efdb', gold: '#ffd481',
    quiet: '#acb8a1', red: '#ef6652', blue: '#71bacd', edge: '#c7ad6e73',
  };
  const shirt = [color.red, color.blue];
  const confetti = [
    [color.red, '#ff9c82', '#f8edc6', '#be4538', color.gold],
    [color.blue, '#b8e9ec', '#eff8f1', '#3f8ea9', '#9cd4e3'],
  ];
  const centered = { align: 'center' };
  const tracked = { spacing: 1.7, weight: 700 };
  const digits = { ...centered, family: 'monospace', weight: 700 };
  const display = { ...centered, family: 'Georgia, serif', italic: true, weight: 700 };
  let view = { ratio: 1, scale: 1, x: 0, y: 0 };

  function box(g, x, y, w, h, fill) {
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
  }

  function paint(g, fill, stroke, thickness = 1) {
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.lineWidth = thickness;
      g.strokeStyle = stroke;
      g.stroke();
    }
  }

  function shape(g, points, fill, stroke, thickness) {
    g.beginPath();
    g.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
    if (fill) g.closePath();
    paint(g, fill, stroke, thickness);
  }

  function line(g, x, y, endX, endY, stroke, thickness) {
    shape(g, [[x, y], [endX, endY]], null, stroke, thickness);
  }

  function disc(g, x, y, radius, fill, stroke, thickness) {
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    paint(g, fill, stroke, thickness);
  }

  function panel(g, x, y, w, h, radius, fill, stroke) {
    g.beginPath();
    g.roundRect(x, y, w, h, radius);
    paint(g, fill, stroke);
  }

  function label(value, x, y, size, fill, style = {}) {
    const { align = 'left', weight = 600, italic, family = 'system-ui, sans-serif', spacing = 0 } = style;
    ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${family}`;
    ctx.fillStyle = fill;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    if (!spacing) {
      ctx.fillText(value, x, y);
      return;
    }
    const glyphs = [...String(value)].map(char => [char, ctx.measureText(char).width]);
    const span = glyphs.reduce((sum, [, advance]) => sum + advance + spacing, -spacing);
    let at = x - span * (align === 'center' ? 0.5 : Number(align === 'right'));
    ctx.textAlign = 'left';
    for (const [glyph, advance] of glyphs) {
      ctx.fillText(glyph, at, y);
      at += advance + spacing;
    }
  }

  function clock(ticks) {
    const seconds = Math.ceil(ticks / 60);
    return [Math.floor(seconds / 60), seconds % 60].map(part => String(part).padStart(2, '0')).join(':');
  }

  function crest(x, y, side, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 40, size / 40);
    shape(ctx, [[-18, -17], [-10, -20], [10, -20], [18, -17], [17, 7], [12, 14],
      [0, 21], [-12, 14], [-17, 7]], side ? '#193a45' : '#572e29', shirt[side], 1.5);
    if (side === 0) {
      disc(ctx, 0, -7, 4, shirt[side]);
      shape(ctx, [[-11, 6], [-6, 1], [0, 6], [6, 1], [11, 6]], null, color.paper, 2);
      shape(ctx, [[-10, 10], [-5, 7], [0, 10], [5, 7], [10, 10]], null, shirt[side], 1.5);
    } else {
      shape(ctx, [[-8, 5], [0, -9], [8, 5]], shirt[side]);
      shape(ctx, [[-11, 8], [-6, 10], [0, 8], [6, 10], [11, 8]], null, color.paper, 1.4);
      shape(ctx, [[-9, 12], [-4, 14], [0, 12], [4, 14], [9, 12]], null, shirt[side]);
    }
    ctx.restore();
  }

  function buildStands() {
    const shades = ['#a78361', '#607e6b', '#d3b389', '#779e8c', '#bc6450', '#6196a2', '#e1c7a0'];
    const terraces = ['#1d322c', '#263932', '#31423a'];
    function fan(x, y) {
      crowd.push({
        x: x + random() * 3.8, y: y + random() * 3.8, size: 1.1 + random() * 1.6,
        fill: shades[Math.floor(random() * shades.length)], beat: random() * Math.PI * 2,
      });
    }

    for (const [row, fill] of terraces.entries()) {
      const top = 102 + row * 16;
      const bottom = 608 + row * 13;
      const left = 42 + row * 17;
      const right = 1225 - row * 17;
      box(backdrop, 38, top, 1204, 14, fill);
      box(backdrop, 38, bottom, 1204, 11, terraces[2 - row]);
      box(backdrop, left, 155, 13, 448, fill);
      box(backdrop, right, 155, 13, 448, fill);
      for (let i = 0; i < 128; i++) {
        if (i % 26 < 2) continue;
        const x = 48 + i * 9.3;
        if (random() > 0.13) fan(x, top + 9);
        if (random() > 0.13) fan(x, bottom + 4);
      }
      for (let i = 0; i < 43; i++) {
        const y = 160 + i * 10.2;
        if (i % 17 < 2 || Math.abs(y - P.y) < 46) continue;
        fan(left + 6, y);
        fan(right + 6, y);
      }
    }
    for (const x of [47, 286, 529, 759, 1001, 1232]) {
      line(backdrop, x, 101, x - 7, 149, '#9b95705e', 2);
      line(backdrop, x - 7, 609, x, 645, '#9b95705e', 2);
    }
    for (const y of [151, 605]) line(backdrop, 35, y, 1245, y, '#adab7a80');
    for (const [x, fill] of [[115, '#ab4e40'], [1165, '#4f8b98']]) {
      shape(backdrop, [[x - 28, 152], [x + 28, 152], [x + 25, 168], [x - 25, 168]], fill);
      line(backdrop, x - 17, 157, x + 17, 157, '#ffffff70', 2);
      line(backdrop, x - 12, 162, x + 12, 162, '#ffffff45');
    }
  }

  function buildGoal(x, inward) {
    const y = P.y - P.mouth;
    const h = 2 * P.mouth;
    const back = x - inward * P.depth;
    const posts = [[x, y], [back, y + 4], [back, y + h - 4], [x, y + h]];
    shape(backdrop, posts.map(([px, py]) => [px - 4 * inward, py + 10]), '#0f231c90');
    shape(backdrop, posts, '#1c3938b2', '#edebcc', 2);
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const at = x + (back - x) * t;
      line(backdrop, at, y + t * 4, at, y + h - t * 4, '#eae6c78f');
    }
    for (let i = 1; i < 16; i++) {
      const t = i / 16;
      line(backdrop, x, y + h * t, back, y + 4 + (h - 8) * t, '#eae6c78f');
    }
    disc(backdrop, x, y, 3.4, '#fff7da');
    disc(backdrop, x, y + h, 3.4, '#fff7da');
  }

  function markPitch() {
    const g = backdrop;
    const chalk = '#f3efc9b5';
    g.strokeStyle = chalk;
    g.lineWidth = 2;
    g.strokeRect(P.left, P.top, P.right - P.left, P.bottom - P.top);
    line(g, P.x, P.top, P.x, P.bottom, chalk, 2);
    disc(g, P.x, P.y, 61, null, chalk, 2);
    disc(g, P.x, P.y, 3, chalk);
    for (const [x, inward] of [[P.left, 1], [P.right, -1]]) {
      for (const [length, half] of [[161, 128], [60, 80]]) {
        const end = x + inward * length;
        shape(g, [[x, P.y - half], [end, P.y - half], [end, P.y + half], [x, P.y + half]], null, chalk, 2);
      }
      const spot = x + inward * 119;
      const angle = Math.acos(42 / 57);
      const center = inward === 1 ? 0 : Math.PI;
      disc(g, spot, P.y, 3, chalk);
      g.beginPath();
      g.arc(spot, P.y, 57, center - angle, center + angle);
      paint(g, null, chalk, 2);
      const arcs = inward === 1 ? [0, -Math.PI / 2] : [Math.PI / 2, Math.PI];
      for (const [y, arc] of [[P.top, arcs[0]], [P.bottom, arcs[1]]]) {
        g.beginPath();
        g.arc(x, y, 12, arc, arc + Math.PI / 2);
        paint(g, null, chalk, 2);
        line(g, x, y + 2, x, y - 14, '#f7edbe', 1.5);
        shape(g, [[x, y - 14], [x + 10 * inward, y - 11], [x, y - 7]], '#fbd083');
      }
      buildGoal(x, inward);
    }
  }

  function buildStadium() {
    const g = backdrop;
    box(g, 0, 0, width, height, '#16221f');
    buildStands();
    panel(g, 98, 152, 1084, 455, 10, '#294a35', '#4c6548');
    const length = P.right - P.left;
    const breadth = P.bottom - P.top;
    const stripe = length / 12;
    for (let i = 0; i < 12; i++) {
      box(g, P.left + i * stripe, P.top, stripe + 0.5, breadth, i % 2 ? '#42754b' : '#4c8352');
    }

    const sunset = g.createLinearGradient(99, 165, 1100, 580);
    sunset.addColorStop(0, '#f8d98343');
    sunset.addColorStop(0.43, '#d8cc7915');
    sunset.addColorStop(1, '#11291f46');
    box(g, 99, 164, 1082, 432, sunset);
    g.save();
    g.beginPath();
    g.rect(P.left, P.top, length, breadth);
    g.clip();
    for (let i = 0; i < 10600; i++) {
      box(g, P.left + random() * length, P.top + random() * breadth, 1 + random() * 4, 0.6,
        random() < 0.48 ? '#e8e9af18' : '#11292020');
    }
    for (let x = 1010; x < 1400; x += 63) {
      shape(g, [[x, P.top], [x + 12, P.top], [x + 180, P.bottom], [x + 150, P.bottom]], '#14261f10');
    }
    g.restore();
    markPitch();

    const vignette = g.createRadialGradient(640, 354, 240, 640, 354, 697);
    vignette.addColorStop(0, '#0a171700');
    vignette.addColorStop(0.73, '#0717170b');
    vignette.addColorStop(1, '#07171784');
    box(g, 0, 88, width, 565, vignette);
  }

  function drawCrowd(frame, goalAge) {
    const celebrating = goalAge !== null;
    const crestX = -130 + goalAge / CELEBRATION_TICKS * (width + 260);
    for (const fan of crowd) {
      const jump = Math.max(0, Math.sin(frame * (celebrating ? 0.18 : 0.062) + fan.beat));
      const wave = celebrating ? Math.max(0, 1 - Math.abs(fan.x - crestX) / 130) : 0;
      const y = fan.y - jump * (celebrating ? 3.4 : 1.5) - wave * wave * 9;
      disc(ctx, fan.x, y + 1.5, fan.size + 0.25, '#0c211b8f');
      disc(ctx, fan.x, y, fan.size, fan.fill);
    }
  }

  function shadow(x, y, w, h, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const shade = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    shade.addColorStop(0, `rgba(11,25,18,${opacity})`);
    shade.addColorStop(1, '#101f1800');
    disc(ctx, 0, 0, 1, shade);
    ctx.restore();
  }

  function drawLane(ball) {
    if (!ball.through || !ball.passTo || ball.owner || ball.age > 20) return;
    const { from, to } = ball.through;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const dx = (to.x - from.x) / length;
    const dy = (to.y - from.y) / length;
    const opacity = 0.52 * (21 - ball.age) / 21;
    const trace = `rgba(255,239,191,${opacity})`;
    ctx.beginPath();
    for (let i = 0; i < length; i += 13) {
      const end = Math.min(i + 7, length);
      ctx.moveTo(from.x + dx * i, from.y + dy * i);
      ctx.lineTo(from.x + dx * end, from.y + dy * end);
    }
    paint(ctx, null, trace, 2);
    disc(ctx, to.x, to.y, 7, null, trace, 1.5);
  }

  function drawDive(keeper) {
    const { x, y, dir, diveDir } = keeper;
    const facing = Math.atan2(diveDir * 14, dir * 9);
    shadow(x + 6, y + 11, 34, 12, 0.55);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(facing);
    line(ctx, -21, -4, -11, -3, '#443d2c', 6);
    line(ctx, -20, 5, -12, 4, '#443d2c', 5);
    panel(ctx, -14, -8, 29, 16, 7, '#cf9e47', '#ffe6a2');
    line(ctx, 6, -4, 23, -9, '#e6b85d', 5);
    line(ctx, 7, 4, 23, 7, '#f3cb6f', 5);
    disc(ctx, 24, -9, 3.8, '#fff0c9');
    disc(ctx, 24, 7, 3.8, '#fff0c9');
    disc(ctx, 14, 0, 5, '#f6d498');
    ctx.restore();
  }

  function drawPlayer(player, world) {
    if (player.keeper && player.dive) {
      drawDive(player);
      return;
    }
    const { x, y, fx, fy } = player;
    const ada = player === world.player;
    const rim = player.keeper ? '#ffe6a2' : shirt[player.team];
    const shades = player.keeper ? ['#f3cb6f', '#cf9e47', '#896333']
      : player.team ? ['#79c5d9', '#408da9', '#235069'] : ['#fa8772', '#d94e40', '#9b312c'];
    shadow(x + 8, y + 10, 27, 13, 0.56);
    if (ada) {
      disc(ctx, x, y, 22, '#ffe4a430', '#fff4ca', 2);
      disc(ctx, x, y, 25, null, '#ffe3a165');
      shape(ctx, [[x - 7, y - 34], [x + 7, y - 34], [x, y - 25]], color.gold);
    } else if (world.ball.owner === player) {
      disc(ctx, x, y, 19, null, '#fff1be78', 1.5);
    }

    const wash = ctx.createLinearGradient(x - 10, y - 13, x + 10, y + 13);
    shades.forEach((shade, i) => wash.addColorStop(i / 2, shade));
    disc(ctx, x, y, 14.5, '#2d3327', '#243e30', 1.5);
    disc(ctx, x, y - 1, 12.6, wash, rim, 1.5);
    ctx.beginPath();
    ctx.arc(x, y - 1, 10, Math.PI * 1.12, Math.PI * 1.78);
    paint(ctx, null, '#fff4cb99', 1.35);
    label(player.number, x, y, 11.5, '#fff7e1', { ...digits, weight: 800 });
    line(ctx, x + fx * 12, y + fy * 12, x + fx * 20, y + fy * 20, ada ? color.gold : '#f3e5c4', 2.1);
    if (player.call && world.phase === 'play') {
      disc(ctx, x, y - 25, 3, '#f4d993');
      disc(ctx, x, y - 25, 6 + (world.frame % 45) / 15, null, '#f4d9937a');
      label(player.name.toUpperCase(), x, y - 39, 9, '#fff2cb', { ...centered, ...tracked });
    }
    if (ada) {
      panel(ctx, x - 33, y + 24, 66, 18, 4, '#1b3028eb', '#e8c77c80');
      label(`09  ${player.name.toUpperCase()}`, x, y + 33, 9.5, '#fff0c5', { ...digits, spacing: 0.5 });
    }
  }

  function drawPower(world) {
    const { charge, player, phase, ball, paused } = world;
    if (phase !== 'play' || paused || ball.owner !== player || charge <= 0) return;
    const size = 64;
    const left = player.x - size / 2;
    const y = player.y - 52;
    const fill = charge < 1 / 3 ? '#6ee7a2' : charge < 2 / 3 ? '#ffca63' : '#ff685d';
    panel(ctx, left - 3, y - 3, size + 6, 16, 7, color.board, color.paper);
    panel(ctx, left, y, size, 10, 4, '#43534a');
    panel(ctx, left, y, size * charge, 10, 4, fill);
    for (const fraction of [1 / 3, 2 / 3]) box(ctx, left + size * fraction, y + 2, 1, 6, '#172623b0');
  }

  function drawBall(ball, celebrating) {
    shadow(ball.x + 4, ball.y + 5, 13, 8, 0.82);
    if (celebrating) disc(ctx, ball.x, ball.y, 13, '#ffd47838', '#ffe2a592', 1.5);
    disc(ctx, ball.x, ball.y, 7.3, '#fbf3d8', '#263b33', 1.2);
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.spin);
    const pentagon = Array.from({ length: 5 }, (_, i) => {
      const angle = i * Math.PI * 2 / 5;
      return [Math.cos(angle) * 2.2, Math.sin(angle) * 2.2];
    });
    shape(ctx, pentagon, '#283b34');
    for (let i = 0; i < 5; i++) {
      ctx.rotate(Math.PI * 2 / 5);
      shape(ctx, [[3.8, -1.1], [5.2, -1.4], [6, -0.2], [5.3, 1.4], [4, 1]], '#283b34');
    }
    ctx.restore();
  }

  function drawScoreboard(world, title) {
    box(ctx, 0, 0, width, 94, color.board);
    line(ctx, 28, 14, 1252, 14, '#53634b');
    line(ctx, 28, 93, 1252, 93, color.edge);
    shape(ctx, [[44, 57], [63, 34], [82, 57]], null, color.gold, 1.4);
    disc(ctx, 63, 52, 6, color.gold);
    line(ctx, 41, 61, 85, 61, color.gold);
    label('RIVERSIDE GROUND', 96, 43, 12, color.paper, tracked);
    label('GOLDEN HOUR SOCCER', 96, 62, 8.5, color.quiet, tracked);
    for (const x of [257, 1023]) line(ctx, x, 29, x, 77, '#546650');

    const clubs = [['RIVERSIDE', 'ROVERS', 314, 339], ['HARBOR', 'CITY', 966, 941]];
    for (const [side, [first, second, badgeX, x]] of clubs.entries()) {
      crest(badgeX, 53, side, 32);
      const style = { ...tracked, align: side ? 'right' : 'left' };
      label(first, x, 43, 15, color.paper, style);
      label(second, x, 64, 13, shirt[side], style);
    }

    panel(ctx, 512, 25, 256, 54, 8, '#101d1c', '#425447');
    for (const [side, x] of [517, 705].entries()) {
      panel(ctx, x, 30, 58, 44, 5, side ? '#233c42' : '#3e2925');
      label(world.scores[side], x + 29, 52, 29, color.paper, digits);
    }
    label(clock(world.ticks), 640, 46, 23, color.gold, digits);
    const phase = title ? 'MATCH CLOCK' : { kickoff: 'KICKOFF', play: 'LIVE', goal: 'GOAL!', end: 'FULL TIME' }[world.phase];
    const goal = world.phase === 'goal';
    if (goal) panel(ctx, 602, 58, 76, 15, 4, world.timer % 24 > 9 ? color.gold : '#c28f55');
    label(phase, 640, 66, 9, goal ? color.ink : color.quiet, { ...centered, ...tracked });

    label('SHOT ATTEMPTS', 1050, 41, 9.5, color.quiet, tracked);
    label(world.shots[0], 1062, 63, 17, color.red, digits);
    label('·', 1087, 62, 17, color.quiet, centered);
    label(world.shots[1], 1112, 63, 17, color.blue, digits);
  }

  function drawPressure(level) {
    panel(ctx, 538, 98, 204, 25, 6, '#122321f0', '#b8a36b99');
    label('HARBOUR PRESSURE', 550, 110.5, 9, color.paper, { ...tracked, spacing: 0.85 });
    for (const [i, fill] of ['#79d69a', '#f7bf65', '#ef6a55'].entries()) {
      panel(ctx, 664 + i * 23, 106, 19, 9, 2, i < level ? fill : '#3d5146');
    }
  }

  function drawFeed(feed) {
    if (!feed.length) return;
    const h = 18 * feed.length + 12;
    const top = 642 - h;
    panel(ctx, 29, top, 264, h, 6, '#142823f2', '#c7ad6e99');
    for (const [i, entry] of feed.entries()) {
      const y = top + 15 + i * 18;
      label(entry.clock, 43, y, 10, color.gold, { family: 'monospace', weight: 700 });
      label(entry.text, 88, y, 11, color.paper);
    }
  }

  function drawFooter(world, muted, title) {
    box(ctx, 0, 650, width, 70, color.board);
    line(ctx, 29, 650, 1251, 650, '#a8925e99');
    const owner = world.ball.owner;
    const possession = title ? 'Riverside kickoff' : world.phase === 'goal' ? 'Ball in the net'
      : owner ? `${owner.name}  /  ${owner.team ? 'Harbor' : 'Rovers'}` : 'Loose ball';
    disc(ctx, 48, 677, 4, owner ? shirt[owner.team] : color.gold);
    label('POSSESSION', 62, 676, 9, color.quiet, tracked);
    label(possession, 62, 696, 13, color.paper, { weight: 700 });
    const controls = [
      [245, 'WASD / ARROWS', 'Move  ·  Click to steer'],
      [438, 'SPACE / X', 'Hold, then release to shoot'],
      [629, 'Z / CLICK', 'Pass  ·  Call for the ball'],
      [827, 'P / ESC', 'Pause match'],
      [1024, 'M', muted ? 'Sound off' : 'Sound on'],
    ];
    for (const [x, key, action] of controls) {
      line(ctx, x, 668, x, 703, '#50614e');
      label(key, x + 23, 676, 10, color.gold, tracked);
      label(action, x + 23, 696, 12, color.paper, { weight: 500 });
    }
  }

  function button(value, x, y, w) {
    panel(ctx, x, y, w, 29, 5, color.gold);
    label(value, x + w / 2, y + 14.5, 10, color.ink, { ...tracked, ...centered });
  }

  function drawTitle() {
    panel(ctx, 154, 206, 439, 357, 12, '#0b1c1ba8');
    const wash = ctx.createLinearGradient(155, 194, 550, 553);
    wash.addColorStop(0, '#325043');
    wash.addColorStop(0.53, '#192d29');
    wash.addColorStop(1, '#10221f');
    panel(ctx, 144, 194, 439, 357, 10, wash, '#ebc473');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(144, 194, 439, 357, 10);
    ctx.clip();
    for (const r of [50, 67, 83, 103, 126]) disc(ctx, 568, 239, r, null, '#e8c57c24');
    box(ctx, 145, 195, 4, 353, color.gold);
    ctx.restore();
    disc(ctx, 173, 224, 3.2, color.gold);
    label('GOLDEN HOUR SOCCER', 186, 224, 11, color.gold, { ...tracked, spacing: 2.7 });
    label('Riverside', 169, 277, 60, color.paper, { ...display, align: 'left', italic: false });
    label('Rovers', 167, 331, 69, color.gold, { ...display, align: 'left' });
    line(ctx, 170, 373, 553, 373, '#9aa38177');
    crest(190, 404, 1, 27);
    label('VS  HARBOR CITY', 216, 405, 13, color.paper, tracked);
    button('ENTER  /  KICK OFF', 170, 438, 231);
    label('5-A-SIDE  /  90 SECONDS', 170, 503, 10, color.quiet, tracked);
    label('ARROWS TO MOVE  ·  HOLD SPACE TO SHOOT', 170, 524, 9, color.paper, { ...tracked, spacing: 0.7 });
  }

  function drawGoal(world) {
    const { side, scorer } = world.lastGoal;
    for (const piece of world.particles) {
      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.angle);
      box(ctx, -piece.size / 2, -2, piece.size, Math.max(2.4, piece.size / 2), confetti[side][piece.color]);
      ctx.restore();
    }
    shape(ctx, [[390, 208], [890, 208], [873, 326], [407, 326]], '#102221b5');
    shape(ctx, [[380, 199], [900, 199], [879, 313], [401, 313]], '#142c28', color.gold, 1.5);
    line(ctx, 390, 206, 890, 206, shirt[side], 2);
    crest(439, 255, side, 45);
    crest(841, 255, side, 45);
    label('GOAL!', 640, 247, 60, color.gold, display);
    label(`${scorer.toUpperCase()}  /  ${teams[side].name.toUpperCase()}`, 640, 287, 11, color.paper,
      { ...centered, ...tracked, spacing: 2.5 });
  }

  function drawInterruption(world) {
    const paused = world.paused;
    panel(ctx, 521, 220, 238, 112, 10, '#142823f5', '#e8bf70');
    label(paused ? 'MATCH PAUSED' : 'KICKOFF', 640, 244, 10, color.gold, { ...tracked, ...centered });
    label(paused ? 'Back to play' : Math.ceil(world.timer / 60), 640, 282, paused ? 28 : 50, color.paper, display);
    if (paused) label('P OR ESC TO RESUME', 640, 312, 9, color.quiet, { ...tracked, ...centered });
  }

  function drawFinal(world) {
    const [home, away] = world.finalScore;
    const winner = home === away ? 'Draw' : home > away ? 'Rovers win' : 'Harbor City win';
    const cx = 418;
    panel(ctx, cx - 240, 204, 480, 345, 11, '#0e211eb8');
    panel(ctx, cx - 250, 194, 500, 345, 10, '#172d28', '#efd083');
    line(ctx, cx - 229, 211, cx + 229, 211, '#b49a5b');
    label('FULL TIME', cx, 235, 12, color.gold, { ...centered, ...tracked, spacing: 4 });
    label(winner, cx, 277, 42, color.paper, display);
    for (const [side, offset] of [-1, 1].entries()) {
      crest(cx + offset * 137, 345, side, 46);
      label(world.finalScore[side], cx + offset * 60, 345, 64, color.paper, digits);
    }
    label('–', cx, 341, 38, color.gold, centered);
    line(ctx, cx - 215, 391, cx + 215, 391, '#ac9e6178');
    label('BEST GOAL', cx, 418, 9, color.gold, { ...centered, ...tracked, spacing: 2.5 });
    const best = world.best;
    label(best ? `${best.scorer}  /  ${teams[best.side].name}  /  ${clock(best.ticks)} left` : 'No goals scored',
      cx, 444, 14, color.paper, { ...centered, weight: 650 });
    button('ENTER  /  PLAY AGAIN', cx - 116, 477, 232);
  }

  function fitCanvas() {
    const ratio = window.devicePixelRatio || 1;
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (!w || !h) return false;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const scale = Math.min(w / width, h / height);
    view = { ratio, scale, x: (w - width * scale) / 2, y: (h - height * scale) / 2 };
    ctx.resetTransform();
    box(ctx, 0, 0, w, h, '#121b1a');
    ctx.setTransform(scale, 0, 0, scale, view.x, view.y);
    return true;
  }

  function draw(world, title, muted, frame = world.frame) {
    if (!fitCanvas()) return;
    const celebrating = !title && world.phase === 'goal';
    ctx.drawImage(stadium, 0, 0);
    drawCrowd(frame, celebrating ? CELEBRATION_TICKS - world.timer : null);
    if (world.phase === 'play') drawLane(world.ball);
    for (const player of [...world.players].sort((a, b) => a.y - b.y)) drawPlayer(player, world);
    drawBall(world.ball, celebrating);
    drawPower(world);

    if (title) drawTitle();
    else if (world.paused || world.phase === 'kickoff') drawInterruption(world);
    else if (celebrating) drawGoal(world);
    else if (world.phase === 'end') drawFinal(world);
    drawScoreboard(world, title);
    drawPressure(world.pressure);
    if (!title) drawFeed(world.feed);
    drawFooter(world, muted, title);
  }

  function point(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) * view.ratio - view.x) / view.scale,
      y: ((event.clientY - bounds.top) * view.ratio - view.y) / view.scale,
    };
  }

  buildStadium();
  return { draw, point };
}
