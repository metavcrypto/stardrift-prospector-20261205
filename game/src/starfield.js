// Background painter: parallax star layers and soft nebula clouds.
// Draws in world space with per-layer parallax so distance reads as depth.

export function drawBackground(ctx, sector, camera, viewW, viewH, time) {
  // Deep space wash — very dark blue fading to black at the edges.
  const wash = ctx.createRadialGradient(viewW / 2, viewH / 2, 80, viewW / 2, viewH / 2, viewW * 0.75);
  wash.addColorStop(0, '#0b1026');
  wash.addColorStop(1, '#04060f');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, viewW, viewH);

  for (const nebula of sector.nebulas) drawNebula(ctx, nebula, camera);
  for (const layer of sector.starLayers) drawStarLayer(ctx, layer, camera, viewW, viewH, time);
}

function drawNebula(ctx, nebula, camera) {
  const sx = nebula.x - camera.x * 0.55;
  const sy = nebula.y - camera.y * 0.55;
  const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, nebula.radius);
  const h = nebula.hue;
  grad.addColorStop(0, `hsla(${h}, 70%, 55%, ${nebula.alpha})`);
  grad.addColorStop(0.5, `hsla(${h + 20}, 65%, 40%, ${nebula.alpha * 0.6})`);
  grad.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, nebula.radius, 0, Math.PI * 2);
  ctx.fill();

  // A brighter core knot so the cloud has structure, not just a blob.
  const knot = ctx.createRadialGradient(sx - nebula.radius * 0.2, sy + nebula.radius * 0.15, 0, sx - nebula.radius * 0.2, sy + nebula.radius * 0.15, nebula.radius * 0.35);
  knot.addColorStop(0, `hsla(${h + 40}, 80%, 72%, ${nebula.alpha * 1.4})`);
  knot.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
  ctx.fillStyle = knot;
  ctx.beginPath();
  ctx.arc(sx - nebula.radius * 0.2, sy + nebula.radius * 0.15, nebula.radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawStarLayer(ctx, layer, camera, viewW, viewH, time) {
  for (const star of layer.stars) {
    const sx = ((star.x - camera.x * layer.parallax) % (viewW + 200) + viewW + 200) % (viewW + 200) - 100;
    const sy = ((star.y - camera.y * layer.parallax) % (viewH + 200) + viewH + 200) % (viewH + 200) - 100;
    const tw = 0.65 + 0.35 * Math.sin(time * star.twinkleSpeed + star.twinklePhase);
    ctx.globalAlpha = star.baseAlpha * tw;
    ctx.fillStyle = star.tint;
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

export function drawHomeStar(ctx, camera) {
  const sx = 0 - camera.x;
  const sy = 0 - camera.y;
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 120);
  glow.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
  glow.addColorStop(0.25, 'rgba(255, 210, 120, 0.55)');
  glow.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3d0';
  ctx.beginPath();
  ctx.arc(sx, sy, 26, 0, Math.PI * 2);
  ctx.fill();
}
