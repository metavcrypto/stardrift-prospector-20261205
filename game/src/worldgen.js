// Sector generation: planets, beacons, nebulas and the star layers.
// Pure function of the seed — the same seed always rebuilds the same sector.

import { CONFIG } from './config.js';
import { makeRng } from './random.js';
import { planetName, beaconName } from './names.js';

const PLANET_TYPES = ['rocky', 'ocean', 'ice', 'volcanic', 'gas', 'verdant'];

export function generateSector(seed) {
  const rng = makeRng(seed);

  const planets = [];
  const beacons = [];

  // A handful of planets near home so the first minutes always teach the loop.
  for (let i = 0; i < 6; i++) {
    planets.push(makePlanet(rng, i, 500 + rng.range(0, 700)));
  }
  // The rest spread out to the rim — the far ones hide the big payouts.
  for (let i = 6; i < CONFIG.planetCount; i++) {
    const band = (i - 6) / (CONFIG.planetCount - 6);
    const minR = 900 + band * band * (CONFIG.sectorRadius - 1400);
    planets.push(makePlanet(rng, i, minR + rng.range(0, 500)));
  }

  // Beacons sit deep in the void, past the last ring of planets.
  for (let i = 0; i < CONFIG.beaconCount; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = CONFIG.sectorRadius * rng.range(0.82, 0.98);
    beacons.push({
      kind: 'beacon',
      id: `beacon-${i}`,
      name: beaconName(rng),
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      radius: 26,
      discovered: false,
      scanProgress: 0,
      credits: CONFIG.beaconCredits,
      fuel: CONFIG.beaconFuel,
    });
  }

  const nebulas = [];
  for (let i = 0; i < CONFIG.nebulaCount; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(0, CONFIG.sectorRadius);
    nebulas.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      radius: rng.range(500, 1400),
      hue: rng.pick([265, 195, 320, 175, 220]),
      alpha: rng.range(0.05, 0.12),
      seed: rng.int(0, 1e9),
    });
  }

  const starLayers = [];
  for (let layer = 0; layer < CONFIG.starLayerCount; layer++) {
    const stars = [];
    const count = 180 + layer * 60;
    for (let s = 0; s < count; s++) {
      stars.push({
        x: rng.range(-CONFIG.sectorRadius * 1.3, CONFIG.sectorRadius * 1.3),
        y: rng.range(-CONFIG.sectorRadius * 1.3, CONFIG.sectorRadius * 1.3),
        size: 0.4 + layer * 0.5 + rng.range(0, 1.2),
        baseAlpha: 0.35 + layer * 0.2 + rng.range(0, 0.3),
        twinklePhase: rng.range(0, Math.PI * 2),
        twinkleSpeed: rng.range(0.5, 2.2),
        tint: rng.chance(0.12) ? rng.pick(['#9fc8ff', '#ffd9a0', '#ffb0b0']) : '#ffffff',
      });
    }
    starLayers.push({ parallax: 0.25 + layer * 0.3, stars });
  }

  return { seed, planets, beacons, nebulas, starLayers, rng };
}

function makePlanet(rng, index, minRadius) {
  const angle = rng.range(0, Math.PI * 2);
  const dist = minRadius;
  const type = rng.pick(PLANET_TYPES);
  const radius = type === 'gas' ? rng.range(46, 64) : rng.range(22, 40);
  const name = planetName(rng, index);
  const hasRing = type === 'gas' && rng.chance(0.7);
  return {
    kind: 'planet',
    id: `planet-${index}`,
    name,
    type,
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    radius,
    hasRing,
    lightAngle: rng.range(0, Math.PI * 2),
    speckleSeed: rng.int(0, 1e9),
    discovered: false,
    scanProgress: 0,
    credits: Math.round(CONFIG.creditsPerType[type]),
    fuel: CONFIG.fuelPerType[type],
  };
}
