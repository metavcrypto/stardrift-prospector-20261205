// Game orchestrator: state machine (title → playing → ended), the update loop
// and the reward math that makes routing a real decision.

import { CONFIG } from './config.js';
import { generateSector } from './worldgen.js';
import { createShip, updateShip, drawShip } from './ship.js';
import { createScanner, nearestScanTarget, updateScanner, startScan, drawScanner, drawScanHint } from './scanner.js';
import { createHud, pushLog, showDiscovery, updateHud, drawHud, drawTitleScreen, drawEndScreen } from './hud.js';
import { drawBackground, drawHomeStar } from './starfield.js';
import { drawPlanet } from './planets.js';
import { consumeScanPress } from './input.js';

export function createGame(seed) {
  const sector = generateSector(seed);
  const game = {
    state: 'title',        // title | playing | ended
    seed,
    sector,
    ship: createShip(seed),
    scanner: createScanner(),
    hud: createHud(),
    camera: { x: 120, y: 0, zoom: 1.0 },
    fuel: CONFIG.fuelStart,
    credits: 0,
    discoveredCount: 0,
    beaconsFound: 0,
    travelDistance: 0,
    time: 0,
    nearestUndiscovered: null,
    screenshotMode: null,  // set from the URL for reproducible captures
  };
  game.seedLabel = () => `SD-${String(seed % 10000).padStart(4, '0')}`;
  game.distanceFromHome = () => Math.hypot(game.ship.x, game.ship.y);
  game.totalBodies = totalBodies(game);
  game.pilotRating = () => {
    const score = game.credits + game.discoveredCount * 50 + game.beaconsFound * 120;
    if (score >= 1400) return 'Deep Void Ace';
    if (score >= 800) return 'Seasoned Surveyor';
    if (score >= 350) return 'Provisioner';
    return 'Rookie Drifter';
  };
  return game;
}

export function totalBodies(game) {
  return game.sector.planets.length + game.sector.beacons.length;
}

export function startRun(game) {
  game.state = 'playing';
  pushLog(game.hud, { kind: 'info', text: `sector ${game.seedLabel()} — survey contract opened` });
}

export function updateGame(game, input, dt, viewW, viewH) {
  game.time += dt;

  if (game.state === 'title') {
    if (input.enterPressed) startRun(game);
    input.enterPressed = false;
    return;
  }
  if (game.state === 'ended') {
    if (input.enterPressed) resetRun(game, (game.seed + 1) >>> 0);
    input.enterPressed = false;
    return;
  }

  // Aim: convert the screen cursor to world space (camera owns the math).
  input.aimX = input.mouseCX + game.camera.x;
  input.aimY = input.mouseCY + game.camera.y;

  const prevX = game.ship.x;
  const prevY = game.ship.y;
  const burn = (input.thrust ? CONFIG.fuelPerSecondThrust : 0) * dt + (input.brake ? CONFIG.fuelPerSecondBrake : 0) * dt;
  updateShip(game.ship, input, game.fuel, dt);
  game.fuel = Math.max(0, game.fuel - burn);
  game.travelDistance += Math.hypot(game.ship.x - prevX, game.ship.y - prevY);

  // Scanning.
  game.nearestUndiscovered = nearestScanTarget(game.scanner, game.ship, game.sector);
  const target = game.nearestUndiscovered;
  if (consumeScanPress(input) && game.fuel >= CONFIG.fuelScanCost) {
    if (target && startScan(game.scanner, target)) game.fuel -= CONFIG.fuelScanCost;
  }
  const finished = updateScanner(game.scanner, game.ship, dt);
  if (finished) applyDiscovery(game, finished);

  updateHud(game.hud, game.ship, dt);

  // Camera eases toward the ship with a slight lead along the velocity.
  const lead = 0.18;
  const targetX = game.ship.x + game.ship.vx * lead;
  const targetY = game.ship.y + game.ship.vy * lead;
  game.camera.x += (targetX - game.camera.x) * CONFIG.cameraLerp;
  game.camera.y += (targetY - game.camera.y) * CONFIG.cameraLerp;

  if (game.fuel <= 0 && Math.hypot(game.ship.vx, game.ship.vy) < 8) {
    game.state = 'ended';
  }
}

function applyDiscovery(game, body) {
  body.discovered = true;
  if (body.kind === 'planet') game.discoveredCount++;
  else game.beaconsFound++;

  const fromHome = Math.hypot(body.x, body.y);
  const bonus = 1 + Math.floor(fromHome / CONFIG.distanceBonusPer) * 0.1;
  const fuelGain = Math.round(body.fuel);
  const creditGain = Math.round(body.credits * bonus);
  game.fuel = Math.min(CONFIG.fuelMax, game.fuel + fuelGain);
  game.credits += creditGain;

  showDiscovery(game.hud, body, fuelGain, creditGain, bonus);
  pushLog(game.hud, {
    kind: body.kind,
    text: `${body.name} — ${body.kind === 'beacon' ? 'beacon' : body.type} (+${fuelGain}f +${creditGain}c)`,
  });
}

export function resetRun(game, newSeed) {
  const fresh = createGame(newSeed);
  Object.assign(game, fresh);
  startRun(game);
}

