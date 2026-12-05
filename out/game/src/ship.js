// The prospector ship: inertial flight model and its vector body.
// Velocity persists — every burn is a commitment, which is the core decision.

import { CONFIG } from './config.js';

export function createShip(seed) {
  return {
    x: 120,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    thrusting: false,
    braking: false,
    trail: [],           // recent positions for the drift ribbon
    seed,
  };
}

export function updateShip(ship, input, fuel, dt) {
  // Aim at the mouse cursor; thrust along the nose.
  const aim = Math.atan2(input.aimY - ship.y, input.aimX - ship.x);
  ship.angle = aim;

  ship.thrusting = false;
  ship.braking = false;

  if (input.thrust && fuel > 0) {
    ship.vx += Math.cos(aim) * CONFIG.thrustAccel * dt;
    ship.vy += Math.sin(aim) * CONFIG.thrustAccel * dt;
    ship.thrusting = true;
  }
  if (input.brake && fuel > 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 4) {
      const decel = Math.min(CONFIG.brakeDecel * dt, speed);
      ship.vx -= (ship.vx / speed) * decel;
      ship.vy -= (ship.vy / speed) * decel;
      ship.braking = true;
    }
  }

  // Soft cap so burns feel weighty but never runaway.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }

  ship.vx *= CONFIG.driftDamping;
  ship.vy *= CONFIG.driftDamping;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Keep inside the sector: a gentle push back at the rim, no hard wall.
  const dist = Math.hypot(ship.x, ship.y);
  if (dist > CONFIG.sectorRadius) {
    const push = (dist - CONFIG.sectorRadius) * 2;
    ship.vx -= (ship.x / dist) * push;
    ship.vy -= (ship.y / dist) * push;
  }

  // Drift ribbon: every burned pixel of momentum leaves a visible trail.
  ship.trail.push({ x: ship.x, y: ship.y, life: ship.thrusting ? 1.0 : 0.55 });
  if (ship.trail.length > 90) ship.trail.shift();
  for (const p of ship.trail) p.life -= dt * 0.9;
}

export function drawShip(ctx, ship, camera, time) {
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;

  // Drift ribbon behind the hull.
  ctx.lineWidth = 2;
  for (let i = 1; i < ship.trail.length; i++) {
    const a = ship.trail[i].life;
    if (a <= 0) continue;
    ctx.strokeStyle = ship.trail[i].life > 0.7
      ? `rgba(255, 170, 80, ${a * 0.8})`
      : `rgba(120, 180, 255, ${a * 0.35})`;
    ctx.beginPath();
    ctx.moveTo(ship.trail[i - 1].x - camera.x, ship.trail[i - 1].y - camera.y);
    ctx.lineTo(ship.trail[i].x - camera.x, ship.trail[i].y - camera.y);
    ctx.stroke();
  }

  // Engine flame — longer when braking (retro jets flank the nose).
  if (ship.thrusting) {
    const flick = 0.75 + 0.25 * Math.sin(time * 40);
    const flame = ctx.createLinearGradient(sx, sy, sx - Math.cos(ship.angle) * 34 * flick, sy - Math.sin(ship.angle) * 34 * flick);
    flame.addColorStop(0, 'rgba(255, 220, 140, 0.95)');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(sx - Math.cos(ship.angle - 0.35) * 10, sy - Math.sin(ship.angle - 0.35) * 10);
    ctx.lineTo(sx - Math.cos(ship.angle) * 34 * flick, sy - Math.sin(ship.angle) * 34 * flick);
    ctx.lineTo(sx - Math.cos(ship.angle + 0.35) * 10, sy - Math.sin(ship.angle + 0.35) * 10);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a dart silhouette you know at any zoom.
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#d8e4f2';
  ctx.strokeStyle = '#31435a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, 9);
  ctx.lineTo(-5, 3);
  ctx.lineTo(-5, -3);
  ctx.lineTo(-10, -9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cockpit glint.
  ctx.fillStyle = '#7fe3ff';
  ctx.beginPath();
  ctx.arc(6, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  if (ship.braking) {
    ctx.fillStyle = 'rgba(140, 200, 255, 0.9)';
    ctx.fillRect(-9, -8, 3, 4);
    ctx.fillRect(-9, 4, 3, 4);
  }
  ctx.restore();
}
