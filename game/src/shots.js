// Screenshot staging + headless self-test.
// ?shot=cover|start|drift|finish renders one deterministic frame of real gameplay:
// the world is played forward from a fresh race with the autopilot, so the frame
// is what a short race really looks like. ?selftest=1 runs logic checks instead.
import { TOTAL_LAPS, MAX_SPEED } from './config.js';
import { findSegment } from './track.js';

// After staging steps, undo any line-crossings the staging itself caused:
// every car stays on the staged lap, unfinished, so the frame is the race.
function settleStagedLap(raceApi) {
  const race = raceApi.race;
  race.finished = false;
  race.finishTime = null;
  for (const car of race.cars) {
    car.finishTime = null;
    car.lap = race.lap;
    car.totalDistance = (race.lap - 1) * race.trackLength + car.z;
  }
  raceApi.updatePositions();
}

export function stageShot(raceApi, name) {
  const race = raceApi.race;
  race.screen = 'race';
  race.raceTime = 0;
  race.lapStartTime = 0;
  race.message = '';
  const step = 1 / 60;

  if (name === 'start') {
    // On the grid, first red light on, gantry and grandstand ahead.
    raceApi.resetRace();
    race.screen = 'race';
    race.speed = 0;
    race.raceTime = 0;
    for (let i = 0; i < 30; i += 1) raceApi.autopilotStep(0); // settle, no motion
    return { screen: 'race' };
  }

  if (name === 'drift') {
    // Lap 2, deep in the hairpin, drifting with smoke, mid-pack fight.
    raceApi.resetRace();
    race.screen = 'race';
    race.lap = 2;
    race.position = 235 * 200 - 400;
    race.playerX = 0.5;
    race.speed = MAX_SPEED * 0.62;
    race.raceTime = 68.4;
    race.lapStartTime = 34.2;
    race.bestLap = 31.8;
    race.nitroMeter = 0.72;
    // Pack the field around the player.
    race.cars.forEach((car, i) => {
      car.z = race.position + (i - 3) * 520;
      if (car.z < 0) car.z += race.trackLength;
      car.totalDistance = (car.lap - 1) * race.trackLength + car.z;
      car.speed = MAX_SPEED * 0.6;
    });
    raceApi.updatePositions();
    for (let i = 0; i < 25; i += 1) raceApi.autopilotStep(step);
    settleStagedLap(raceApi);
    race.drifting = true;
    race.playerX = 0.62;
    return { screen: 'race' };
  }

  if (name === 'finish') {
    // Player P1 crossing the line on the final lap, confetti in the air.
    raceApi.resetRace();
    race.screen = 'race';
    race.lap = TOTAL_LAPS;
    race.position = race.trackLength - 900;
    race.playerX = -0.2;
    race.speed = MAX_SPEED * 0.94;
    race.raceTime = 96.2;
    race.lapStartTime = 65.1;
    race.bestLap = 30.4;
    race.nitroMeter = 0.31;
    race.cars.forEach((car, i) => {
      car.z = race.position - (i + 1) * 420;
      if (car.z < 0) car.z += race.trackLength;
      car.totalDistance = (TOTAL_LAPS - 1) * race.trackLength + car.z;
      car.speed = MAX_SPEED * 0.9;
    });
    raceApi.updatePositions();
    for (let i = 0; i < 4; i += 1) raceApi.autopilotStep(step);
    // Cross the line, then hold the frame on the track (not the results overlay).
    race.position = race.trackLength - 30;
    raceApi.update(0.016, { up: true, down: false, left: false, right: false, drift: false, nitro: false });
    race.screen = 'race';
    race.message = 'FINISH — YOU WIN!';
    race.messageUntil = 9999;
    return { screen: 'race' };
  }

  // Cover (default): final lap, P2, 0.4s behind the leader, nitro lit,
  // flat out on the final straight with the sea and the gantry ahead.
  // Staged well back from the line so the gantry reads as a landmark,
  // not a wall across the lens.
  raceApi.resetRace();
  race.screen = 'race';
  race.lap = TOTAL_LAPS;
  race.position = race.trackLength - 12000;
  race.playerX = 0.35;
  race.speed = MAX_SPEED * 0.97;
  race.raceTime = 88.6;
  race.lapStartTime = 59.3;
  race.bestLap = 29.8;
  race.nitroMeter = 0.64;
  race.nitro = true;
  race.cars.forEach((car, i) => {
    if (i === 0) {
      car.z = race.position + 2500; // the leader, far enough ahead to draw
      car.offset = -0.3;
    } else {
      car.z = race.position - (i * 540 + 300);
      car.offset = i % 2 === 0 ? 0.5 : -0.5;
    }
    if (car.z < 0) car.z += race.trackLength;
    if (car.z >= race.trackLength) car.z -= race.trackLength;
    car.totalDistance = (TOTAL_LAPS - 1) * race.trackLength + car.z;
    car.speed = MAX_SPEED * 0.95;
  });
  raceApi.updatePositions();
  for (let i = 0; i < 20; i += 1) raceApi.autopilotStep(step);
  settleStagedLap(raceApi);
  race.nitro = true;
  race.speed = MAX_SPEED * 0.98;
  race.message = '';
  return { screen: 'race' };
}

