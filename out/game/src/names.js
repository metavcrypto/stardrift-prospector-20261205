// Procedural naming for planets and beacons.
// Original invented names, assembled from syllable pools — no borrowed lore.

const PREFIX = [
  'Vel', 'Kor', 'Ath', 'Zer', 'Nym', 'Tal', 'Ori', 'Cas', 'Dra', 'Hel',
  'Ish', 'Lum', 'Mer', 'Nov', 'Oru', 'Pyr', 'Rha', 'Sel', 'Tha', 'Umb',
  'Vex', 'Wyn', 'Xan', 'Yel', 'Zao', 'Cir', 'Eok', 'Fay', 'Gly', 'Hed',
];

const SUFFIX = [
  'ara', 'ion', 'eth', 'una', 'ios', 'ara', 'yke', 'ora', 'ixa', 'une',
  'eus', 'ala', 'ryn', 'oth', 'ida', 'urn', 'ess', 'avi', 'oli', 'yra',
];

const DESIGNATOR = ['Prime', 'Minor', 'II', 'III', 'IV', 'V', 'VI', 'IX', 'XII', 'Ultima'];

const BEACON_NAMES = [
  'Hollow Chime', 'Pale Lantern', 'Deep Echo', 'Silent Forge',
  'Wandering Cord', 'Last Meridian', 'Ember Relic', 'Drifting Anthem',
];

export function planetName(rng, index) {
  const base = rng.pick(PREFIX) + rng.pick(SUFFIX);
  if (rng.chance(0.45)) return `${base} ${rng.pick(DESIGNATOR)}`;
  return base;
}

export function beaconName(rng) {
  return rng.pick(BEACON_NAMES) + ' Beacon';
}

export function captainHandle(rng) {
  return `Pilot ${rng.pick(PREFIX)}-${rng.int(10, 99)}`;
}
