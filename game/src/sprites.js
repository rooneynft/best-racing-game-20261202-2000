// Procedural sprites: every image the game shows is drawn here, in code.
// No image files, no network. One clear job: offscreen canvases the renderer stamps.
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

// Rear view of a race car, drawn big so it stays crisp when scaled down.
export function makeCarSprite(color, dark, accent, number) {
  const [c, g] = canvas(240, 150);
  // Shadow blob under the car.
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath(); g.ellipse(120, 138, 105, 10, 0, 0, Math.PI * 2); g.fill();
  // Rear wing.
  g.fillStyle = dark;
  g.fillRect(18, 18, 204, 12);
  g.fillStyle = accent;
  g.fillRect(18, 18, 204, 4);
  g.fillStyle = dark;
  g.fillRect(34, 30, 10, 26); g.fillRect(196, 30, 10, 26);
  // Body: wide haunches, tapered nose-away cabin.
  const body = g.createLinearGradient(0, 40, 0, 130);
  body.addColorStop(0, shade(color, 1.15)); body.addColorStop(0.55, color); body.addColorStop(1, dark);
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(52, 52); g.lineTo(188, 52); g.lineTo(204, 78);
  g.lineTo(214, 122); g.lineTo(26, 122); g.lineTo(36, 78);
  g.closePath(); g.fill();
  // Cabin / engine cover.
  g.fillStyle = shade(color, 0.75);
  g.beginPath();
  g.moveTo(92, 52); g.lineTo(148, 52); g.lineTo(158, 76); g.lineTo(82, 76);
  g.closePath(); g.fill();
  // Rear window strip.
  g.fillStyle = '#101623';
  g.fillRect(88, 56, 64, 12);
  // Racing number roundel.
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(120, 100, 17, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#111111';
  g.font = 'bold 20px Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(number), 120, 101);
  // Taillights: full-width light bar.
  g.fillStyle = '#ff2a1a';
  g.fillRect(40, 84, 160, 7);
  g.fillStyle = 'rgba(255,80,60,0.85)';
  g.fillRect(40, 84, 160, 3);
  // Diffuser fins.
  g.fillStyle = '#0c0f16';
  for (let i = 0; i < 5; i += 1) g.fillRect(62 + i * 24, 122, 8, 10);
  // Exhausts.
  g.fillStyle = '#cfd6e4';
  g.beginPath(); g.arc(104, 128, 5, 0, Math.PI * 2); g.arc(136, 128, 5, 0, Math.PI * 2); g.fill();
  // Wheels.
  g.fillStyle = '#0a0a0c';
  g.fillRect(22, 96, 26, 40); g.fillRect(192, 96, 26, 40);
  g.fillStyle = '#2c2f36';
  g.fillRect(26, 100, 18, 32); g.fillRect(196, 100, 18, 32);
  return c;
}

export function makeFlameSprite() {
  const [c, g] = canvas(120, 90);
  const grad = g.createRadialGradient(60, 30, 4, 60, 45, 55);
  grad.addColorStop(0, 'rgba(255,240,160,0.95)');
  grad.addColorStop(0.4, 'rgba(255,150,40,0.85)');
  grad.addColorStop(1, 'rgba(255,60,10,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(60, 4);
  g.quadraticCurveTo(95, 35, 78, 78);
  g.quadraticCurveTo(60, 88, 42, 78);
  g.quadraticCurveTo(25, 35, 60, 4);
  g.fill();
  return c;
}

export function makeSmokeSprite() {
  const [c, g] = canvas(90, 90);
  const grad = g.createRadialGradient(45, 45, 4, 45, 45, 42);
  grad.addColorStop(0, 'rgba(235,230,220,0.55)');
  grad.addColorStop(1, 'rgba(235,230,220,0)');
  g.fillStyle = grad;
  g.beginPath(); g.arc(45, 45, 42, 0, Math.PI * 2); g.fill();
  return c;
}

export function makePalmSprite(variant = 0) {
  const [c, g] = canvas(160, 260);
  g.strokeStyle = variant ? '#6e4a26' : '#7d5a30';
  g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(80, 258); g.quadraticCurveTo(88, 160, 74, 78); g.stroke();
  g.strokeStyle = variant ? '#2f9e4f' : '#37b45c';
  g.lineWidth = 11;
  const fronds = [[-70, -18, -34], [-52, -42, -20], [-18, -58, 2], [16, -58, 26], [52, -44, 44], [72, -20, 58]];
  for (const [dx, dy, bend] of fronds) {
    g.beginPath(); g.moveTo(74, 80);
    g.quadraticCurveTo(74 + dx * 0.55, 80 + dy * 0.5 + bend * 0.3, 74 + dx, 80 + dy + bend * 0.2);
    g.stroke();
  }
  g.fillStyle = '#8a5a20';
  g.beginPath(); g.arc(66, 84, 8, 0, Math.PI * 2); g.arc(82, 88, 8, 0, Math.PI * 2); g.fill();
  return c;
}

export function makeBillboardSprite(lines, bg, fg) {
  const [c, g] = canvas(360, 150);
  g.fillStyle = '#22242c'; g.fillRect(0, 0, 360, 150);
  g.fillStyle = bg; g.fillRect(8, 8, 344, 134);
  g.fillStyle = fg;
  g.font = 'bold 44px Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(lines[0], 180, 52);
  g.font = 'bold 26px Arial, sans-serif';
  g.fillText(lines[1], 180, 104);
  g.fillStyle = '#22242c'; g.fillRect(150, 0, 12, 150); g.fillRect(198, 0, 12, 150);
  return c;
}

export function makeGrandstandSprite() {
  const [c, g] = canvas(420, 170);
  g.fillStyle = '#2b2f3a';
  g.fillRect(0, 0, 420, 170);
  const rows = ['#ff5a4d', '#ffd23e', '#3ec6ff', '#7dff6a', '#ff8ad9'];
  for (let r = 0; r < 4; r += 1) {
    for (let i = 0; i < 14; i += 1) {
      g.fillStyle = rows[(i + r) % rows.length];
      g.beginPath(); g.arc(22 + i * 29, 34 + r * 34, 9, 0, Math.PI * 2); g.fill();
    }
  }
  g.fillStyle = '#101623'; g.fillRect(0, 148, 420, 22);
  g.fillStyle = '#ffe45e'; g.font = 'bold 20px Arial, sans-serif';
  g.textAlign = 'center'; g.fillText('★ MONSOON BAY ★', 210, 164);
  return c;
}

export function makeGantrySprite() {
  const [c, g] = canvas(640, 120);
  // Checkered top band.
  const s = 20;
  for (let x = 0; x < 640; x += s) {
    for (let y = 0; y < 40; y += s) {
      g.fillStyle = ((x + y) / s) % 2 === 0 ? '#111111' : '#ffffff';
      g.fillRect(x, y, s, s);
    }
  }
  g.fillStyle = '#12355b'; g.fillRect(0, 40, 640, 56);
  g.fillStyle = '#ffffff';
  g.font = 'bold 40px Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('MONSOON BAY GP', 320, 68);
  g.fillStyle = '#ffe45e'; g.font = 'bold 20px Arial, sans-serif';
  g.fillText('★ FINISH ★', 320, 104 - 12);
  g.fillStyle = '#12355b';
  g.fillRect(0, 0, 14, 120); g.fillRect(626, 0, 14, 120);
  return c;
}

export function makeFlagpoleSprite() {
  const [c, g] = canvas(90, 260);
  g.strokeStyle = '#dfe6f2'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(20, 258); g.lineTo(20, 8); g.stroke();
  g.fillStyle = '#ff4d6d';
  g.beginPath(); g.moveTo(20, 10); g.lineTo(78, 26); g.lineTo(20, 44); g.closePath(); g.fill();
  return c;
}

export function makeUmbrellaSprite() {
  const [c, g] = canvas(140, 130);
  g.strokeStyle = '#7d5a30'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(70, 128); g.lineTo(70, 52); g.stroke();
  const cols = ['#ff5a4d', '#ffffff', '#3ec6ff', '#ffffff', '#ffd23e'];
  for (let i = 0; i < 5; i += 1) {
    g.fillStyle = cols[i];
    g.beginPath(); g.moveTo(70, 52);
    g.arc(70, 52, 58, Math.PI + (i * Math.PI) / 5, Math.PI + ((i + 1) * Math.PI) / 5);
    g.closePath(); g.fill();
  }
  return c;
}

export function makeTyresSprite() {
  const [c, g] = canvas(120, 110);
  const tyre = (x, y) => {
    g.fillStyle = '#14161c'; g.beginPath(); g.arc(x, y, 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a3f4a'; g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#14161c'; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
  };
  tyre(34, 78); tyre(86, 78); tyre(60, 34);
  return c;
}

export function makeConfettiSprite(color) {
  const [c, g] = canvas(24, 24);
  g.fillStyle = color;
  g.fillRect(4, 6, 16, 10);
  return c;
}