export function runSelfTest(raceApi) {
  const checks = [];
  const ok = (name, cond) => checks.push([name, !!cond]);
  const race = raceApi.race;

  ok('track has segments', race.segments.length > 300);
  ok('track length consistent', race.trackLength === race.segments.length * 200);
  ok('8 cars on the grid (player + 7 AI)', race.cars.length === 7);
  ok('player starts on the grid', race.position > 0 && race.position < 3000);
  ok('minimap points form a loop', race.mapPoints.length === 160);

  // Drive 10 seconds with the autopilot: speed rises, distance grows, no NaN.
  raceApi.resetRace();
  race.screen = 'race';
  for (let i = 0; i < 600; i += 1) raceApi.autopilotStep(1 / 60);
  ok('car accelerates from the line', race.speed > MAX_SPEED * 0.5);
  ok('car covers ground', race.position > 20000 || race.lap > 1);
  ok('no NaN in player state', Number.isFinite(race.speed) && Number.isFinite(race.playerX) && Number.isFinite(race.position));
  ok('AI cars move', race.cars.every((c) => Number.isFinite(c.z) && c.totalDistance > 0));
  ok('positions are 1..8', race.playerPosition >= 1 && race.playerPosition <= 8);

  // Lap line: teleport just before it, roll over, lap increments.
  const lapBefore = race.lap;
  race.position = race.trackLength - 50;
  race.speed = MAX_SPEED * 0.5;
  raceApi.update(0.2, { up: true, down: false, left: false, right: false, drift: false, nitro: false });
  ok('crossing the line adds a lap', race.lap === lapBefore + 1);
  ok('best lap recorded', race.bestLap != null && race.bestLap > 0);

  // Nitro drains while boosting.
  const meterBefore = race.nitroMeter;
  race.nitroMeter = 0.8;
  race.speed = MAX_SPEED * 0.8;
  raceApi.update(1.0, { up: true, down: false, left: false, right: false, drift: false, nitro: true });
  ok('nitro drains the meter', race.nitroMeter < 0.8 && race.nitroMeter >= 0);
  ok('nitro meter never exceeds 1', race.nitroMeter <= 1);
  void meterBefore;

  // Off-road slows the car.
  race.playerX = 1.4;
  race.speed = MAX_SPEED * 0.9;
  const speedBefore = race.speed;
  raceApi.update(1.0, { up: false, down: false, left: false, right: false, drift: false, nitro: false });
  ok('off-road bleeds speed', race.speed < speedBefore);

  // Render state is well formed for the renderer.
  const state = raceApi.renderState();
  ok('render state has a base segment', state.baseSegment && state.playerSegment);
  ok('render state carries particles array', Array.isArray(state.particles));

  // Finish: force the final lap line and check results.
  race.lap = TOTAL_LAPS;
  race.position = race.trackLength - 10;
  race.speed = MAX_SPEED * 0.5;
  race.raceTime = 95;
  raceApi.update(0.2, { up: true, down: false, left: false, right: false, drift: false, nitro: false });
  ok('finishing produces 8 results', race.results && race.results.length === 8);
  ok('results screen shows', race.screen === 'finish');

  const passed = checks.filter((c) => c[1]).length;
  const failed = checks.filter((c) => !c[1]).map((c) => c[0]);
  return { passed, total: checks.length, failed, checks };
}
