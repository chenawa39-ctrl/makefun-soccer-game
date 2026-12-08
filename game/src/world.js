/* The browser and Node smoke test run the same fixed-step match. */
const Soccer = (() => {
  const P = { left: 119, right: 1161, top: 171, bottom: 589, x: 640, y: 380, mouth: 57, depth: 32 };
  const STEP = 1 / 60;
  const MATCH_TICKS = 90 * 60;
  const PLAYER_RADIUS = 13;
  const DRAG = 0.989;
  const CELEBRATION_TICKS = 148;
  const teams = [
    { name: 'Riverside Rovers', dir: 1, names: ['Ada', 'Ben', 'Cleo', 'Dan', 'Eli', 'Finn'], numbers: [9, 7, 11, 4, 8, 1] },
    { name: 'Harbor City', dir: -1, names: ['Gus', 'Hal', 'Ivy', 'Jay', 'Kim', 'Lou'], numbers: [10, 6, 8, 5, 7, 1] },
  ];
  const slots = [[55, 0], [192, -120], [157, 116], [303, 10], [501, 0]];
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const fieldX = x => clamp(x, P.left + PLAYER_RADIUS, P.right - PLAYER_RADIUS);
  const fieldY = y => clamp(y, P.top + PLAYER_RADIUS, P.bottom - PLAYER_RADIUS);

  function unit(x, y) {
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length };
  }

  function segmentDistance(point, start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    if (!lengthSquared) return distance(point, start);
    const t = clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared, 0, 1);
    return Math.hypot(point.x - start.x - t * dx, point.y - start.y - t * dy);
  }

  function randomFrom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let hash = Math.imul(state ^ (state >>> 15), 1 | state);
      hash ^= hash + Math.imul(hash ^ (hash >>> 7), 61 | hash);
      return ((hash ^ (hash >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createWorld(seed = 1) {
    const world = { step, restart };
    let squads;
    let flightNumber;

    function formation(side) {
      const { names, numbers, dir } = teams[side];
      return slots.map(([back, wide], slot) => {
        const keeper = slot === 4;
        const index = keeper ? 5 : slot === 3 && world.round % 2 ? 4 : slot;
        const x = P.x - back * dir;
        const y = P.y + wide * dir;
        return {
          team: side, slot, dir, keeper, name: names[index], number: numbers[index],
          x, y, homeX: x, homeY: y, fx: dir, fy: 0, call: false, cooldown: 0,
          dive: 0, diveDir: 0, diveFlight: 0, diveRecovery: 0,
        };
      });
    }

    function kickoff(side) {
      squads = teams.map((_, team) => formation(team));
      world.players = squads.flat();
      world.player = squads[0][0];
      world.phase = 'kickoff';
      world.timer = 180;
      world.charge = 0;
      const owner = squads[side][0];
      owner.x = P.x - 19 * owner.dir;
      world.ball = {
        x: P.x, y: P.y, vx: 0, vy: 0, owner, lock: 0, spin: 0, last: null,
        passTo: null, through: null, flight: 0, age: 0, launchSpeed: 0,
      };
    }

    function restart() {
      flightNumber = 0;
      Object.assign(world, {
        random: randomFrom(seed), ticks: MATCH_TICKS, frame: 0, round: 0,
        scores: [0, 0], shots: [0, 0], goals: [], lastGoal: null, best: null, finalScore: null,
        events: [], feed: [], particles: [], paused: false, pressure: 0,
      });
      kickoff(0);
    }

    function updatePressure() {
      const stage = Number(world.ticks <= 60 * 60) + Number(world.ticks <= 30 * 60);
      world.pressure = stage + Number(world.scores[1] < world.scores[0]);
    }

    function move(player, dx, dy, speed) {
      const gap = Math.hypot(dx, dy);
      if (gap < 0.02) return;
      const stride = Math.min(gap, speed * STEP);
      player.fx = dx / gap;
      player.fy = dy / gap;
      player.x = fieldX(player.x + player.fx * stride);
      player.y = fieldY(player.y + player.fy * stride);
    }

    function kick(player, target, speed, receiver = null, through = null) {
      const ball = world.ball;
      const aim = unit(target.x - player.x, target.y - player.y);
      Object.assign(ball, {
        x: player.x + aim.x * 15, y: player.y + aim.y * 15, vx: aim.x * speed, vy: aim.y * speed,
        owner: null, last: player, lock: 10, passTo: receiver, through,
        flight: ++flightNumber, age: 0, launchSpeed: speed,
      });
      player.fx = aim.x;
      player.fy = aim.y;
      player.cooldown = player.team === 1 && !receiver ? 42 - world.pressure * 5 : 42;
      world.charge = 0;
      if (!receiver) world.shots[player.team]++;
      world.events.push('kick');
    }

    function pass(player, receiver) {
      kick(player, receiver, Math.max(310, distance(player, receiver) * 1.9), receiver);
    }

    function facingMate(player) {
      let closest = Infinity;
      let receiver = null;
      for (const mate of squads[player.team]) {
        if (mate === player) continue;
        const gap = distance(player, mate);
        const facing = (mate.x - player.x) * player.fx + (mate.y - player.y) * player.fy;
        if (gap < closest && facing > gap * 0.12) {
          closest = gap;
          receiver = mate;
        }
      }
      return receiver;
    }

    function throughBall(carrier) {
      let choice = null;
      let bestGain = 0;
      for (const runner of squads[carrier.team]) {
        const ahead = (runner.x - carrier.x) * carrier.dir;
        if (runner.keeper || runner.cooldown || ahead < 24 || runner.fx * carrier.dir < 0.35) continue;

        const target = { x: fieldX(runner.x + carrier.dir * 52), y: fieldY(runner.y + runner.fy * 29) };
        if ((target.x - runner.x) * carrier.dir < 24) continue;
        const length = distance(carrier, target);
        if (length > 325) continue;

        // Deliver on the frame the runner can reach the spot, with time to spare to take a touch.
        const arrival = Math.max(18, Math.ceil(distance(runner, target) / (189 * STEP)) + 3);
        const travelPerSpeed = STEP * (1 - DRAG ** arrival) / (1 - DRAG);
        const speed = Math.max(260, (length - 15) / travelPerSpeed);
        if (speed > 650) continue;
        if (squads[1 - carrier.team].some(opponent => segmentDistance(opponent, carrier, target) < 45)) continue;

        const gain = (target.x - carrier.x) * carrier.dir - length * 0.22;
        if (gain > bestGain) {
          bestGain = gain;
          choice = { runner, target, speed };
        }
      }
      if (!choice) return false;
      const { runner, target, speed } = choice;
      kick(carrier, target, speed, runner, {
        from: { x: carrier.x, y: carrier.y },
        to: target,
      });
      return true;
    }

    function tendGoal(keeper, ball) {
      if (keeper.dive) {
        move(keeper, keeper.homeX - keeper.x, keeper.diveDir * 40, 160);
        return;
      }
      if (keeper.diveRecovery) return;

      const hostile = !ball.owner && ball.last?.team !== keeper.team && ball.vx * keeper.dir < -155;
      const time = hostile ? (keeper.homeX - ball.x) / ball.vx : -1;
      const predictedY = ball.y + ball.vy * time;
      if (time >= 0 && Math.abs(predictedY - P.y) <= P.mouth + 4 && keeper.diveFlight !== ball.flight) {
        const pace = clamp((ball.launchSpeed - 400) / 600, 0, 1);
        const reaction = 4 + Math.round(pace * 9);
        const window = 10 - Math.round(pace * 5);
        if (ball.age >= reaction && time <= window * STEP && Math.abs(predictedY - keeper.y) > 12) {
          keeper.dive = window + 2;
          keeper.diveDir = Math.sign(predictedY - keeper.y);
          keeper.diveFlight = ball.flight;
          keeper.diveRecovery = keeper.dive + 9;
          return;
        }
      }

      // Hold a shallow angle on the player who struck the ball until the dive starts.
      const referenceY = hostile ? ball.last?.y ?? ball.y : ball.y;
      const stanceY = P.y + clamp((referenceY - P.y) * 0.23, -P.mouth + 6, P.mouth - 6);
      move(keeper, keeper.homeX - keeper.x, stanceY - keeper.y, 116);
      keeper.fx = keeper.dir;
      keeper.fy = 0;
    }

    function carryBall(player, input) {
      const range = Math.abs((player.dir === 1 ? P.right + 12 : P.left - 12) - player.x);
      const pressure = player.team === 1 ? world.pressure : 0;
      const ada = world.player;
      const canPassToAda = player.team === 0 && distance(player, ada) < 265;
      const marker = squads[1 - player.team].find(opponent => !opponent.keeper && distance(opponent, player) < 56);

      if (!player.cooldown) {
        if (canPassToAda && (input.pass || input.requestPass)) {
          pass(player, ada);
          return;
        }
        if (range < 260 + pressure * 26 && Math.abs(player.y - P.y) < 136 + pressure * 6) {
          const corner = player.y < P.y ? 47 : -47;
          const x = player.dir === 1 ? P.right + 12 : P.left - 12;
          kick(player, { x, y: P.y + corner + (world.random() - 0.5) * 12 }, 585);
          return;
        }
        if (throughBall(player)) return;
        if (canPassToAda && marker && range > 280 && ada.x > player.x + 48) {
          pass(player, ada);
          return;
        }
      }

      const dodge = marker ? Math.sign(player.y - marker.y || player.dir) * 45 : 0;
      move(player, player.dir * 90, (P.y - player.y) * 0.55 + dodge, 150);
    }

    function receivePass(player, ball) {
      // Wait in the lead space until the ball is close, then play the moving ball.
      const spot = ball.through?.to;
      const lead = spot && (spot.x - ball.x) * player.dir > 24;
      const x = lead ? spot.x : ball.x + ball.vx * 0.09;
      const y = lead ? spot.y : ball.y + ball.vy * 0.09;
      move(player, x - player.x, y - player.y, spot ? 189 : 177);
    }

    function outfield(player, pressurePlayer, input) {
      const ball = world.ball;
      if (ball.owner === player) {
        carryBall(player, input);
        return;
      }
      if (!ball.owner && ball.passTo === player) {
        receivePass(player, ball);
        return;
      }

      const attacking = ball.owner?.team === player.team;
      const defendingLead = player.team === 1 && world.ticks <= 30 * 60 && world.scores[1] > world.scores[0];
      const drop = defendingLead && (attacking || player !== pressurePlayer) ? 36 : 0;
      if (player === pressurePlayer && !attacking) {
        const base = ball.owner ? (player.team === 1 ? 198 : 192) : 181;
        const boost = player.team === 1 ? world.pressure * 11 : 0;
        move(player, ball.x + ball.vx * 0.10 - player.x, ball.y + ball.vy * 0.10 - player.y, base + boost);
        return;
      }

      const supportX = ball.x + player.dir * (player.slot === 3 ? -145 : 159);
      const supportY = P.y + (player.slot % 2 ? -1 : 1) * (player.slot === 3 ? 70 : 126) * player.dir;
      const mark = squads[1 - player.team][player.slot];
      const x = attacking ? player.homeX * 0.28 + supportX * 0.72
        : player.homeX * 0.62 + mark.x * 0.27 + ball.x * 0.11;
      const y = attacking ? supportY : player.homeY * 0.54 + mark.y * 0.29 + ball.y * 0.17;
      move(player, x - player.dir * drop - player.x, y - player.y, attacking ? 158 : 144);
      player.call = attacking && player.team === 0 && player.slot !== 3 &&
        Math.abs(player.y - ball.y) > 57 && distance(player, ball) < 325;
    }

    function controlAda(input) {
      const { ball, player } = world;
      if (input.x || input.y) move(player, (input.x || 0) * 100, (input.y || 0) * 100, 249);
      else if (input.target) move(player, input.target.x - player.x, input.target.y - player.y, 249);
      else if (!ball.owner && ball.through && ball.passTo === player) receivePass(player, ball);

      if (ball.owner !== player) {
        world.charge = 0;
        return;
      }
      if (input.charge) world.charge = Math.min(1, world.charge + STEP * 1.38);
      if (input.release) {
        const aim = Math.abs(player.fy) > 0.25 ? player.fy * 48 : (P.y - player.y) * 0.27;
        kick(player, { x: P.right + 2, y: P.y + aim }, 530 + world.charge * 520);
      } else if (input.pass) {
        const receiver = facingMate(player);
        if (receiver) pass(player, receiver);
      }
    }

    function separatePlayers() {
      const players = world.players;
      for (let i = 0; i < players.length - 1; i++) {
        const a = players[i];
        for (let j = i + 1; j < players.length; j++) {
          const b = players[j];
          const gap = distance(a, b);
          if (gap >= 25 || gap < 0.01) continue;
          const push = (25 - gap) * 0.47 / gap;
          const dx = (b.x - a.x) * push;
          const dy = (b.y - a.y) * push;
          if (!a.keeper) {
            a.x = fieldX(a.x - dx);
            a.y = fieldY(a.y - dy);
          }
          if (!b.keeper) {
            b.x = fieldX(b.x + dx);
            b.y = fieldY(b.y + dy);
          }
        }
      }
    }

    function updatePlayers(input) {
      const press = squads.map(squad => squad.filter(player => player !== world.player && !player.keeper)
        .reduce((closest, player) => distance(player, world.ball) < distance(closest, world.ball) ? player : closest));
      for (const player of world.players) {
        if (player.cooldown) player.cooldown--;
        if (player.dive) player.dive--;
        if (player.diveRecovery) player.diveRecovery--;
        player.call = false;
        if (player === world.player) controlAda(input);
        else if (player.keeper) tendGoal(player, world.ball);
        else outfield(player, press[player.team], input);
      }
      separatePlayers();
    }

    function takePossession(player, lock) {
      Object.assign(world.ball, { owner: player, last: player, vx: 0, vy: 0, lock, passTo: null, through: null });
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
      const challenger = squads[1 - owner.team].find(player => !player.keeper && !player.cooldown &&
        distance(player, owner) < 27 && distance(player, ball) < 29);
      if (!challenger) return;
      challenger.cooldown = 17;
      owner.cooldown = 32;
      takePossession(challenger, challenger === world.player ? 30 : 16);
    }

    function score(side, line) {
      const ball = world.ball;
      const scorer = !ball.last ? teams[side].name
        : ball.last.team === side ? ball.last.name : ball.last.name + ' (own goal)';
      const goal = { side, scorer, speed: Math.hypot(ball.vx, ball.vy), ticks: world.ticks };
      world.scores[side]++;
      world.lastGoal = goal;
      world.goals.push(goal);
      if (!world.best || goal.speed > world.best.speed) world.best = goal;
      world.phase = 'goal';
      world.timer = CELEBRATION_TICKS;
      world.events.push('goal');
      updatePressure();
      Object.assign(ball, { x: line + teams[side].dir * 21, vx: 0, vy: 0, passTo: null, through: null });

      world.particles = Array.from({ length: 88 }, (_, index) => ({
        x: P.x + (world.random() - 0.5) * 680,
        y: 204 + world.random() * 145,
        vx: (world.random() - 0.5) * 230,
        vy: -58 - world.random() * 150,
        angle: world.random() * Math.PI * 2,
        size: 3 + world.random() * 6,
        color: index % 5,
      }));
    }

    function keeperContact(keeper, start, end) {
      if (keeper.dive) {
        const gloves = { x: keeper.x + keeper.dir * 4, y: keeper.y + keeper.diveDir * 14 };
        return segmentDistance(gloves, start, end) < 20;
      }
      return segmentDistance(keeper, start, end) < (keeper.diveRecovery ? 12 : 17);
    }

    function clearAtGoal(ball, start, end) {
      for (const squad of squads) {
        const keeper = squad[4];
        if (ball.last === keeper || !keeperContact(keeper, start, end)) continue;
        const recipient = squad[end.y > P.y ? 1 : 2];
        const save = Math.hypot(ball.vx, ball.vy) > 175 && ball.last?.team !== keeper.team;
        pass(keeper, recipient);
        if (save) world.events.push('save');
        return true;
      }
      return false;
    }

    function rollBall(ball) {
      if (ball.lock > 0) ball.lock--;
      ball.age++;
      const start = { x: ball.x, y: ball.y };
      ball.x += ball.vx * STEP;
      ball.y += ball.vy * STEP;
      ball.spin += Math.hypot(ball.vx, ball.vy) * STEP / 11;

      const crossesLine = ball.x <= P.left || ball.x >= P.right;
      const line = clamp(ball.x, P.left, P.right);
      const end = crossesLine && ball.x !== start.x
        ? { x: line, y: start.y + (ball.y - start.y) * (line - start.x) / (ball.x - start.x) }
        : ball;
      if (clearAtGoal(ball, start, end)) return;
      if (crossesLine) {
        if (Math.abs(end.y - P.y) < P.mouth - 6) {
          ball.y = end.y;
          score(Number(line === P.left), line);
          return;
        }
        ball.x = line;
        ball.vx *= -0.82;
        ball.passTo = ball.through = null;
      }
      if (ball.y < P.top + 6 || ball.y > P.bottom - 6) {
        ball.y = clamp(ball.y, P.top + 6, P.bottom - 6);
        ball.vy *= -0.82;
        ball.passTo = ball.through = null;
      }
      ball.vx *= DRAG;
      ball.vy *= DRAG;
      const speed = Math.hypot(ball.vx, ball.vy);
      for (const player of world.players) {
        if (player.keeper || player.cooldown) continue;
        const receiver = ball.passTo === player;
        if ((!ball.lock || receiver) && (speed < 365 || receiver || player === world.player) &&
          distance(player, ball) < (receiver ? 24 : 19)) {
          takePossession(player, player === world.player ? 32 : 17);
          player.cooldown = 16;
          return;
        }
      }
    }

    function finish() {
      world.phase = 'end';
      world.finalScore = [...world.scores];
      world.events.push('final');
    }

    function celebrate() {
      for (const piece of world.particles) {
        piece.x += piece.vx * STEP;
        piece.y += piece.vy * STEP;
        piece.vy += 260 * STEP;
        piece.angle += 0.1;
      }
      if (--world.timer > 0) return;
      world.round++;
      if (world.ticks === 0) finish();
      else kickoff(1 - world.lastGoal.side);
    }

    function step(input = {}) {
      world.events.length = 0;
      if (world.paused || world.phase === 'end') return;
      world.frame++;
      switch (world.phase) {
        case 'kickoff':
          if (--world.timer === 0) {
            world.phase = 'play';
            world.ball.lock = 34;
            world.events.push('whistle');
          }
          break;
        case 'goal':
          celebrate();
          break;
        case 'play':
          world.ticks--;
          updatePressure();
          updatePlayers(input);
          if (world.ball.owner) dribble(world.ball);
          else rollBall(world.ball);
          if (world.ticks === 0 && world.phase === 'play') finish();
          break;
      }
    }

    restart();
    return world;
  }

  return { P, STEP, teams, createWorld, randomFrom, distance, clamp, CELEBRATION_TICKS };
})();

if (typeof module !== 'undefined') module.exports = Soccer;
