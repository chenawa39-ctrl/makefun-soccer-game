/* The screenshot pilot only supplies the same movement and kick inputs a player can use. */
const shotRules = typeof module === 'undefined' ? Soccer : require('./world.js');

function createPilot(world) {
  return () => {
    const { player, ball } = world;
    const { P } = shotRules;
    if (world.phase !== 'play') return {};
    if (ball.owner !== player) {
      return { target: { x: ball.x + ball.vx * 0.17, y: ball.y + ball.vy * 0.17 }, requestPass: true };
    }
    const lane = P.y + (world.round % 2 === 0 ? -102 : 102);
    if (player.x < P.right - 258) {
      return { target: { x: P.right - 218, y: lane }, charge: true };
    }
    if (world.charge < 0.55) return { x: 1, charge: true };
    return { y: lane < P.y ? 1 : -1, release: true };
  };
}

function stageShot(name, world) {
  world.restart();
  const pilot = createPilot(world);
  const frames = { play: 410, goal: 12000, end: 18000 };
  for (let i = 0; i < (frames[name] ?? 0); i++) {
    world.step(name === "end" && i % 900 < 620 ? {} : pilot());
    if (name === 'goal' && world.phase === 'goal' && world.timer === 119) break;
    if (world.phase === 'end') break;
  }
}

if (typeof module !== 'undefined') module.exports = { createPilot, stageShot };
