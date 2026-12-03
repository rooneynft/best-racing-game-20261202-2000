// Boot: input, game loop, screen modes (?shot=, ?selftest=1).
// One clear job: wire the pieces together and run the frame loop.
import { createRace, SCREEN_TITLE, SCREEN_COUNTDOWN, SCREEN_RACE, SCREEN_FINISH } from './race.js';
import { makeRenderer } from './render.js';
import { makeHud } from './hud.js';
import { makeAudio } from './audio.js';
import { stageShot, runSelfTest } from './shots.js';
import { PLAYER_CARS, AI_DRIVERS, GAME_NAME } from './config.js';
import {
  makeCarSprite, makeFlameSprite, makeSmokeSprite, makePalmSprite,
  makeBillboardSprite, makeGrandstandSprite, makeGantrySprite,
  makeFlagpoleSprite, makeUmbrellaSprite, makeTyresSprite,
} from './sprites.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const selfTest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

// Build every sprite once.
const carSprites = PLAYER_CARS.map((car, i) => makeCarSprite(car.color, car.dark, car.accent, i + 1));
AI_DRIVERS.forEach((driver, i) => {
  carSprites.push(makeCarSprite(driver.color, driver.dark, '#ffffff', i + 2));
});
const spriteSet = {
  cars: carSprites,
  flame: makeFlameSprite(),
  smoke: makeSmokeSprite(),
  palm: makePalmSprite(0),
  palm2: makePalmSprite(1),
  billboard: makeBillboardSprite(['SUNSET', 'DRIVE COAST'], '#ff5a4d', '#ffffff'),
  billboard2: makeBillboardSprite(['NITRO', 'SAVE IT. USE IT.'], '#12355b', '#ffe45e'),
  grandstand: makeGrandstandSprite(),
  gantry: makeGantrySprite(),
  flagpole: makeFlagpoleSprite(),
  umbrella: makeUmbrellaSprite(),
  tyres: makeTyresSprite(),
};

const raceApi = createRace(spriteSet);
const race = raceApi.race;
const renderer = makeRenderer(canvas, spriteSet);
const audio = makeAudio();

const input = { up: false, down: false, left: false, right: false, drift: false, nitro: false };
const keys = {};

function readKeys() {
  input.up = !!(keys.ArrowUp || keys.KeyW);
  input.down = !!(keys.ArrowDown || keys.KeyS);
  input.left = !!(keys.ArrowLeft || keys.KeyA);
  input.right = !!(keys.ArrowRight || keys.KeyD);
  input.drift = !!keys.ShiftLeft || !!keys.ShiftRight;
  input.nitro = !!keys.Space;
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  readKeys();
  audio.unlock();
  if (e.code === 'Enter') {
    if (race.screen === SCREEN_TITLE) api.startRace();
    else if (race.screen === SCREEN_FINISH) api.raceAgain();
  }
  if (e.code === 'KeyR' && race.screen === SCREEN_FINISH) api.raceAgain();
  if (e.code === 'KeyM') {
    audio.setMuted(!audio.isMuted());
  }
  if (e.code === 'KeyP' && (race.screen === SCREEN_RACE || race.screen === SCREEN_COUNTDOWN)) {
    race.paused = !race.paused;
  }
  if (e.code.startsWith('Digit')) {
    const n = Number(e.code.slice(5));
    if (n >= 1 && n <= PLAYER_CARS.length && race.screen === SCREEN_TITLE) api.selectCar(n - 1);
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  readKeys();
});

// Touch / mouse pedals for mouse-only play.
const pedal = document.getElementById('pedals');
if (pedal) {
  const bind = (id, code) => {
    const elBtn = document.getElementById(id);
    if (!elBtn) return;
    const on = (e) => { e.preventDefault(); keys[code] = true; readKeys(); audio.unlock(); };
    const off = (e) => { e.preventDefault(); keys[code] = false; readKeys(); };
    elBtn.addEventListener('pointerdown', on);
    elBtn.addEventListener('pointerup', off);
    elBtn.addEventListener('pointerleave', off);
    elBtn.addEventListener('pointercancel', off);
  };
  bind('pedal-left', 'ArrowLeft');
  bind('pedal-right', 'ArrowRight');
  bind('pedal-up', 'ArrowUp');
  bind('pedal-down', 'ArrowDown');
  bind('pedal-nitro', 'Space');
}

const api = {
  selectCar(i) {
    race.carIndex = i;
    raceApi.resetRace();
    race.screen = SCREEN_TITLE;
    audio.click();
  },
  startRace() {
    audio.unlock();
    audio.click();
    raceApi.startCountdown();
  },
  raceAgain() {
    audio.click();
    raceApi.startCountdown();
  },
};

const hud = makeHud(document.getElementById('ui'), race, api);

// ---- modes ----
if (selfTest) {
  const result = runSelfTest(raceApi);
  const node = document.getElementById('selftest');
  node.textContent = `SELFTEST ${result.passed}/${result.total} ${result.failed.length ? 'FAIL: ' + result.failed.join('; ') : 'PASS'}`;
  node.dataset.passed = String(result.passed);
  node.dataset.total = String(result.total);
  document.title = node.textContent;
  renderer.render(raceApi.renderState());
} else if (shotName) {
  // Render on the next frame, after layout settles: fitting the canvas
  // clears its bitmap, so the staged frame must be drawn last.
  const renderShot = () => {
    fitCanvas();
    stageShot(raceApi, shotName);
    renderer.render(raceApi.renderState());
    hud.update(performance.now(), raceApi.kmh());
    if (params.get('debug') === '1') {
      const node = document.getElementById('selftest');
      node.textContent = `DIAG canvas=${canvas.width}x${canvas.height} drawn=${renderer.drawnCount()} firstY=${renderer.firstDrawnY()} lastY=${renderer.lastDrawnY()} pos=${Math.round(race.position)} lap=${race.lap} speed=${Math.round(race.speed)}`;
    }
    document.title = `SHOT ${shotName} READY`;
  };
  requestAnimationFrame(renderShot);
  window.addEventListener('resize', renderShot);
} else {
  document.title = GAME_NAME;
  let last = performance.now();
  let lastCountdownStep = race.countdownStep;
  let lastLap = race.lap;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    raceApi.update(dt, input);
    audio.engine(race.speed / 12000, race.drifting, race.nitro);
    if (race.screen === SCREEN_COUNTDOWN && race.countdownStep !== lastCountdownStep) {
      lastCountdownStep = race.countdownStep;
      audio.countdownBeep(race.countdownStep);
    }
    if (race.lap !== lastLap) {
      lastLap = race.lap;
      if (race.screen === SCREEN_RACE) audio.lapBeep();
    }
    if (race.screen === SCREEN_FINISH && !frame.jingled) {
      frame.jingled = true;
      audio.finishJingle();
    }
    if (race.screen !== SCREEN_FINISH) frame.jingled = false;
    renderer.render(raceApi.renderState());
    hud.update(now, raceApi.kmh());
  }
  requestAnimationFrame(frame);
}
