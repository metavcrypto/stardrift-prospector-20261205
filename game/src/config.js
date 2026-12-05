// StarDrift Prospector — global tuning constants.
// One file, one job: every number a designer would want to touch lives here.

export const CONFIG = {
  // --- world -------------------------------------------------------------
  sectorRadius: 6000,          // playable area radius around the home star
  planetCount: 34,             // surveyable planets scattered across the sector
  beaconCount: 5,              // deep-void signal beacons, the far-off jackpots
  homeStar: { x: 0, y: 0 },

  // --- ship physics ------------------------------------------------------
  thrustAccel: 260,            // px/s^2 while the engine burns
  brakeDecel: 180,             // px/s^2 while retro-burning
  maxSpeed: 620,               // soft speed cap, px/s
  driftDamping: 0.9995,        // per-frame velocity retention (space is frictionless)

  // --- fuel economy ------------------------------------------------------
  fuelMax: 100,
  fuelPerSecondThrust: 3.2,    // burning the main engine
  fuelPerSecondBrake: 1.4,     // retro burn is gentler
  fuelScanCost: 4,             // one scan pulse
  fuelStart: 100,

  // --- scanning ----------------------------------------------------------
  scanRange: 340,              // must be this close to pulse a planet
  scanDuration: 1.6,           // seconds of ring animation
  scanRadius: 520,             // how far the pulse visibly travels

  // --- rewards -----------------------------------------------------------
  creditsPerType: {            // base credits by planet class
    rocky: 60, ocean: 90, ice: 80, volcanic: 130, gas: 70, verdant: 150,
  },
  fuelPerType: {               // base fuel harvested by planet class
    rocky: 15, ocean: 30, ice: 25, volcanic: 10, gas: 55, verdant: 20,
  },
  distanceBonusPer: 900,       // +10% reward per this many px from home
  beaconCredits: 500,
  beaconFuel: 40,

  // --- presentation ------------------------------------------------------
  cameraLerp: 0.12,            // camera follows ship with easing
  zoomBase: 1.0,
  starLayerCount: 3,
  nebulaCount: 6,
  logMaxEntries: 7,            // entries kept on the visible discovery log
};
