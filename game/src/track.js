// Track building: turns the section list into segments the renderer walks.
// One clear job: geometry of the road, nothing about drawing or driving.
import {
  SEGMENT_LENGTH, RUMBLE_LENGTH, TRACK_SECTIONS, ROAD_WIDTH,
} from './config.js';
import { mulberry32, easeInOut, range } from './rng.js';

export function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { y: lastY(segments), z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
    sprites: [],
    cars: [],
    fog: 0,
    clip: 0,
  });
}

function addRoad(segments, enter, hold, leave, curve, y) {
  const startY = lastY(segments);
  const endY = startY + y;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n += 1) addSegment(segments, easeInOut(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n += 1) addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n += 1) addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

export function buildTrack(seed = 20261202) {
  const segments = [];
  for (const section of TRACK_SECTIONS) {
    const enter = Math.floor(section.segments / 3);
    const hold = Math.floor(section.segments / 3);
    const leave = section.segments - enter - hold;
    addRoad(segments, enter, hold, leave, section.curve, section.hill);
  }
  const trackLength = segments.length * SEGMENT_LENGTH;
  decorate(segments, seed);
  return { segments, trackLength };
}

// Roadside dressing, seeded so every run (and every screenshot) matches.
function decorate(segments, seed) {
  const rand = mulberry32(seed);
  const n = segments.length;
  // Start/finish gantry across the road at segment 0. The grandstand sits
  // well past the grid (segments 60-72), so it reads as a landmark from the
  // line instead of a wall beside it.
  segments[0].sprites.push({ type: 'gantry', offset: 0, w: 1 });
  for (let i = 60; i <= 72; i += 2) {
    segments[i].sprites.push({ type: 'grandstand', offset: -1.9, w: 1 });
  }
  for (let i = 18; i <= 30; i += 4) {
    segments[i].sprites.push({ type: 'flagpole', offset: 1.9, w: 1 });
  }
  // Billboards along the beach straight and final straight.
  for (let i = 70; i < n; i += 47) {
    segments[i].sprites.push({ type: 'billboard', offset: range(rand, -2.4, -1.6), w: 1 });
  }
  for (let i = 90; i < n; i += 53) {
    segments[i].sprites.push({ type: 'billboard2', offset: range(rand, 1.6, 2.4), w: 1 });
  }
  // Palm trees lining both sides, denser on the beach sections.
  for (let i = 6; i < n; i += 1) {
    if (rand() < 0.42) {
      const side = rand() < 0.5 ? -1 : 1;
      segments[i].sprites.push({
        type: rand() < 0.75 ? 'palm' : 'palm2',
        offset: side * range(rand, 1.5, 3.4),
        w: range(rand, 0.8, 1.25),
      });
    }
    // Occasional beach umbrella + towel near the sea side.
    if (i > 60 && i < 130 && rand() < 0.06) {
      segments[i].sprites.push({ type: 'umbrella', offset: range(rand, 1.7, 2.6), w: 1 });
    }
  }
  // Tyre stacks marking the hairpin and chicane.
  for (const at of [235, 240, 245, 250, 255, 520, 525, 545, 550]) {
    if (at < n) {
      segments[at].sprites.push({ type: 'tyres', offset: -1.85, w: 1 });
      segments[at].sprites.push({ type: 'tyres', offset: 1.85, w: 1 });
    }
  }
}

export function findSegment(segments, z) {
  const n = segments.length;
  const index = Math.floor(z / SEGMENT_LENGTH) % n;
  return segments[(index + n) % n];
}

export function segmentAt(segments, trackLength, distance) {
  let d = distance % trackLength;
  if (d < 0) d += trackLength;
  return findSegment(segments, d);
}

// Plan-view points for the minimap: a schematic of the circuit, resampled to
// `count` evenly spaced points so the dots move at a constant rate. The
// pseudo-3D road has no real plan view, so the map is drawn, not integrated.
const MAP_LOOP = [
  [0, 90], [30, 88], [55, 78], [70, 60], [72, 38], [60, 22], [40, 14],
  [18, 18], [4, 30], [-6, 44], [2, 56], [18, 62], [38, 58], [52, 44],
  [48, 26], [30, 12], [8, 8], [-14, 14], [-30, 26], [-38, 46], [-32, 66],
  [-16, 82],
];

export function minimapPoints(segments, count = 160) {
  const loop = MAP_LOOP;
  const edges = [];
  let total = 0;
  for (let i = 0; i < loop.length; i += 1) {
    const a = loop[i];
    const b = loop[(i + 1) % loop.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    edges.push({ a, b, len });
    total += len;
  }
  const points = [];
  for (let i = 0; i < count; i += 1) {
    let d = (i / count) * total;
    for (const e of edges) {
      if (d <= e.len) {
        const t = e.len === 0 ? 0 : d / e.len;
        points.push([e.a[0] + (e.b[0] - e.a[0]) * t, e.a[1] + (e.b[1] - e.a[1]) * t]);
        break;
      }
      d -= e.len;
    }
    if (points.length === i) points.push(loop[0]);
  }
  return points;
}
