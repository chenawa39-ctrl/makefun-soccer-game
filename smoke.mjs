import assert from 'node:assert/strict';
import Soccer from './game/src/world.js';
import shots from './game/src/shots.js';

const world = Soccer.createWorld(1);
const pilot = shots.createPilot(world);
const phases = new Set();
const sounds = new Set();
let ticksAtGoal = null;

assert.equal(world.phase, 'kickoff');
assert.equal(world.ticks, 5400);
assert.equal(world.players.length, 10);
for (let frame = 0; frame < 18000 && world.phase !== 'end'; frame++) {
  phases.add(world.phase);
  world.step(frame % 900 < 620 ? {} : pilot());
  for (const sound of world.events) sounds.add(sound);
  if (world.phase === 'goal') {
    if (ticksAtGoal !== null) assert.equal(world.ticks, ticksAtGoal);
    ticksAtGoal = world.ticks;
    assert.ok(world.ball.x < Soccer.P.left || world.ball.x > Soccer.P.right);
  } else ticksAtGoal = null;
}

assert.deepEqual([...phases], ['kickoff', 'play', 'goal']);
assert.ok(world.goals.length > 0);
assert.ok(sounds.has('goal') && sounds.has('final'));
assert.equal(world.ticks, 0);
assert.equal(world.phase, 'end');
assert.deepEqual(world.finalScore, world.scores);
assert.equal(world.scores[0] + world.scores[1], world.goals.length);
const result = world.finalScore.join('–');

world.restart();
assert.equal(world.phase, 'kickoff');
assert.equal(world.timer, 180);
assert.equal(world.ticks, 5400);
assert.deepEqual(world.scores, [0, 0]);
assert.deepEqual(world.shots, [0, 0]);
assert.equal(world.finalScore, null);

const first = Soccer.createWorld(1);
const second = Soccer.createWorld(1);
shots.stageShot('goal', first);
shots.stageShot('goal', second);
assert.equal(first.phase, 'goal');
assert.equal(first.lastGoal.scorer, 'Ada');
assert.deepEqual(first.ball, second.ball);
assert.deepEqual(first.particles, second.particles);
console.log(`PASS: kickoff → goals → 00:00 → full time (${result}) → kickoff. Seeded goal replay is repeatable.`);
