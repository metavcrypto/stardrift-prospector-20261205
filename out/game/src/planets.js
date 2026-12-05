// Planet painting: six world classes, each drawn to read as a place in one
// glance — shading, atmosphere rim, rings, surface speckle. All vector.

const TYPE_STYLE = {
  rocky:    { base: '#a8795a', dark: '#5e4230', atmo: 'rgba(200,150,110,0.25)', speckle: '#7c5a42' },
  ocean:    { base: '#3f8fd4', dark: '#1c4a80', atmo: 'rgba(110,190,255,0.35)', speckle: '#7fc4ee' },
  ice:      { base: '#cfe6f2', dark: '#7ea8bd', atmo: 'rgba(190,230,250,0.30)', speckle: '#ffffff' },
  volcanic: { base: '#8a3d2c', dark: '#3c1712', atmo: 'rgba(255,110,60,0.35)', speckle: '#ff7a3c' },
  gas:      { base: '#d8b46a', dark: '#8a6a34', atmo: 'rgba(230,200,140,0.28)', speckle: '#f2dcab' },
  verdant:  { base: '#5fb56e', dark: '#2c6a3c', atmo: 'rgba(140,240,160,0.30)', speckle: '#a8e2b0' },
};

export function drawPlanet(ctx, planet, camera, time, isTarget) {
  const sx = planet.x - camera.x;
  const sy = planet.y - camera.y;
  const r = planet.radius;
  const style = TYPE_STYLE[planet.type];

  // Off-screen planets still glow faintly at the edge — handled by HUD arrows,
  // here we just skip pixels that cannot land.
  if (sx < -300 || sy < -300 || sx > ctx.canvas.width + 300 || sy > ctx.canvas.height + 300) return;

  ctx.save();
  ctx.translate(sx, sy);

  if (planet.hasRing) drawRing(ctx, r, style, false);

  // Body with day-side lit toward the home star.
  const lx = Math.cos(planet.lightAngle) * r * 0.5;
  const ly = Math.sin(planet.lightAngle) * r * 0.5;
  const body = ctx.createRadialGradient(lx, ly, r * 0.15, 0, 0, r * 1.25);
  body.addColorStop(0, style.base);
  body.addColorStop(0.55, shade(style.base, -0.15));
  body.addColorStop(1, style.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  drawSurfaceDetail(ctx, r, planet, style);

  // Atmosphere rim.
  ctx.strokeStyle = style.atmo;
  ctx.lineWidth = Math.max(3, r * 0.14);
  ctx.beginPath();
  ctx.arc(0, 0, r + ctx.lineWidth * 0.4, 0, Math.PI * 2);
  ctx.stroke();

  if (planet.hasRing) drawRing(ctx, r, style, true);

  // Undiscovered worlds keep their look but carry a faint survey marker.
  if (!planet.discovered) {
    ctx.fillStyle = 'rgba(6, 10, 20, 0.12)';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    drawUnknownMark(ctx, r, time);
  }

  // Target reticle pulses on the planet the player is scanning.
  if (isTarget) drawReticle(ctx, r, time);

  ctx.restore();
}

function drawRing(ctx, r, style, frontHalf) {
  ctx.save();
  ctx.rotate(-0.45);
  ctx.strokeStyle = 'rgba(230, 205, 160, 0.55)';
  ctx.lineWidth = r * 0.22;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.75, r * 0.55, 0, frontHalf ? 0 : Math.PI, frontHalf ? Math.PI : Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 235, 200, 0.28)';
  ctx.lineWidth = r * 0.08;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 2.05, r * 0.66, 0, frontHalf ? 0 : Math.PI, frontHalf ? Math.PI : Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSurfaceDetail(ctx, r, planet, style) {
  // Deterministic speckle from the planet's own seed: craters, caps, storms.
  let s = planet.speckleSeed;
  const spots = Math.floor(r / 5);
  for (let i = 0; i < spots; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const a = (s % 360) * (Math.PI / 180);
    s = (s * 1664525 + 1013904223) >>> 0;
    const dist = (s % 100) / 100 * r * 0.75;
    s = (s * 1664525 + 1013904223) >>> 0;
    const size = 2 + (s % 100) / 100 * r * 0.16;
    ctx.globalAlpha = 0.30;
    ctx.fillStyle = planet.type === 'volcanic' ? style.speckle : shade(style.speckle, -0.2);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawUnknownMark(ctx, r, time) {
  ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 3);
  ctx.font = `${Math.max(11, r * 0.45)}px "Menlo", monospace`;
  ctx.fillStyle = '#bfe6ff';
  ctx.textAlign = 'center';
  ctx.fillText('?', 0, -r - 8);
  ctx.globalAlpha = 1;
}

function drawReticle(ctx, r, time) {
  const pulse = 1 + 0.08 * Math.sin(time * 6);
  ctx.strokeStyle = 'rgba(120, 255, 200, 0.9)';
  ctx.lineWidth = 2;
  const g = r * 1.5 * pulse;
  for (let q = 0; q < 4; q++) {
    const start = q * Math.PI / 2 + time * 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, g, start, start + Math.PI / 4);
    ctx.stroke();
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + Math.round(255 * amt)));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + Math.round(255 * amt)));
  const b = Math.max(0, Math.min(255, (n & 255) + Math.round(255 * amt)));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

export function planetStyle(type) {
  return TYPE_STYLE[type];
}
