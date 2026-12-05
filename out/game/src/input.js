// Keyboard and mouse state, normalized into intents the ship can read.

export function createInput(canvas) {
  const state = {
    thrust: false,
    brake: false,
    scanPressed: false,
    aimX: 0,
    aimY: 0,           // aim target in world coordinates
    mouseCX: 0,
    mouseCY: 0,
  };

  const KEY_THRUST = ['KeyW', 'ArrowUp'];
  const KEY_BRAKE = ['KeyS', 'ArrowDown'];

  window.addEventListener('keydown', (e) => {
    if (KEY_THRUST.includes(e.code)) state.thrust = true;
    if (KEY_BRAKE.includes(e.code)) state.brake = true;
    if (e.code === 'KeyE' && !e.repeat) state.scanPressed = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    if (KEY_THRUST.includes(e.code)) state.thrust = false;
    if (KEY_BRAKE.includes(e.code)) state.brake = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    state.mouseCX = e.offsetX;
    state.mouseCY = e.offsetY;
  });

  return state;
}

// The aim point is stored as the screen cursor; game.js converts it into
// world space each frame (it owns the camera).
export function consumeScanPress(input) {
  const pressed = input.scanPressed;
  input.scanPressed = false;
  return pressed;
}
