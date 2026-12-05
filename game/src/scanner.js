// The deep scanner: range check, pulse animation, discovery handoff.
// A scan is a small spend of fuel that answers the map — the game's heartbeat.

import { CONFIG } from './config.js';

export function createScanner() {
  return {
    active: null,      // { target, elapsed }
    ringPhase: 0,
  };
}

export function nearestScanTarget(scanner, ship, sector) {
  let best = null;
  let bestDist = Infinity;
  const candidates = [...sector.planets, ...sector.beacons];
  for (const body of candidates) {
    if (body.discovered) continue;
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (d < CONFIG.scanRange && d < bestDist) {
      best = body;
      bestDist = d;
    }
  }
  return best;
}

// Returns the finished discovery, or null while the pulse is still travelling.
export function updateScanner(scanner, ship, dt) {
  if (!scanner.active) return null;
  scanner.active.elapsed += dt;
  scanner.ringPhase += dt;

  if (scanner.active.elapsed >= CONFIG.scanDuration) {
    const target = scanner.active.target;
    scanner.active = null;
    return target;
  }
  return null;
}

export function startScan(scanner, target) {
  if (scanner.active) return false;
  scanner.active = { target, elapsed: 0 };
  return true;
}

export function drawScanner(ctx, scanner, camera, ship) {
  if (!scanner.active) return;
  const t = scanner.active.elapsed / CONFIG.scanDuration;
  const target = scanner.active.target;
  const tx = target.x - camera.x;
  const ty = target.y - camera.y;

  // Concentric pulses flying from the ship toward the target.
  const shipX = ship.x - camera.x;
  const shipY = ship.y - camera.y;
  for (let i = 0; i < 3; i++) {
    const p = ((t * 1.6 + i * 0.33) % 1);
    const r = p * CONFIG.scanRadius * 0.7;
    ctx.strokeStyle = `rgba(110, 255, 200, ${0.5 * (1 - p)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(shipX, shipY, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Progress arc closing around the target.
  ctx.strokeStyle = 'rgba(120, 255, 210, 0.95)';
  ctx.lineWidth = 3;
  const rr = Math.max(target.radius * 1.6, 34);
  ctx.beginPath();
  ctx.arc(tx, ty, rr, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2);
  ctx.stroke();

  // Readout under the arc.
  ctx.font = '11px "Menlo", monospace';
  ctx.fillStyle = '#8affd6';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${Math.round(t * 100)}%`, tx, ty + rr + 16);
}

export function drawScanHint(ctx, target, camera) {
  if (!target || target.discovered) return;
  const tx = target.x - camera.x;
  const ty = target.y - camera.y;
  const bob = Math.sin(performance.now() / 400) * 4;
  ctx.font = '12px "Menlo", monospace';
  ctx.fillStyle = '#cfe9ff';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS [E] TO SCAN', tx, ty - target.radius - 26 + bob);
}
