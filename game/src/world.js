/* The browser and Node smoke test run the same fixed-step match. */
const Soccer = (() => {
  const P = { left: 119, right: 1161, top: 171, bottom: 589, x: 640, y: 380, mouth: 57, depth: 32 };
  const STEP = 1 / 60;
  const TICKS = 90 * 60;
  const R = 13;
  const teams = [
    { name: 'Riverside Rovers', dir: 1, names: ['Ada', 'Ben', 'Cleo', 'Dan', 'Eli', 'Finn'], numbers: [9, 7, 11, 4, 8, 1] },
    { name: 'Harbor City', dir: -1, names: ['Gus', 'Hal', 'Ivy', 'Jay', 'Kim', 'Lou'], numbers: [10, 6, 8, 5, 7, 1] },
  ];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function unit(x, y) {
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length };
  }

  function randomFrom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value + 0x6d2b79f5) >>> 0;
      let hash = Math.imul(value ^ (value >>> 15), 1 | value);
      hash ^= hash + Math.imul(hash ^ (hash >>> 7), 61 | hash);
      return ((hash ^ (hash >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createWorld(seed = 1) {
    const world = { step, restart };

    function formation(side) {
      const team = teams[side];
      const slots = [[55, 0], [192, -120], [157, 116], [303, 10], [501, 0]];
      return slots.map(([dx, dy], slot) => {
        const index = slot === 4 ? 5 : slot === 3 && world.round % 2 ? 4 : slot;
        const x = P.x - dx * team.dir;
        const y = P.y + dy * team.dir;
        return {
          team: side, slot, dir: team.dir, name: team.names[index], number: team.numbers[index],
          keeper: slot === 4, x, y, homeX: x, homeY: y,
          fx: team.dir, fy: 0, cooldown: 0, dive: 0, call: false,
        };
      });
    }

    function restart() {
      Object.assign(world, {
        random: randomFrom(seed), scores: [0, 0], shots: [0, 0], ticks: TICKS,
        frame: 0, round: 0, goals: [], best: null, lastGoal: null, finalScore: null,
        events: [], paused: false, particles: [],
      });
      kickoff(0);
    }

    function kickoff(side) {
      world.phase = 'kickoff';
      world.timer = 180;
      world.players = [...formation(0), ...formation(1)];
      world.player = world.players[0];
      const receiver = world.players[side * 5];
      receiver.x = P.x - 19 * receiver.dir;
      world.ball = { x: P.x, y: P.y, vx: 0, vy: 0, owner: receiver, lock: 0, spin: 0, last: null, passTo: null };
      world.charge = 0;
    }

    function move(player, dx, dy, speed) {
      const amount = Math.min(Math.hypot(dx, dy), speed * STEP);
      if (amount < 0.02) return;
      const dir = unit(dx, dy);
      player.x = clamp(player.x + dir.x * amount, P.left + R, P.right - R);
      player.y = clamp(player.y + dir.y * amount, P.top + R, P.bottom - R);
      player.fx = dir.x;
      player.fy = dir.y;
    }

    function kick(player, target, speed, receiver = null) {
      const ball = world.ball;
      const dir = unit(target.x - player.x, target.y - player.y);
      ball.x = player.x + dir.x * 15;
      ball.y = player.y + dir.y * 15;
      ball.vx = dir.x * speed;
      ball.vy = dir.y * speed;
      ball.owner = null;
      ball.last = player;
      ball.lock = 10;
      ball.passTo = receiver;
      player.cooldown = 42;
      player.fx = dir.x;
      player.fy = dir.y;
      world.charge = 0;
      if (!receiver) world.shots[player.team]++;
      world.events.push('kick');
    }

    function pass(player, receiver) {
      kick(player, receiver, Math.max(310, distance(player, receiver) * 1.9), receiver);
    }

    function facingMate(player, teammates) {
      let best = null;
      let closest = Infinity;
      for (const mate of teammates) {
        if (mate === player) continue;
        const dir = unit(mate.x - player.x, mate.y - player.y);
        const gap = distance(player, mate);
        if (gap < closest && dir.x * player.fx + dir.y * player.fy > 0.12) {
          best = mate;
          closest = gap;
        }
      }
      return best;
    }

    function keeperAI(player, ball) {
      const line = player.homeX;
      const oncoming = !ball.owner && ball.last?.team !== player.team &&
        ball.vx * player.dir < -155 && Math.abs(ball.x - line) < 270;
      const flight = oncoming ? (line - ball.x) / ball.vx : 0;
      const predicted = ball.y + ball.vy * flight;
      const diving = flight > 0 && flight < 0.105 && Math.abs(predicted - P.y) < P.mouth + 4;
      const offset = diving ? predicted - P.y : ((oncoming ? ball.last?.y ?? ball.y : ball.y) - P.y) * 0.23;
      const target = P.y + clamp(offset, -P.mouth + 6, P.mouth - 6);
      if (diving) player.dive = 12;
      move(player, line - player.x, target - player.y, diving ? 155 : 116);
      player.fx = player.dir;
      player.fy = 0;
    }

    function outfieldAI(player, ball, press, input) {
      const goalX = player.dir === 1 ? P.right + 12 : P.left - 12;
      const range = Math.abs(goalX - player.x);
      if (ball.owner === player) {
        const ada = world.player;
        const teammate = player.team === 0 && distance(player, ada) < 265;
        if (teammate && !player.cooldown && (input.pass || input.requestPass)) {
          pass(player, ada);
        } else if (range < 260 && Math.abs(player.y - P.y) < 136 && !player.cooldown) {
          const corner = player.y < P.y ? 47 : -47;
          kick(player, { x: goalX, y: P.y + corner + (world.random() - 0.5) * 12 }, 585);
        } else {
          const nearby = world.players.find(p => p.team !== player.team && !p.keeper && distance(p, player) < 56);
          if (teammate && !player.cooldown && ada.x > player.x + 48 && nearby && range > 280) {
            pass(player, ada);
          } else {
            const dodge = nearby ? Math.sign(player.y - nearby.y || player.dir) * 45 : 0;
            move(player, player.dir * 90, (P.y - player.y) * 0.55 + dodge, 150);
          }
        }
        return;
      }
      if (ball.passTo === player && !ball.owner) {
        move(player, ball.x + ball.vx * 0.09 - player.x, ball.y + ball.vy * 0.09 - player.y, 177);
        return;
      }
      if (player === press && ball.owner?.team !== player.team) {
        move(player, ball.x + ball.vx * 0.10 - player.x, ball.y + ball.vy * 0.10 - player.y,
          ball.owner ? (player.team ? 198 : 192) : 181);
        return;
      }
      const attacking = ball.owner?.team === player.team;
      const supportX = ball.x + player.dir * (player.slot === 3 ? -145 : 159);
      const supportY = P.y + (player.slot % 2 ? -1 : 1) * (player.slot === 3 ? 70 : 126) * player.dir;
      const mark = world.players[(1 - player.team) * 5 + player.slot];
      const x = attacking ? player.homeX * 0.28 + supportX * 0.72
        : player.homeX * 0.62 + mark.x * 0.27 + ball.x * 0.11;
      const y = attacking ? supportY : player.homeY * 0.54 + mark.y * 0.29 + ball.y * 0.17;
      move(player, x - player.x, y - player.y, attacking ? 158 : 144);
      player.call = attacking && player.team === 0 && player.slot !== 3 &&
        Math.abs(player.y - ball.y) > 57 && distance(player, ball) < 325;
    }

    function separatePlayers() {
      for (let i = 0; i < world.players.length; i++) {
        const a = world.players[i];
        for (let j = i + 1; j < world.players.length; j++) {
          const b = world.players[j];
          const gap = distance(a, b);
          if (gap >= 25 || gap < 0.01) continue;
          const nudge = (25 - gap) * 0.47 / gap;
          const dx = (b.x - a.x) * nudge;
          const dy = (b.y - a.y) * nudge;
          if (!a.keeper) {
            a.x = clamp(a.x - dx, P.left + R, P.right - R);
            a.y = clamp(a.y - dy, P.top + R, P.bottom - R);
          }
          if (!b.keeper) {
            b.x = clamp(b.x + dx, P.left + R, P.right - R);
            b.y = clamp(b.y + dy, P.top + R, P.bottom - R);
          }
        }
      }
    }

    function updatePlayers(input) {
      const { ball, player } = world;
      const squads = [world.players.slice(0, 5), world.players.slice(5)];
      const press = squads.map(squad => squad.filter(p => p !== player && !p.keeper)
        .reduce((best, p) => distance(p, ball) < distance(best, ball) ? p : best));
      for (const p of world.players) {
        p.cooldown = Math.max(0, p.cooldown - 1);
        p.dive = Math.max(0, p.dive - 1);
        p.call = false;
        if (p !== player) {
          if (p.keeper) keeperAI(p, ball);
          else outfieldAI(p, ball, press[p.team], input);
          continue;
        }
        if (input.x || input.y) move(p, (input.x || 0) * 100, (input.y || 0) * 100, 249);
        else if (input.target) move(p, input.target.x - p.x, input.target.y - p.y, 249);
        if (ball.owner !== p) {
          world.charge = 0;
          continue;
        }
        if (input.charge) world.charge = Math.min(1, world.charge + STEP * 1.38);
        if (input.release) {
          const aim = Math.abs(p.fy) > 0.25 ? p.fy * 48 : (P.y - p.y) * 0.27;
          kick(p, { x: P.right + 2, y: P.y + aim }, 530 + world.charge * 520);
        } else if (input.pass) {
          const target = facingMate(p, squads[0]);
          if (target) pass(p, target);
        }
      }
      separatePlayers();
    }

    function score(side, line) {
      const b = world.ball;
      const scorer = b.last?.team === side ? b.last.name : b.last ? b.last.name + ' (own goal)' : teams[side].name;
      const goal = { side, scorer, speed: Math.hypot(b.vx, b.vy), ticks: world.ticks };
      world.scores[side]++;
      world.lastGoal = goal;
      world.goals.push(goal);
      if (!world.best || goal.speed > world.best.speed) world.best = goal;
      world.phase = 'goal';
      world.timer = 148;
      world.events.push('goal');
      b.x = line + teams[side].dir * 21;
      b.vx = 0;
      b.vy = 0;
      world.particles = Array.from({ length: 88 }, (_, i) => ({
        x: P.x + (world.random() - 0.5) * 680,
        y: 204 + world.random() * 145, vx: (world.random() - 0.5) * 230,
        vy: -58 - world.random() * 150, angle: world.random() * 6.28,
        color: i % 5, size: 3 + world.random() * 6,
      }));
    }

    function dribble(ball) {
      const owner = ball.owner;
      ball.x = clamp(owner.x + owner.fx * 17, P.left + 6, P.right - 6);
      ball.y = clamp(owner.y + owner.fy * 17, P.top + 6, P.bottom - 6);
      ball.spin += 0.12;
      if (ball.lock > 0) {
        ball.lock--;
        return;
      }
      const challenger = world.players.find(p => p.team !== owner.team && !p.keeper && !p.cooldown &&
        distance(p, owner) < 27 && distance(p, ball) < 29);
      if (!challenger) return;
      challenger.cooldown = 17;
      owner.cooldown = 32;
      ball.owner = challenger;
      ball.last = challenger;
      ball.lock = challenger === world.player ? 30 : 16;
    }

    function updateBall() {
      const b = world.ball;
      if (b.owner) {
        dribble(b);
        return;
      }
      if (b.lock > 0) b.lock--;
      b.x += b.vx * STEP;
      b.y += b.vy * STEP;
      b.spin += Math.hypot(b.vx, b.vy) * STEP / 11;
      if (b.x <= P.left || b.x >= P.right) {
        if (Math.abs(b.y - P.y) < P.mouth - 6) {
          score(b.x >= P.right ? 0 : 1, b.x >= P.right ? P.right : P.left);
          return;
        }
        b.x = clamp(b.x, P.left, P.right);
        b.vx *= -0.82;
      }
      if (b.y < P.top + 6 || b.y > P.bottom - 6) {
        b.y = clamp(b.y, P.top + 6, P.bottom - 6);
        b.vy *= -0.82;
      }
      b.vx *= 0.989;
      b.vy *= 0.989;
      const speed = Math.hypot(b.vx, b.vy);
      for (const p of world.players) {
        const gap = distance(p, b);
        if (p.keeper && gap < (p.dive ? 20 : 17) && b.last !== p) {
          const recipient = world.players[p.team * 5 + (b.y > P.y ? 1 : 2)];
          pass(p, recipient);
          if (speed > 175) world.events.push('save');
          p.dive = 17;
          return;
        }
        const receiver = b.passTo === p;
        if (!p.keeper && gap < (receiver ? 24 : 19) && (!b.lock || receiver) &&
          (speed < 365 || receiver || p === world.player) && !p.cooldown) {
          b.owner = p;
          b.last = p;
          b.passTo = null;
          b.vx = 0;
          b.vy = 0;
          b.lock = p === world.player ? 32 : 17;
          p.cooldown = 16;
          return;
        }
      }
    }

    function finish() {
      world.phase = 'end';
      world.finalScore = [...world.scores];
      world.events.push('final');
    }

    function step(input = {}) {
      world.events.length = 0;
      if (world.paused || world.phase === 'end') return;
      world.frame++;
      if (world.phase === 'kickoff') {
        if (--world.timer === 0) {
          world.phase = 'play';
          world.ball.lock = 34;
          world.events.push('whistle');
        }
        return;
      }
      if (world.phase === 'goal') {
        for (const p of world.particles) {
          p.x += p.vx * STEP;
          p.y += p.vy * STEP;
          p.vy += 260 * STEP;
          p.angle += 0.1;
        }
        if (--world.timer === 0) {
          world.round++;
          if (world.ticks === 0) finish();
          else kickoff(1 - world.lastGoal.side);
        }
        return;
      }
      world.ticks--;
      updatePlayers(input);
      updateBall();
      if (world.ticks === 0 && world.phase === 'play') finish();
    }

    restart();
    return world;
  }
  return { P, STEP, teams, createWorld, randomFrom, distance, clamp };
})();

if (typeof module !== 'undefined') module.exports = Soccer;
