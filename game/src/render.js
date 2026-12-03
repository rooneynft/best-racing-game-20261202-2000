// Pseudo-3D renderer: projects road segments and stamps sprites.
// One clear job: turn race state into pixels. No driving logic here.
import {
  SEGMENT_LENGTH, ROAD_WIDTH, LANES, CAMERA_HEIGHT,
  CAMERA_DEPTH, DRAW_DISTANCE, FOG_DENSITY, COLORS,
} from './config.js';
import { clamp, increase } from './rng.js';

// World width (in road units) each sprite type spans on screen.
const SPRITE_WORLD_WIDTH = {
  palm: 2600,
  palm2: 3000,
  billboard: 3600,
  billboard2: 3600,
  grandstand: 9000,
  gantry: 4800,
  flagpole: 900,
  umbrella: 1600,
  tyres: 900,
};

export function makeRenderer(canvas, spriteSet) {
  const ctx = canvas.getContext('2d');
  const sprites = spriteSet;
  // Read fresh every frame: a resize clears the bitmap, so the numbers
  // must follow the canvas, not the size at boot.
  let width = canvas.width;
  let height = canvas.height;

  function project(p, cameraX, cameraY, cameraZ, w, h, roadW) {
    p.camera.x = (p.world.x || 0) - cameraX;
    p.camera.y = (p.world.y || 0) - cameraY;
    p.camera.z = (p.world.z || 0) - cameraZ;
    p.screen.scale = CAMERA_DEPTH / p.camera.z;
    p.screen.x = Math.round((w / 2) + (p.screen.scale * p.camera.x * w / 2));
    p.screen.y = Math.round((h / 2) - (p.screen.scale * p.camera.y * h / 2));
    p.screen.w = Math.round((p.screen.scale * roadW * w / 2));
  }

  function polygon(x1, y1, x2, y2, x3, y3, x4, y4, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
    ctx.closePath(); ctx.fill();
  }

  function drawBackground(sunX) {
    const sky = ctx.createLinearGradient(0, 0, 0, height * 0.62);
    sky.addColorStop(0, COLORS.skyTop);
    sky.addColorStop(0.55, COLORS.skyMid);
    sky.addColorStop(1, COLORS.skyHorizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height * 0.62);
    // Sun, low over the sea on the right.
    const sx = width * sunX, sy = height * 0.42;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150);
    glow.addColorStop(0, 'rgba(255,217,160,0.95)');
    glow.addColorStop(0.35, 'rgba(255,160,90,0.55)');
    glow.addColorStop(1, 'rgba(255,140,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 160, sy - 160, 320, 320);
    ctx.fillStyle = COLORS.sun;
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
    // Sea band with a sun glitter column.
    const sea = ctx.createLinearGradient(0, height * 0.52, 0, height * 0.62);
    sea.addColorStop(0, COLORS.sea); sea.addColorStop(1, COLORS.seaDeep);
    ctx.fillStyle = sea;
    ctx.fillRect(0, height * 0.52, width, height * 0.10);
    ctx.fillStyle = 'rgba(255,210,140,0.5)';
    ctx.fillRect(sx - 16, height * 0.52, 32, height * 0.10);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 24; i += 1) {
      ctx.fillRect((i * 173) % width, height * (0.53 + (i % 5) * 0.016), 26 + (i % 3) * 14, 2);
    }
    // Far mountains on the left horizon.
    ctx.fillStyle = COLORS.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.55);
    ctx.lineTo(width * 0.10, height * 0.44); ctx.lineTo(width * 0.20, height * 0.55);
    ctx.lineTo(width * 0.28, height * 0.47); ctx.lineTo(width * 0.38, height * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLORS.mountain;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.58);
    ctx.lineTo(width * 0.06, height * 0.50); ctx.lineTo(width * 0.14, height * 0.58);
    ctx.closePath(); ctx.fill();
    // Dusk clouds.
    ctx.fillStyle = 'rgba(255,190,150,0.35)';
    for (const [cx, cy, cw] of [[0.18, 0.16, 150], [0.55, 0.10, 190], [0.82, 0.20, 130]]) {
      ctx.beginPath();
      ctx.ellipse(width * cx, height * cy, cw, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSegment(seg) {
    const p1 = seg.p1.screen, p2 = seg.p2.screen;
    const r1 = p1.w / Math.max(6, LANES * 2);
    const r2 = p2.w / Math.max(6, LANES * 2);
    const l1 = p1.w * 0.025;
    const l2 = p2.w * 0.025;
    const sand = Math.floor(seg.index / 3) % 2 ? COLORS.sandLight : COLORS.sandDark;
    polygon(0, p2.y, width, p2.y, width, p1.y, 0, p1.y, sand);
    polygon(p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y,
      Math.floor(seg.index / 3) % 2 ? COLORS.rumbleLight : COLORS.rumbleDark);
    polygon(p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y,
      Math.floor(seg.index / 3) % 2 ? COLORS.rumbleLight : COLORS.rumbleDark);
    polygon(p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
      Math.floor(seg.index / 3) % 2 ? COLORS.roadLight : COLORS.roadDark);
    if (Math.floor(seg.index / 3) % 2 === 0) {
      const lw1 = (p1.w * 2) / LANES;
      const lw2 = (p2.w * 2) / LANES;
      for (let lane = 1; lane < LANES; lane += 1) {
        const lx1 = p1.x - p1.w + lw1 * lane;
        const lx2 = p2.x - p2.w + lw2 * lane;
        polygon(lx1 - l1 / 2, p1.y, lx1 + l1 / 2, p1.y, lx2 + l2 / 2, p2.y, lx2 - l2 / 2, p2.y, COLORS.lane);
      }
    }
    // Start/finish line: checkered band across the road at segment 0.
    if (seg.index === 0) {
      const bandH = Math.max(3, (p1.y - p2.y) * 0.45);
      const sq = (p2.w * 2) / 12;
      for (let i = 0; i < 12; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#111111' : '#ffffff';
        ctx.fillRect(p2.x - p2.w + i * sq, p2.y - bandH, sq + 1, bandH);
      }
    }
    // Dusk haze over far segments.
    if (seg.fog > 0.01) {
      ctx.fillStyle = `rgba(232,138,95,${(seg.fog * 0.55).toFixed(3)})`;
      ctx.fillRect(0, p2.y, width, p1.y - p2.y);
    }
  }

  // Stamp one sprite image at a projected segment position.
  // maxW caps the on-screen width: a sprite right beside the camera would
  // otherwise fill the frame (a car a car-length ahead, a stand at the line).
  function stamp(img, scale, destX, destY, worldW, clipY, maxW = Infinity) {
    const w = Math.min(worldW * scale * (width / 2), maxW);
    const h = (w * img.height) / img.width;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, width, clipY); ctx.clip();
    ctx.drawImage(img, destX - w / 2, destY - h, w, h);
    ctx.restore();
    return h;
  }

  // Last frame's diagnostics, for headless debugging (?shot=…&debug=1).
  let drawnCount = 0;
  let firstDrawnY = null;
  let lastDrawnY = null;

  const api = {
    drawnCount: () => drawnCount,
    firstDrawnY: () => firstDrawnY,
    lastDrawnY: () => lastDrawnY,
    render(state) {
      width = canvas.width;
      height = canvas.height;
      drawnCount = 0;
      firstDrawnY = null;
      lastDrawnY = null;
      const { segments, trackLength, player, cars, particles } = state;
      const baseSegment = state.baseSegment;
      const playerSegment = state.playerSegment;
      const playerPercent = state.playerPercent;
      const playerX = player.x;
      const shake = state.cameraShake || 0;
      const shakeX = shake ? (Math.random() - 0.5) * shake : 0;
      const shakeY = shake ? (Math.random() - 0.5) * shake * 0.6 : 0;

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(shakeX, shakeY);
      drawBackground(0.78);

      const playerY = playerSegment.p1.world.y
        + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;
      const baseZ = baseSegment.p1.world.z;
      let maxY = height;
      let x = 0;
      let dx = -(baseSegment.curve * playerPercent);

      for (let n = 0; n < DRAW_DISTANCE; n += 1) {
        const seg = segments[(baseSegment.index + n) % segments.length];
        seg.looped = seg.index < baseSegment.index;
        seg.fog = clamp(1 - Math.exp((-n / DRAW_DISTANCE) * FOG_DENSITY), 0, 1);
        seg.clip = maxY;
        seg.drawn = false;
        const camZ = baseZ - (seg.looped ? trackLength : 0);
        project(seg.p1, playerX * ROAD_WIDTH - x, CAMERA_HEIGHT + playerY, camZ, width, height, ROAD_WIDTH);
        project(seg.p2, playerX * ROAD_WIDTH - x - dx, CAMERA_HEIGHT + playerY, camZ, width, height, ROAD_WIDTH);
        x += dx;
        dx += seg.curve;
        if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
        seg.drawn = true;
        drawnCount += 1;
        if (firstDrawnY == null) firstDrawnY = seg.p1.screen.y;
        lastDrawnY = seg.p1.screen.y;
        maxY = seg.p1.screen.y;
      }

      for (let n = DRAW_DISTANCE - 1; n >= 0; n -= 1) {
        const seg = segments[(baseSegment.index + n) % segments.length];
        if (seg.drawn) drawSegment(seg);
      }

      // Sprites and AI cars, back to front.
      for (let n = DRAW_DISTANCE - 1; n >= 0; n -= 1) {
        const seg = segments[(baseSegment.index + n) % segments.length];
        if (!seg.drawn) continue;
        const scale = seg.p1.screen.scale;
        for (const sprite of seg.sprites) {
          const img = sprites[sprite.type];
          if (!img) continue;
          const destX = seg.p1.screen.x + (scale * sprite.offset * ROAD_WIDTH * width / 2);
          const worldW = (SPRITE_WORLD_WIDTH[sprite.type] || 2000) * (sprite.w || 1);
          stamp(img, scale, destX, seg.p1.screen.y, worldW, seg.clip);
        }
        for (const car of seg.cars) {
          if (car.isPlayer) continue;
          const img = sprites.cars[car.spriteIndex];
          const destX = seg.p1.screen.x + (scale * car.offset * ROAD_WIDTH * width / 2);
          const h = stamp(img, scale, destX, seg.p1.screen.y, 1500, seg.clip, 380);
          const w = Math.min(1500 * scale * (width / 2), 380);
          if (w > 34 && w <= 420) {
            ctx.save();
            ctx.beginPath(); ctx.rect(0, 0, width, seg.clip); ctx.clip();
            ctx.font = `bold ${Math.max(11, Math.min(26, Math.round(w / 9)))}px Arial, sans-serif`;
            ctx.textAlign = 'center';
            const label = `${car.name} · P${car.position}`;
            const tw = ctx.measureText(label).width;
            ctx.fillStyle = 'rgba(0,0,0,0.55)';
            ctx.fillRect(destX - tw / 2 - 5, seg.p1.screen.y - h - 24, tw + 10, 17);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(label, destX, seg.p1.screen.y - h - 11);
            ctx.restore();
          }
        }
      }

      // Particles (smoke, sparks, confetti).
      for (const p of particles) {
        const seg = segments[p.segment % segments.length];
        if (!seg || !seg.drawn) continue;
        const scale = seg.p1.screen.scale;
        const destX = seg.p1.screen.x + (scale * p.offset * ROAD_WIDTH * width / 2);
        const destY = seg.p1.screen.y - scale * p.y * (width / 2) * 0.25;
        const size = Math.max(2, p.size * scale * width * 0.9);
        ctx.save();
        ctx.globalAlpha = clamp(p.life, 0, 1) * 0.7;
        if (p.kind === 'confetti') {
          ctx.fillStyle = p.color;
          ctx.fillRect(destX - size / 2, destY - size / 2, size, size * 0.6);
        } else if (p.kind === 'spark') {
          ctx.fillStyle = '#ffd23e';
          ctx.fillRect(destX - 2, destY - 2, 4, 4);
        } else {
          ctx.drawImage(sprites.smoke, destX - size / 2, destY - size / 2, size, size);
        }
        ctx.restore();
      }

      // Player car, big at the bottom centre.
      if (player.visible) {
        const bounce = player.offroad ? (Math.random() - 0.5) * 3 : 0;
        const tilt = clamp(player.steer * 0.09 + (player.drifting ? player.steer * 0.12 : 0), -0.22, 0.22);
        const carW = width * 0.30;
        const carH = (carW * 150) / 240;
        const cx = width / 2 + player.steer * 14 + bounce;
        const cy = height - 8;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        if (player.nitro) {
          const fw = carW * 0.5;
          const fh = fw * 0.75 * (0.8 + Math.random() * 0.5);
          ctx.drawImage(sprites.flame, -fw / 2, 6 - fh * 0.4, fw, fh);
        }
        ctx.drawImage(sprites.cars[player.spriteIndex], -carW / 2, -carH, carW, carH);
        ctx.restore();
        if (player.drifting) {
          ctx.save();
          ctx.globalAlpha = 0.5;
          const sw = carW * 0.24;
          ctx.drawImage(sprites.smoke, cx - carW * 0.32, cy - carH * 0.12, sw, sw);
          ctx.drawImage(sprites.smoke, cx + carW * 0.10, cy - carH * 0.12, sw, sw);
          ctx.restore();
        }
      }
      ctx.restore();
    },
  };
  return api;
}
