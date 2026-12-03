// HUD: every DOM overlay — speed, lap, position, timer, minimap, menus.
// One clear job: the interface that stays off the road.
import { TOTAL_LAPS, PLAYER_CARS, GAME_NAME } from './config.js';

function fmtTime(t) {
  if (t == null || !Number.isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const ms = Math.floor((t * 1000) % 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function makeHud(root, race, api) {
  root.innerHTML = `
    <div id="hud" class="hidden">
      <div class="hud-top-left">
        <div class="hud-pos"><span id="hud-position">8</span><span class="hud-pos-suffix">/8</span></div>
        <div class="hud-lap" id="hud-lap">LAP 1/${TOTAL_LAPS}</div>
        <div class="hud-time"><span id="hud-time">00:00.000</span><span class="hud-best">BEST <span id="hud-best">--:--.---</span></span></div>
      </div>
      <canvas id="minimap" width="220" height="150"></canvas>
      <div class="hud-bottom-right">
        <div class="hud-speed"><span id="hud-speed">0</span><span class="hud-unit">km/h</span></div>
        <div class="hud-nitro"><div id="hud-nitro-fill"></div><span>NITRO [SPACE]</span></div>
        <div class="hud-hint">↑ accelerate · ↓ brake · ← → steer · SHIFT drift · P pause</div>
      </div>
      <div id="hud-message" class="hidden"></div>
      <div id="countdown" class="hidden"><div class="lights"><span></span><span></span><span></span></div><div id="countdown-text"></div></div>
    </div>
    <div id="title" class="overlay">
      <div class="title-inner">
        <div class="title-kicker">MAKE.FUN · 3 LAPS · 8 CARS · SUNSET COAST</div>
        <h1>${GAME_NAME}</h1>
        <p class="title-sub">A dusk sprint along the beach road. Brake early, drift the hairpin, save your nitro for the final straight.</p>
        <div class="car-pick" id="car-pick"></div>
        <button id="start-btn" class="big-btn">START RACE</button>
        <p class="title-controls">Keyboard: ↑ / W accelerate · ↓ / S brake · ← → / A D steer · SHIFT drift · SPACE nitro<br>Mouse: pick a car above, then click START RACE. P pauses, M mutes.</p>
      </div>
    </div>
    <div id="results" class="overlay hidden">
      <div class="results-inner">
        <h2 id="results-head">RACE COMPLETE</h2>
        <p id="results-sub"></p>
        <ol id="results-list"></ol>
        <button id="again-btn" class="big-btn">RACE AGAIN (R)</button>
        <p class="title-controls">Press R or click above to run it back.</p>
      </div>
    </div>
    <div id="pause" class="overlay hidden"><div class="pause-inner"><h2>PAUSED</h2><p>Press P to resume.</p></div></div>
    <div id="selftest"></div>
  `;

  const el = (id) => root.querySelector(`#${id}`);
  const minimap = el('minimap');
  const mapCtx = minimap.getContext('2d');

  // Car select cards.
  const pick = el('car-pick');
  PLAYER_CARS.forEach((car, i) => {
    const card = document.createElement('button');
    card.className = 'car-card' + (i === 0 ? ' selected' : '');
    card.innerHTML = `
      <span class="car-swatch" style="background:${car.color}"></span>
      <span class="car-name">${car.name}</span>
      <span class="car-tag">${car.tag}</span>
      <span class="car-bars">
        <span>SPD <i style="width:${Math.round(car.topSpeed * 82)}%"></i></span>
        <span>ACC <i style="width:${Math.round(car.accel * 82)}%"></i></span>
        <span>GRP <i style="width:${Math.round(car.grip * 82)}%"></i></span>
      </span>
      <span class="car-key">[${i + 1}]</span>`;
    card.addEventListener('click', () => {
      api.selectCar(i);
      pick.querySelectorAll('.car-card').forEach((c, j) => c.classList.toggle('selected', j === i));
    });
    pick.appendChild(card);
  });

  el('start-btn').addEventListener('click', () => api.startRace());
  el('again-btn').addEventListener('click', () => api.raceAgain());

  function drawMinimap() {
    const pts = race.mapPoints;
    const w = minimap.width, h = minimap.height;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [x, z] of pts) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    const sx = (w - 24) / (maxX - minX || 1);
    const sz = (h - 24) / (maxZ - minZ || 1);
    const s = Math.min(sx, sz);
    const ox = (w - (maxX - minX) * s) / 2 - minX * s;
    const oz = (h - (maxZ - minZ) * s) / 2 - minZ * s;
    const px = (x, z) => [ox + x * s, oz + z * s];
    mapCtx.clearRect(0, 0, w, h);
    mapCtx.fillStyle = 'rgba(8,12,24,0.55)';
    mapCtx.beginPath(); mapCtx.roundRect(0, 0, w, h, 10); mapCtx.fill();
    // Track outline.
    mapCtx.strokeStyle = '#ffd23e';
    mapCtx.lineWidth = 5;
    mapCtx.lineJoin = 'round';
    mapCtx.beginPath();
    pts.forEach(([x, z], i) => {
      const [a, b] = px(x, z);
      if (i === 0) mapCtx.moveTo(a, b); else mapCtx.lineTo(a, b);
    });
    mapCtx.closePath(); mapCtx.stroke();
    mapCtx.strokeStyle = '#3d424f';
    mapCtx.lineWidth = 2;
    mapCtx.stroke();
    // Start line tick.
    const [sx0, sz0] = px(pts[0][0], pts[0][1]);
    mapCtx.fillStyle = '#ffffff';
    mapCtx.fillRect(sx0 - 3, sz0 - 3, 6, 6);
    // AI dots.
    for (const car of race.cars) {
      const frac = car.totalDistance / race.trackLength;
      const idx = Math.floor(frac * pts.length) % pts.length;
      const [a, b] = px(pts[idx][0], pts[idx][1]);
      mapCtx.fillStyle = car.color;
      mapCtx.beginPath(); mapCtx.arc(a, b, 3.5, 0, Math.PI * 2); mapCtx.fill();
    }
    // Player dot (white ring).
    const pfrac = ((race.lap - 1) * race.trackLength + race.position) / race.trackLength;
    const pidx = Math.floor((pfrac % 1) * pts.length) % pts.length;
    const [pa, pb] = px(pts[pidx][0], pts[pidx][1]);
    mapCtx.fillStyle = '#ffffff';
    mapCtx.beginPath(); mapCtx.arc(pa, pb, 5, 0, Math.PI * 2); mapCtx.fill();
    mapCtx.fillStyle = '#19c2b8';
    mapCtx.beginPath(); mapCtx.arc(pa, pb, 3, 0, Math.PI * 2); mapCtx.fill();
  }

  let lastHud = 0;
  function update(now, kmh) {
    const hud = el('hud');
    const title = el('title');
    const results = el('results');
    const pause = el('pause');
    hud.classList.toggle('hidden', race.screen === 'title');
    title.classList.toggle('hidden', race.screen !== 'title');
    results.classList.toggle('hidden', race.screen !== 'finish');
    pause.classList.toggle('hidden', !race.paused || race.screen === 'title');
    if (race.screen === 'title') return;
    if (now - lastHud < 90) return;
    lastHud = now;
    el('hud-position').textContent = race.playerPosition || 8;
    el('hud-lap').textContent = `LAP ${Math.min(race.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`;
    el('hud-time').textContent = fmtTime(race.raceTime);
    el('hud-best').textContent = fmtTime(race.bestLap);
    el('hud-speed').textContent = kmh;
    const nitroFill = el('hud-nitro-fill');
    nitroFill.style.width = `${Math.round(race.nitroMeter * 100)}%`;
    nitroFill.classList.toggle('ready', race.nitroMeter > 0.99);
    const msg = el('hud-message');
    if (race.message) {
      msg.textContent = race.message;
      msg.classList.remove('hidden');
    } else {
      msg.classList.add('hidden');
    }
    const cd = el('countdown');
    if (race.screen === 'countdown') {
      cd.classList.remove('hidden');
      const step = race.countdownStep;
      const lights = cd.querySelectorAll('.lights span');
      lights.forEach((light, i) => light.classList.toggle('on', i < 4 - step || step <= 0));
      el('countdown-text').textContent = step > 0 ? String(step) : 'GO!';
    } else {
      cd.classList.add('hidden');
    }
    drawMinimap();
    if (race.screen === 'finish' && race.results) {
      const place = race.results.find((r) => r.isPlayer)?.place || 8;
      el('results-head').textContent = place === 1 ? 'YOU WIN!' : place <= 3 ? `P${place} — PODIUM!` : `P${place} — RACE COMPLETE`;
      el('results-sub').textContent = `Total ${fmtTime(race.finishTime)} · Best lap ${fmtTime(race.bestLap)} · ${PLAYER_CARS[race.carIndex].name}`;
      const list = el('results-list');
      if (!list.dataset.filled || list.dataset.for !== String(race.finishTime)) {
        list.innerHTML = '';
        for (const r of race.results) {
          const li = document.createElement('li');
          li.className = r.isPlayer ? 'me' : '';
          li.innerHTML = `<span class="r-place">P${r.place}</span><span class="r-dot" style="background:${r.color}"></span><span class="r-name">${r.name}</span><span class="r-time">${fmtTime(r.time)}</span>`;
          list.appendChild(li);
        }
        list.dataset.filled = '1';
        list.dataset.for = String(race.finishTime);
      }
    }
  }

  return { update, fmtTime };
}
