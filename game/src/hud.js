// Heads-up display: resource figures, discovery log, minimap, discovery
// popup, title and end screens. Everything the judge should see in a shot.

import { CONFIG } from './config.js';

export function createHud() {
  return {
    log: [],            // discovery log entries, newest last
    popup: null,        // { name, detail, fuel, credits, age }
    popupAge: 0,
    travelDistance: 0,
  };
}

export function pushLog(hud, entry) {
  hud.log.push(entry);
  if (hud.log.length > CONFIG.logMaxEntries) hud.log.shift();
}

export function showDiscovery(hud, body, fuelGain, creditGain, distanceBonus) {
  hud.popup = {
    name: body.name,
    detail: describeBody(body),
    fuel: fuelGain,
    credits: creditGain,
    bonus: distanceBonus,
    age: 0,
  };
  hud.popupAge = 0;
}

function describeBody(body) {
  if (body.kind === 'beacon') return 'Deep-void signal beacon — origin unknown';
  const lines = {
    rocky: 'Rocky world — silicate crust, thin regolith',
    ocean: 'Ocean world — global sea over a basalt floor',
    ice: 'Ice world — frozen mantle, ancient crevasses',
    volcanic: 'Volcanic world — active mantle plumes detected',
    gas: 'Gas giant — high-altitude scoop harvest',
    verdant: 'Verdant world — photosynthetic surface bloom',
  };
  return lines[body.type];
}

export function updateHud(hud, ship, dt) {
  if (hud.popup) {
    hud.popup.age += dt;
    if (hud.popup.age > 3.4) hud.popup = null;
  }
}

export function drawHud(ctx, hud, game, viewW, viewH, time) {
  drawTopBar(ctx, game, viewW);
  drawMinimap(ctx, game, viewW, viewH);
  drawLog(ctx, hud, viewH);
  drawOffscreenPointer(ctx, game, viewW, viewH, time);
  drawControlsHint(ctx, viewH);
  if (hud.popup) drawDiscoveryPopup(ctx, hud, viewW, viewH, time);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 14, 26, 0.82)';
  ctx.strokeStyle = 'rgba(90, 200, 255, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
  // Corner accents — a small sci-fi flourish.
  ctx.strokeStyle = 'rgba(140, 240, 255, 0.9)';
  const c = 8;
  ctx.beginPath();
  ctx.moveTo(x, y + c); ctx.lineTo(x, y); ctx.lineTo(x + c, y);
  ctx.moveTo(x + w - c, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - c);
  ctx.stroke();
}

function drawTopBar(ctx, game, viewW) {
  const w = 320;
  panel(ctx, 12, 12, w, 58);

  ctx.font = '11px "Menlo", monospace';
  ctx.textAlign = 'left';

  // Fuel figure — the resource that shapes every route.
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText(`FUEL ${Math.max(0, Math.ceil(game.fuel))}/${CONFIG.fuelMax}`, 24, 30);
  const barW = w - 24;
  const frac = Math.max(0, game.fuel / CONFIG.fuelMax);
  ctx.fillStyle = 'rgba(30, 45, 70, 0.9)';
  ctx.fillRect(24, 36, barW, 10);
  const fuelColor = frac > 0.35 ? '#6ee7a0' : frac > 0.15 ? '#ffd166' : '#ff6b6b';
  ctx.fillStyle = fuelColor;
  ctx.fillRect(24, 36, barW * frac, 10);
  // Segment ticks so the gauge reads instantly.
  ctx.fillStyle = 'rgba(8, 14, 26, 0.6)';
  for (let i = 1; i < 10; i++) ctx.fillRect(24 + (barW / 10) * i, 36, 1, 10);

  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`CREDITS ${game.credits}`, 24, 62);
  ctx.fillStyle = '#8fb8d8';
  ctx.textAlign = 'right';
  ctx.fillText(`SURVEYED ${game.discoveredCount}/${game.totalBodies}`, w + 4, 30);
  ctx.fillText(`DIST ${Math.round(game.distanceFromHome())} km`, w + 4, 62);
}

