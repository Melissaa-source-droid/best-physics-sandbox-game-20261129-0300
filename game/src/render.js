// Rendering: everything the player sees, painted on one canvas. A warm sky
// with drifting clouds, the dashed SKY LINE the tower must pass, the ground,
// every part drawn as its material (crates as wood boxes, planks as beams,
// ropes as hanging chains, springs as coils), the build toolbar across the
// top, and the score panel: height, held time, score and best.
import { COLORS, GROUND_Y, SKY_LINE_Y, TOOLBAR_H, VIEW } from './config.js';
import { toolbarButtons } from './input.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas, world, engineApi, drag) {
  const ctx = canvas.getContext('2d');
  const { engine } = engineApi;
  const state = world.state;
  const clouds = [
    { x: 120, y: 120, s: 1.1, v: 6 },
    { x: 480, y: 96, s: 0.8, v: 9 },
    { x: 830, y: 150, s: 1.3, v: 5 },
    { x: 1120, y: 104, s: 0.9, v: 8 },
  ];

  function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, COLORS.skyTop);
    grad.addColorStop(0.62, '#cfe8d8');
    grad.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Sun with a soft halo, clear of the score panel on the right.
    const sun = ctx.createRadialGradient(950, 100, 8, 950, 100, 90);
    sun.addColorStop(0, 'rgba(255, 236, 160, 0.95)');
    sun.addColorStop(0.35, 'rgba(255, 214, 90, 0.75)');
    sun.addColorStop(1, 'rgba(255, 214, 90, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(840, 0, 220, 200);
    ctx.fillStyle = '#ffdf6b';
    ctx.beginPath();
    ctx.arc(950, 100, 34, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const c of clouds) {
      const x = ((c.x + engine.time * c.v) % (VIEW.width + 260)) - 130;
      ctx.beginPath();
      ctx.ellipse(x, c.y, 62 * c.s, 20 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 34 * c.s, c.y + 6, 44 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 36 * c.s, c.y + 7, 40 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant hills, low and hazy.
    ctx.fillStyle = 'rgba(122, 158, 110, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.quadraticCurveTo(260, 600, 560, GROUND_Y);
    ctx.quadraticCurveTo(900, 640, 1280, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }

  function drawSkyLine() {
    ctx.save();
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(0, SKY_LINE_Y);
    ctx.lineTo(VIEW.width, SKY_LINE_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#8a6d00';
    ctx.fillText('— SKY LINE — build above this line and hold it —', 24, SKY_LINE_Y - 10);
    ctx.restore();
  }

  function drawGround() {
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = COLORS.groundTop;
    ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let x = 20; x < VIEW.width; x += 46) {
      ctx.fillRect(x, GROUND_Y + 22, 3, 12);
    }
  }

  function drawBody(body) {
    const ps = body.particles;
    if (body.kind === 'ball') {
      const p = ps[0];
      ctx.fillStyle = body.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, body.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(p.x - body.radius * 0.35, p.y - body.radius * 0.35, body.radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, body.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (body.kind === 'box') {
      ctx.fillStyle = COLORS.box;
      ctx.beginPath();
      ctx.moveTo(ps[0].x, ps[0].y);
      for (let i = 1; i < 4; i += 1) ctx.lineTo(ps[i].x, ps[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = COLORS.boxEdge;
      ctx.lineWidth = 3;
      ctx.stroke();
      // Wood grain: a diagonal across the crate.
      ctx.strokeStyle = 'rgba(138,90,40,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ps[0].x, ps[0].y);
      ctx.lineTo(ps[2].x, ps[2].y);
      ctx.moveTo(ps[1].x, ps[1].y);
      ctx.lineTo(ps[3].x, ps[3].y);
      ctx.stroke();
    } else if (body.kind === 'plank') {
      const a = ps[0];
      const b = ps[1];
      ctx.strokeStyle = COLORS.plankEdge;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.strokeStyle = COLORS.plank;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    } else if (body.kind === 'rope') {
      ctx.strokeStyle = COLORS.rope;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ps[0].x, ps[0].y);
      for (let i = 1; i < ps.length; i += 1) ctx.lineTo(ps[i].x, ps[i].y);
      ctx.stroke();
      for (const p of ps) {
        ctx.fillStyle = COLORS.rope;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (body.kind === 'spring') {
      const a = ps[0];
      const b = ps[1];
      // A zig-zag coil between the two ends.
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      ctx.strokeStyle = COLORS.spring;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      const coils = 7;
      for (let i = 1; i < coils; i += 1) {
        const t = i / coils;
        const off = i % 2 === 0 ? 12 : -12;
        ctx.lineTo(a.x + dx * t + nx * off, a.y + dy * t + ny * off);
      }
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      for (const p of ps) {
        ctx.fillStyle = COLORS.spring;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawFlashes() {
    for (const f of world.flashes) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life);
      const grad = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.r);
      grad.addColorStop(0, 'rgba(255,240,170,0.95)');
      grad.addColorStop(0.5, 'rgba(255,120,40,0.7)');
      grad.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawWind() {
    if (!state.windOn) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    const speed = engine.windGust;
    for (let i = 0; i < 14; i += 1) {
      const y = 110 + ((i * 53 + Math.floor(engine.time * 40)) % 560);
      const x = ((i * 197 + engine.time * speed * 0.4) % (VIEW.width + 200)) - 100;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 46 * Math.sign(speed || 1), y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawDragPreview() {
    if (!drag.active || drag.grabbed) return;
    const tool = state.tool;
    const { startX, startY, x, y } = drag;
    ctx.save();
    ctx.globalAlpha = 0.75;
    if (tool === 'plank') {
      ctx.strokeStyle = COLORS.plank;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else if (tool === 'rope') {
      ctx.strokeStyle = COLORS.rope;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (tool === 'spring') {
      ctx.strokeStyle = COLORS.spring;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (tool === 'ball' || tool === 'box') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(x, y, tool === 'ball' ? 20 : 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawToolbar() {
    ctx.fillStyle = 'rgba(24, 32, 44, 0.92)';
    ctx.fillRect(0, 0, VIEW.width, TOOLBAR_H);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('SKYWRIGHT', 14, 24);
    ctx.fillStyle = '#9fb4c8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('tower-builder sandbox', 14, 42);
    const buttons = toolbarButtons(VIEW.width - 180, 180);
    for (const b of buttons) {
      const x = b.x;
      const active = state.tool === b.tool.id || (b.tool.id === 'wind' && state.windOn) || (b.tool.id === 'flip' && state.flipped);
      ctx.fillStyle = active ? '#ffd166' : '#2c3a4d';
      roundRect(ctx, x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.strokeStyle = active ? '#8a6d00' : '#4a5a70';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = active ? '#1a2432' : '#e8eef4';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.tool.label, x + b.w / 2, b.y + 19);
      ctx.fillStyle = active ? '#5c4a00' : '#8fa3b8';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(`[${b.tool.key}]`, x + b.w / 2, b.y + 35);
      ctx.textAlign = 'left';
    }
  }

  function drawScorePanel() {
    const x = VIEW.width - 268;
    const y = TOOLBAR_H + 12;
    ctx.fillStyle = 'rgba(24, 32, 44, 0.82)';
    roundRect(ctx, x, y, 256, 96, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('TOWER', x + 14, y + 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`${state.heightM.toFixed(1)} m`, x + 14, y + 52);
    ctx.fillStyle = '#9fb4c8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`held ${state.held.toFixed(1)}s   score ${state.score}`, x + 14, y + 74);
    ctx.fillText(`best ${state.best}   parts ${state.parts}`, x + 14, y + 90);
  }

  function drawHints() {
    ctx.fillStyle = 'rgba(24, 32, 44, 0.72)';
    roundRect(ctx, 12, VIEW.height - 34, 760, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#dfe8f0';
    ctx.font = '12px system-ui, sans-serif';
    const tool = TOOLS.find((t) => t.id === state.tool);
    ctx.fillText(
      `Tool: ${tool ? tool.label : ''} — ${tool ? tool.hint : ''}   •   1-0 pick tools   •   G flip gravity   •   Space pause   •   C clear`,
      22,
      VIEW.height - 17,
    );
    if (state.messageUntil > engine.time) {
      ctx.fillStyle = 'rgba(24, 32, 44, 0.82)';
      const msg = state.message;
      const w = ctx.measureText(msg).width + 28;
      roundRect(ctx, (VIEW.width - w) / 2, TOOLBAR_H + 12, w, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(msg, VIEW.width / 2, TOOLBAR_H + 32);
      ctx.textAlign = 'left';
    }
  }

  function drawPaused() {
    if (!state.paused) return;
    ctx.fillStyle = 'rgba(10, 16, 26, 0.55)';
    ctx.fillRect(0, TOOLBAR_H, VIEW.width, VIEW.height - TOOLBAR_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('press Space or click Pause to keep building', VIEW.width / 2, VIEW.height / 2 + 24);
    ctx.textAlign = 'left';
  }

  function draw() {
    ctx.save();
    if (engine.shake > 0) {
      ctx.translate((Math.random() - 0.5) * engine.shake * 22, (Math.random() - 0.5) * engine.shake * 14);
    }
    drawSky();
    drawSkyLine();
    drawGround();
    for (const body of world.bodies) drawBody(body);
    drawFlashes();
    drawWind();
    drawDragPreview();
    ctx.restore();
    drawToolbar();
    drawScorePanel();
    drawHints();
    drawPaused();
  }

  return { draw };
}