// Reproducible screenshot states: the URL ?shot= mode scripts a moment of
// play so captures always show the game at its best, on the same seed.
export function setupScreenshotState(game, mode) {
  game.screenshotMode = mode;
  startRun(game);
  game.time = 8;
  game.frozen = true;
  const far = game.sector.planets[10];
  const beacon = game.sector.beacons[0];

  // Earlier finds so the log and counters read like mid-run.
  for (const body of [game.sector.planets[0], game.sector.planets[1]]) {
    body.discovered = true;
    game.discoveredCount++;
    game.credits += body.credits;
    pushLog(game.hud, { kind: 'planet', text: `${body.name} — ${body.type} (+${body.fuel}f +${body.credits}c)` });
  }
  game.credits += 120;

  if (mode === 'explore' || mode === 'scan') {
    // Anchor on an undiscovered world; pull a second one into frame if the
    // seed has a neighbour nearby, so the shot never looks empty.
    game.camera.zoom = 1.35;
    game.fuel = 62;
    const anchor = game.sector.planets[2];
    const anchorOff = { x: -190, y: -130 };
    game.ship.x = anchor.x + anchorOff.x;
    game.ship.y = anchor.y + anchorOff.y;
    game.ship.vx = -30;
    game.ship.vy = 22;
    game.ship.angle = Math.atan2(-anchorOff.y, -anchorOff.x);
    game.ship.trail = Array.from({ length: 40 }, (_, i) => ({
      x: game.ship.x - (39 - i) * 3.2,
      y: game.ship.y + (39 - i) * 1.4,
      life: 0.25 + (i / 40) * 0.7,
    }));
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    if (mode === 'scan') {
      game.scanner.active = { target: anchor, elapsed: CONFIG.scanDuration * 0.62 };
    } else {
      game.nearestUndiscovered = nearestScanTarget(game.scanner, game.ship, game.sector);
    }
  }
  if (mode === 'log') {
    // A beacon within view and a fresh discovery card on screen.
    game.camera.zoom = 1.2;
    game.fuel = 62;
    beacon.discovered = true;
    game.beaconsFound++;
    game.credits += CONFIG.beaconCredits;
    pushLog(game.hud, { kind: 'beacon', text: `${beacon.name} — beacon (+${CONFIG.beaconFuel}f +${CONFIG.beaconCredits}c)` });
    showDiscovery(game.hud, beacon, CONFIG.beaconFuel, CONFIG.beaconCredits, 2.4);
    game.hud.popup.age = 1.2;
    game.ship.x = beacon.x - 200;
    game.ship.y = beacon.y - 140;
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    game.ship.angle = Math.atan2(140, 200);
    game.ship.trail = Array.from({ length: 40 }, (_, i) => ({
      x: game.ship.x - (39 - i) * 3.0,
      y: game.ship.y + (39 - i) * 1.2,
      life: 0.25 + (i / 40) * 0.7,
    }));
    game.nearestUndiscovered = far;
  }
}

export function drawGame(ctx, game, input, viewW, viewH) {
  const t = game.time;

  drawBackground(ctx, game.sector, game.camera, viewW, viewH, t);

  // World pass: centered on the camera, scaled by its zoom.
  ctx.save();
  ctx.translate(viewW / 2, viewH / 2);
  ctx.scale(game.camera.zoom, game.camera.zoom);
  drawHomeStar(ctx, game.camera);
  for (const planet of game.sector.planets) {
    const isTarget = game.scanner.active?.target === planet;
    drawPlanet(ctx, planet, game.camera, t, isTarget);
  }
  for (const beacon of game.sector.beacons) drawBeacon(ctx, beacon, game.camera, t);

  if (game.state !== 'title') {
    drawShip(ctx, game.ship, game.camera, t);
    drawScanner(ctx, game.scanner, game.camera, game.ship);
    if (game.nearestUndiscovered && !game.scanner.active) {
      drawScanHint(ctx, game.nearestUndiscovered, game.camera);
    }
  }
  ctx.restore();

  drawHud(ctx, game.hud, game, viewW, viewH, t);

  if (game.state === 'title') drawTitleScreen(ctx, viewW, viewH, t);
  if (game.state === 'ended') drawEndScreen(ctx, game, viewW, viewH);
}

function drawBeacon(ctx, beacon, camera, t) {
  const sx = beacon.x - camera.x;
  const sy = beacon.y - camera.y;
  if (sx < -200 || sy < -200 || sx > ctx.canvas.width + 200 || sy > ctx.canvas.height + 200) return;

  // A pulsing lattice diamond — machine-made, unmistakably not a world.
  const pulse = 0.8 + 0.2 * Math.sin(t * 3 + beacon.x);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(t * 0.6);
  ctx.strokeStyle = beacon.discovered ? 'rgba(255, 180, 92, 0.9)' : 'rgba(255, 200, 120, 0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-beacon.radius * pulse, -beacon.radius * pulse, beacon.radius * 2 * pulse, beacon.radius * 2 * pulse);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-beacon.radius * 0.7, -beacon.radius * 0.7, beacon.radius * 1.4, beacon.radius * 1.4);
  ctx.restore();

  // Radiating signal rings.
  for (let i = 0; i < 2; i++) {
    const p = ((t * 0.7 + i * 0.5) % 1);
    ctx.strokeStyle = `rgba(255, 190, 110, ${0.4 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, beacon.radius + p * 60, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!beacon.discovered) {
    ctx.font = '10px "Menlo", monospace';
    ctx.fillStyle = '#ffcf9a';
    ctx.textAlign = 'center';
    ctx.fillText('SIGNAL', sx, sy - beacon.radius - 14);
  }
}

// Small extension point the input module does not own: Enter to start/restart.
export function watchEnter(game, input) {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Enter') input.enterPressed = true;
  });
}