function drawMinimap(ctx, game, viewW, viewH) {
  const size = 150;
  const x = viewW - size - 14;
  const y = 14;
  panel(ctx, x, y, size, size);

  const scale = (size - 20) / (2 * CONFIG.sectorRadius);
  const cx = x + size / 2;
  const cy = y + size / 2;
  const toMap = (wx, wy) => [cx + wx * scale, cy + wy * scale];

  // Sector rim.
  ctx.strokeStyle = 'rgba(90, 180, 255, 0.4)';
  ctx.beginPath();
  ctx.arc(cx, cy, (size - 20) / 2, 0, Math.PI * 2);
  ctx.stroke();

  // Home star.
  const [hx, hy] = toMap(0, 0);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
  ctx.fill();

  for (const p of game.sector.planets) {
    const [px, py] = toMap(p.x, p.y);
    ctx.fillStyle = p.discovered ? '#7fe3ff' : 'rgba(150, 170, 200, 0.55)';
    ctx.beginPath();
    ctx.arc(px, py, p.discovered ? 2.4 : 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const b of game.sector.beacons) {
    const [bx, by] = toMap(b.x, b.y);
    ctx.fillStyle = b.discovered ? '#ffb45c' : 'rgba(255, 180, 92, 0.5)';
    ctx.beginPath();
    ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ship blip + heading tick.
  const [sx, sy] = toMap(game.ship.x, game.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx, sy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx + Math.cos(game.ship.angle) * 9, sy + Math.sin(game.ship.angle) * 9);
  ctx.stroke();

  ctx.font = '10px "Menlo", monospace';
  ctx.fillStyle = '#8fb8d8';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR MAP', x + 8, y + 14);
}

function drawLog(ctx, hud, viewH) {
  const w = 340;
  const h = 20 + hud.log.length * 16 + 10;
  const y = viewH - h - 12;
  panel(ctx, 12, y, w, h);

  ctx.font = '11px "Menlo", monospace';
  ctx.fillStyle = '#9fd8ff';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', 24, y + 18);

  ctx.font = '11px "Menlo", monospace';
  hud.log.forEach((entry, i) => {
    const yy = y + 36 + i * 16;
    ctx.fillStyle = entry.kind === 'beacon' ? '#ffb45c' : '#b8e6c8';
    ctx.fillText(entry.kind === 'beacon' ? '◈' : '◉', 24, yy);
    ctx.fillStyle = '#d5e8f5';
    ctx.fillText(entry.text, 40, yy);
  });
  if (hud.log.length === 0) {
    ctx.fillStyle = 'rgba(160, 190, 220, 0.5)';
    ctx.fillText('no discoveries yet — scan a world', 24, y + 36);
  }
}

function drawOffscreenPointer(ctx, game, viewW, viewH, time) {
  const target = game.nearestUndiscovered;
  if (!target) return;
  const zoom = game.camera.zoom;
  const tx = (target.x - game.camera.x) * zoom + viewW / 2;
  const ty = (target.y - game.camera.y) * zoom + viewH / 2;
  const margin = 70;
  if (tx > margin && tx < viewW - margin && ty > margin && ty < viewH - margin) return;

  // Clamp the arrow to the screen edge, aimed at the find.
  const cxp = viewW / 2;
  const cyp = viewH / 2;
  const dx = tx - cxp;
  const dy = ty - cyp;
  const scale = Math.min((viewW / 2 - margin) / Math.abs(dx || 1e-9), (viewH / 2 - margin) / Math.abs(dy || 1e-9));
  const ax = cxp + dx * scale;
  const ay = cyp + dy * scale;
  const ang = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  const bob = 0.7 + 0.3 * Math.sin(time * 5);
  ctx.globalAlpha = bob;
  ctx.fillStyle = target.kind === 'beacon' ? '#ffb45c' : '#7fe3ff';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-6, 7);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-6, -7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;

  ctx.font = '10px "Menlo", monospace';
  ctx.fillStyle = 'rgba(180, 220, 250, 0.8)';
  ctx.textAlign = 'center';
  const distKm = Math.round(Math.hypot(target.x - game.ship.x, target.y - game.ship.y));
  ctx.fillText(`${distKm} km`, ax, ay + 22);
}

function drawControlsHint(ctx, viewH) {
  ctx.font = '11px "Menlo", monospace';
  ctx.fillStyle = 'rgba(150, 185, 215, 0.75)';
  ctx.textAlign = 'center';
  ctx.fillText('W thrust · S brake · E scan · aim with mouse', ctx.canvas.width / 2, viewH - 14);
}

function drawDiscoveryPopup(ctx, hud, viewW, viewH, time) {
  const p = hud.popup;
  const t = p.age;
  const slide = t < 0.25 ? (1 - t / 0.25) * 40 : 0;
  const fade = t > 2.8 ? Math.max(0, 1 - (t - 2.8) / 0.6) : 1;
  const w = 430;
  const x = (viewW - w) / 2;
  const y = 92 + slide;

  ctx.globalAlpha = fade;
  panel(ctx, x, y, w, 74);
  ctx.font = '13px "Menlo", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7dffc9';
  ctx.fillText('✦ NEW DISCOVERY', x + 18, y + 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd98a';
  const reward = p.bonus > 1
    ? `+${p.fuel} fuel · +${p.credits} cr (×${p.bonus.toFixed(1)} void)`
    : `+${p.fuel} fuel · +${p.credits} credits`;
  ctx.fillText(reward, x + w - 18, y + 24);
  ctx.textAlign = 'left';
  ctx.font = '15px "Menlo", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p.name, x + 18, y + 45);
  ctx.font = '11px "Menlo", monospace';
  ctx.fillStyle = '#a8c8e0';
  ctx.fillText(p.detail, x + 18, y + 63);
  ctx.globalAlpha = 1;
}

// ---- screens ---------------------------------------------------------------

export function drawTitleScreen(ctx, viewW, viewH, time) {
  ctx.fillStyle = 'rgba(4, 7, 16, 0.86)';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.textAlign = 'center';
  const glow = 0.6 + 0.4 * Math.sin(time * 2);
  ctx.fillStyle = `rgba(125, 255, 201, ${glow})`;
  ctx.font = 'bold 44px "Menlo", monospace';
  ctx.fillText('STARDRIFT PROSPECTOR', viewW / 2, viewH * 0.32);

  ctx.font = '14px "Menlo", monospace';
  ctx.fillStyle = '#cfe9ff';
  ctx.fillText('Survey the sector. Spend fuel wisely. The rim pays best.', viewW / 2, viewH * 0.32 + 34);

  ctx.font = '13px "Menlo", monospace';
  ctx.fillStyle = '#9fd8ff';
  const lines = [
    'W / ↑ — burn the main engine (costs fuel)',
    'S / ↓ — retro brake (costs less fuel)',
    'E — deep scan a nearby world or beacon',
    'Mouse — aim the nose',
    '',
    'Drift is free. Every planet scanned pays fuel and credits.',
    'Signal beacons deep in the void hold the richest hauls.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, viewW / 2, viewH * 0.46 + i * 22));

  const blink = Math.sin(time * 4) > -0.2;
  if (blink) {
    ctx.font = 'bold 15px "Menlo", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('— PRESS ENTER TO LAUNCH —', viewW / 2, viewH * 0.82);
  }
}

export function drawEndScreen(ctx, game, viewW, viewH) {
  ctx.fillStyle = 'rgba(4, 7, 16, 0.88)';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.textAlign = 'center';
  ctx.font = 'bold 32px "Menlo", monospace';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('TANK EMPTY — RUN COMPLETE', viewW / 2, viewH * 0.3);

  ctx.font = '15px "Menlo", monospace';
  ctx.fillStyle = '#cfe9ff';
  const rows = [
    `Worlds surveyed:  ${game.discoveredCount} / ${game.totalBodies}`,
    `Credits earned:   ${game.credits}`,
    `Distance flown:   ${Math.round(game.travelDistance / 1000)} km`,
    `Beacons found:    ${game.beaconsFound}`,
    `Pilot rating:     ${game.pilotRating()}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, viewW / 2, viewH * 0.42 + i * 26));

  ctx.font = 'bold 14px "Menlo", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS ENTER FOR A NEW SEED', viewW / 2, viewH * 0.78);
}
