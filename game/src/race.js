// Race logic: state machine, player physics, AI rivals, laps and positions.
// One clear job: how the race plays. Drawing lives in render.js, HUD in hud.js.
import {
  SEGMENT_LENGTH, ROAD_WIDTH, MAX_SPEED, ACCEL, BRAKING, DECEL,
  OFFROAD_DECEL, OFFROAD_LIMIT, NITRO_BOOST, NITRO_DRAIN, NITRO_CHARGE_DRIFT,
  NITRO_CHARGE_LAP, CENTRIFUGAL, TOTAL_LAPS, PLAYER_CARS, AI_DRIVERS,
  PLAYER_WIDTH, KMH_TOP,
} from './config.js';
import { buildTrack, findSegment, minimapPoints } from './track.js';
import { clamp, increase, overlap, mulberry32, range } from './rng.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_RACE = 'race';
export const SCREEN_FINISH = 'finish';

export function createRace(spriteSet) {
  const { segments, trackLength } = buildTrack();
  const mapPoints = minimapPoints(segments);
  const rand = mulberry32(20261202);

  const race = {
    segments,
    trackLength,
    mapPoints,
    screen: SCREEN_TITLE,
    carIndex: 0,
    position: 0, // player z along the track
    playerX: 0,
    speed: 0,
    steer: 0,
    drifting: false,
    nitro: false,
    nitroMeter: 0.5,
    lap: 1,
    lapStartTime: 0,
    raceTime: 0,
    bestLap: null,
    lastLap: null,
    lapTimes: [],
    countdown: 0,
    countdownStep: 3,
    finished: false,
    finishTime: null,
    results: null,
    cameraShake: 0,
    offroad: false,
    message: '',
    messageUntil: 0,
    cars: [],
    particles: [],
    playerSpriteIndex: 0,
    muted: false,
    paused: false,
    topSpeedFactor: 1,
    accelFactor: 1,
    gripFactor: 1,
  };

  function carSpec() { return PLAYER_CARS[race.carIndex]; }

  function resetCars(gridPlayerFirst) {
    race.cars = [];
    // Grid: two columns, player at the back for a comeback race (or front in shots).
    const slots = [];
    for (let i = 0; i < 8; i += 1) {
      slots.push({ row: Math.floor(i / 2), col: i % 2 });
    }
    const grid = [];
    for (let i = 0; i < 7; i += 1) grid.push({ kind: 'ai', driver: AI_DRIVERS[i] });
    grid.push({ kind: 'player' });
    // Shuffle the AI order a little, keep the player last unless asked otherwise.
    for (let i = 0; i < 6; i += 1) {
      const j = Math.floor(rand() * 7);
      const t = grid[i]; grid[i] = grid[j]; grid[j] = t;
    }
    if (gridPlayerFirst) {
      const pi = grid.findIndex((g) => g.kind === 'player');
      const t = grid[0]; grid[0] = grid[pi]; grid[pi] = t;
    }
    grid.forEach((slot, i) => {
      const z = (7 - slots[i].row) * SEGMENT_LENGTH * 1.6 + 40;
      const offset = slots[i].col === 0 ? -0.45 : 0.45;
      if (slot.kind === 'player') {
        race.position = z;
        race.playerX = offset;
      } else {
        race.cars.push({
          isPlayer: false,
          name: slot.driver.name,
          spriteIndex: 3 + AI_DRIVERS.indexOf(slot.driver),
          color: slot.driver.color,
          z,
          offset,
          speed: 0,
          skill: slot.driver.skill,
          aggression: slot.driver.aggression,
          lap: 1,
          totalDistance: z,
          position: i + 1,
          wobble: rand() * Math.PI * 2,
          finishTime: null,
        });
      }
    });
    race.playerSpriteIndex = race.carIndex;
    updatePositions();
  }

  function resetRace() {
    const spec = carSpec();
    race.topSpeedFactor = spec.topSpeed;
    race.accelFactor = spec.accel;
    race.gripFactor = spec.grip;
    race.speed = 0;
    race.steer = 0;
    race.drifting = false;
    race.nitro = false;
    race.nitroMeter = 0.5;
    race.lap = 1;
    race.raceTime = 0;
    race.bestLap = null;
    race.lastLap = null;
    race.lapTimes = [];
    race.finished = false;
    race.finishTime = null;
    race.results = null;
    race.particles = [];
    race.message = '';
    resetCars(false);
  }

  function totalPlayerDistance() {
    return (race.lap - 1) * trackLength + race.position;
  }

  function updatePositions() {
    const all = [{ name: 'YOU', isPlayer: true, totalDistance: totalPlayerDistance(), finishTime: race.finishTime }];
    for (const car of race.cars) {
      all.push({ name: car.name, isPlayer: false, totalDistance: car.totalDistance, finishTime: car.finishTime });
    }
    // Finished cars sort by finish time; the rest by distance.
    all.sort((a, b) => {
      if (a.finishTime != null && b.finishTime != null) return a.finishTime - b.finishTime;
      if (a.finishTime != null) return -1;
      if (b.finishTime != null) return 1;
      return b.totalDistance - a.totalDistance;
    });
    all.forEach((entry, i) => {
      entry.position = i + 1;
      if (entry.isPlayer) race.playerPosition = i + 1;
      else {
        const car = race.cars.find((c) => c.name === entry.name);
        if (car) car.position = i + 1;
      }
    });
  }

  function playerSegment() {
    return findSegment(segments, race.position + 0);
  }

  function updatePlayer(dt, input) {
    const playerSegmentNow = playerSegment();
    const speedPercent = race.speed / MAX_SPEED;
    const dx = dt * 2 * speedPercent;
    const startPosition = race.position;

    race.steer = 0;
    if (input.left) race.steer = -1;
    if (input.right) race.steer = 1;

    const wantDrift = input.drift && Math.abs(race.steer) > 0 && speedPercent > 0.25;
    race.drifting = wantDrift;
    const grip = race.gripFactor * (wantDrift ? 0.55 : 1);

    // Steering: sharper at low speed, drift adds yaw.
    const steerAmount = dx * race.steer * (wantDrift ? 1.9 : 1.15) * grip;
    race.playerX += steerAmount;

    // Throttle / brake.
    if (input.up) race.speed += ACCEL * race.accelFactor * dt;
    else if (input.down) race.speed += BRAKING * dt;
    else race.speed += DECEL * dt;

    // Nitro.
    race.nitro = input.nitro && race.nitroMeter > 0.05 && race.speed > MAX_SPEED * 0.3;
    if (race.nitro) {
      race.nitroMeter = Math.max(0, race.nitroMeter - NITRO_DRAIN * dt);
      race.speed += NITRO_BOOST * 2.4 * dt;
    }
    if (wantDrift) race.nitroMeter = Math.min(1, race.nitroMeter + NITRO_CHARGE_DRIFT * dt);

    // Centrifugal push in corners.
    race.playerX -= dx * speedPercent * playerSegmentNow.curve * CENTRIFUGAL * (wantDrift ? 1.5 : 1) * (2 - grip);

    // Off-road.
    race.offroad = Math.abs(race.playerX) > 1;
    if (race.offroad) {
      if (race.speed > OFFROAD_LIMIT) race.speed += OFFROAD_DECEL * dt;
      race.cameraShake = 4;
      if (Math.random() < 0.3) {
        race.particles.push({
          kind: 'smoke', segment: playerSegmentNow.index, offset: race.playerX + (Math.random() - 0.5) * 0.4,
          y: 0, size: 5 + Math.random() * 4, life: 0.8, color: '#d9b380',
        });
      }
    } else {
      race.cameraShake = race.nitro ? 2 : 0;
    }

    // Drift smoke.
    if (wantDrift && Math.random() < 0.6) {
      race.particles.push({
        kind: 'smoke', segment: playerSegmentNow.index, offset: race.playerX - race.steer * 0.4,
        y: 0, size: 6 + Math.random() * 5, life: 1, color: '#e8e2d8',
      });
    }

    // Wall scrape: clamp to the edge, lose speed, spark.
    if (race.playerX < -1.6) {
      race.playerX = -1.6;
      if (race.speed > MAX_SPEED * 0.4) race.speed *= 0.985;
      if (Math.random() < 0.4) {
        race.particles.push({
          kind: 'spark', segment: playerSegmentNow.index, offset: -1.6, y: 0, size: 3, life: 0.4, color: '#ffd23e',
        });
      }
    }
    if (race.playerX > 1.6) {
      race.playerX = 1.6;
      if (race.speed > MAX_SPEED * 0.4) race.speed *= 0.985;
      if (Math.random() < 0.4) {
        race.particles.push({
          kind: 'spark', segment: playerSegmentNow.index, offset: 1.6, y: 0, size: 3, life: 0.4, color: '#ffd23e',
        });
      }
    }

    const topSpeed = MAX_SPEED * race.topSpeedFactor * (race.nitro ? 1.12 : 1);
    race.speed = clamp(race.speed, 0, topSpeed);
    race.position = increase(race.position + dt * race.speed, 0, trackLength);

    // Lap line.
    if (startPosition > race.position && !race.finished) {
      race.lap += 1;
      const lapTime = race.raceTime - race.lapStartTime;
      race.lastLap = lapTime;
      race.lapTimes.push(lapTime);
      if (race.bestLap == null || lapTime < race.bestLap) race.bestLap = lapTime;
      race.lapStartTime = race.raceTime;
      race.nitroMeter = Math.min(1, race.nitroMeter + NITRO_CHARGE_LAP);
      if (race.lap > TOTAL_LAPS) {
        finishRace();
      } else {
        race.message = race.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${race.lap}/${TOTAL_LAPS}`;
        race.messageUntil = race.raceTime + 2.5;
      }
    }

    // Collisions with AI cars: soft push + speed loss.
    for (const car of race.cars) {
      const carSegment = findSegment(segments, car.z);
      if (carSegment.index === playerSegmentNow.index) {
        if (overlap(race.playerX, PLAYER_WIDTH, car.offset, PLAYER_WIDTH, 0.9)) {
          if (race.speed > car.speed) {
            race.speed = car.speed * 0.92;
            race.playerX += (race.playerX < car.offset ? -1 : 1) * 0.12;
            race.cameraShake = 5;
          }
        }
      }
    }
  }

  function updateAI(dt) {
    for (const car of race.cars) {
      if (car.finishTime != null) continue;
      const seg = findSegment(segments, car.z);
      // Target speed: slower in corners, per-driver skill, rubber-band to the player.
      const corner = Math.min(1, Math.abs(seg.curve) / 5);
      let target = MAX_SPEED * (0.94 - corner * 0.30) * car.skill;
      const gap = totalPlayerDistance() - car.totalDistance;
      if (gap > 6000) target *= 1.06; // trailing pack catches up
      if (gap < -6000) target *= 0.96; // leader backs off a touch
      const accelRate = car.speed < target ? ACCEL * 0.9 : BRAKING * 0.6;
      car.speed = clamp(car.speed + accelRate * dt, 0, MAX_SPEED * 1.02);
      // Wobble laterally, drift toward the racing line in corners.
      const ideal = clamp(-seg.curve * 0.14, -0.6, 0.6);
      car.wobble += dt * 1.3;
      car.offset = clamp(ideal + Math.sin(car.wobble) * 0.28, -0.85, 0.85);
      const startZ = car.z;
      car.z = increase(car.z + dt * car.speed, 0, trackLength);
      if (startZ > car.z) {
        car.lap += 1;
        if (car.lap > TOTAL_LAPS) {
          car.finishTime = race.raceTime + (trackLength - startZ) / Math.max(1, car.speed);
        }
      }
      car.totalDistance = (car.lap - 1) * trackLength + car.z;
      // Keep AI cars out of each other's way a little.
      for (const other of race.cars) {
        if (other === car || other.finishTime != null) continue;
        if (Math.abs(other.z - car.z) < SEGMENT_LENGTH * 0.8 && Math.abs(other.offset - car.offset) < 0.5) {
          car.offset = clamp(car.offset + (car.offset < other.offset ? -0.3 : 0.3), -0.85, 0.85);
        }
      }
    }
    updatePositions();
  }

  function updateParticles(dt) {
    for (const p of race.particles) p.life -= dt * 1.4;
    race.particles = race.particles.filter((p) => p.life > 0);
    if (race.particles.length > 220) race.particles.splice(0, race.particles.length - 220);
  }

  function finishRace() {
    race.finished = true;
    race.finishTime = race.raceTime;
    // Project unfinished AI finish times.
    for (const car of race.cars) {
      if (car.finishTime == null) {
        const remaining = TOTAL_LAPS * trackLength - car.totalDistance;
        car.finishTime = race.raceTime + remaining / Math.max(1, car.speed * 0.98);
      }
    }
    updatePositions();
    const entries = [{ name: 'YOU', color: carSpec().color, time: race.finishTime, isPlayer: true }];
    for (const car of race.cars) {
      entries.push({ name: car.name, color: car.color, time: car.finishTime, isPlayer: false });
    }
    entries.sort((a, b) => a.time - b.time);
    race.results = entries.map((e, i) => ({ ...e, place: i + 1 }));
    race.screen = SCREEN_FINISH;
    // Confetti at the line.
    const seg = findSegment(segments, race.position);
    for (let i = 0; i < 90; i += 1) {
      race.particles.push({
        kind: 'confetti',
        segment: (seg.index + Math.floor(range(rand, -2, 6)) + segments.length) % segments.length,
        offset: range(rand, -1.4, 1.4),
        y: range(rand, 0, 260),
        size: 9 + rand() * 12,
        life: 2 + rand(),
        color: ['#ff4d6d', '#ffd23e', '#19c2b8', '#ffffff', '#7a5cff'][Math.floor(rand() * 5)],
      });
    }
  }

  function update(dt, input) {
    if (race.paused) return;
    if (race.screen === SCREEN_COUNTDOWN) {
      race.countdown -= dt;
      const step = Math.ceil(race.countdown);
      if (step !== race.countdownStep) {
        race.countdownStep = step;
      }
      if (race.countdown <= 0) {
        race.screen = SCREEN_RACE;
        race.raceTime = 0;
        race.lapStartTime = 0;
        race.message = 'GO!';
        race.messageUntil = 1.2;
      }
      return;
    }
    if (race.screen !== SCREEN_RACE) return;
    race.raceTime += dt;
    updatePlayer(dt, input);
    updateAI(dt);
    updateParticles(dt);
    if (race.message && race.raceTime > race.messageUntil) race.message = '';
  }

  function startCountdown() {
    resetRace();
    race.screen = SCREEN_COUNTDOWN;
    race.countdown = 3.2;
    race.countdownStep = 3;
  }

  // Autopilot used by screenshot staging: steers toward the racing line.
  function autopilotStep(dt) {
    const seg = findSegment(segments, race.position + SEGMENT_LENGTH * 2);
    const ideal = clamp(-seg.curve * 0.18, -0.6, 0.6);
    const input = {
      up: true,
      down: false,
      left: race.playerX > ideal + 0.05,
      right: race.playerX < ideal - 0.05,
      drift: Math.abs(seg.curve) > 3.5,
      nitro: false,
    };
    race.raceTime += dt;
    updatePlayer(dt, input);
    updateAI(dt);
    updateParticles(dt);
  }

  function renderState() {
    const playerSeg = findSegment(segments, race.position);
    const playerPercent = ((race.position % SEGMENT_LENGTH) / SEGMENT_LENGTH);
    const baseSegment = findSegment(segments, race.position - 0);
    // Clear per-frame car buckets, then place AI cars.
    for (const seg of segments) seg.cars.length = 0;
    for (const car of race.cars) {
      const seg = findSegment(segments, car.z);
      seg.cars.push(car);
    }
    return {
      segments,
      trackLength,
      baseSegment,
      playerSegment: playerSeg,
      playerPercent,
      cars: race.cars,
      particles: race.particles,
      cameraShake: race.cameraShake,
      player: {
        x: race.playerX,
        steer: race.steer,
        drifting: race.drifting,
        nitro: race.nitro,
        offroad: race.offroad,
        visible: race.screen !== SCREEN_TITLE,
        spriteIndex: race.playerSpriteIndex,
      },
    };
  }

  function kmh() {
    return Math.round((race.speed / MAX_SPEED) * KMH_TOP * race.topSpeedFactor);
  }

  resetRace();
  race.screen = SCREEN_TITLE;

  return {
    race,
    startCountdown,
    resetRace,
    update,
    autopilotStep,
    renderState,
    kmh,
    updatePositions,
    resetCars,
  };
}
