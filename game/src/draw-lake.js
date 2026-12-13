// Lantern Tide — all drawing. drawGame(ctx, state) paints the whole
// 1280x800 scene: dawn sky, pine shore, the lake, the angler on the dock,
// the line and whatever is on the end of it, plus the catch log and the
// tackle shop down the right-hand side. The browser calls it every frame;
// the screenshot script calls the very same function on a Node canvas.
import { W, H, WATER_Y, ROD_TIP, DAY_SECONDS, dayWorth } from './lake-state.js';
import { SHOP, shopPrice, SPECIES } from './fish-species.js';

const PANEL_X = 964;
const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawFish(ctx, x, y, size, dir, sp, phase, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * size, size);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(phase) * 0.22;
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(-44, -15 + wag * 22);
  ctx.lineTo(-40, 0);
  ctx.lineTo(-44, 15 + wag * 22);
  ctx.closePath(); ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -17, 0, 17);
  g.addColorStop(0, sp.body); g.addColorStop(0.62, sp.body); g.addColorStop(1, sp.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.quadraticCurveTo(-8, -19, 18, -13);
  ctx.quadraticCurveTo(36, -6, 38, 0);
  ctx.quadraticCurveTo(36, 7, 16, 14);
  ctx.quadraticCurveTo(-10, 19, -30, 0);
  ctx.fill();
  // dorsal + side fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-12, -13); ctx.quadraticCurveTo(2, -27, 14, -12); ctx.quadraticCurveTo(0, -8, -12, -13);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(2, 4); ctx.quadraticCurveTo(14, 16 + wag * 8, 20, 6); ctx.quadraticCurveTo(10, 0, 2, 4);
  ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(18, 0, 11, -1.15, 1.15); ctx.stroke();
  ctx.fillStyle = '#17242e';
  ctx.beginPath(); ctx.arc(27, -4, 3.1, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(28.2, -5.2, 1.1, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.arc(35, 2.5, 3.4, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

function pine(ctx, x, base, h, color) {
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(x - 3, base - h * 0.16, 6, h * 0.16);
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const w = h * (0.52 - i * 0.12), y = base - h * (0.12 + i * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h * 0.42); ctx.lineTo(x + w / 2, y);
    ctx.closePath(); ctx.fill();
  }
}

function drawSkyAndShore(ctx, s) {
  const dayFrac = 1 - s.dayLeft / DAY_SECONDS;      // dawn -> dusk
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, dayFrac > 0.75 ? '#3d4a7a' : '#7ec8e3');
  sky.addColorStop(0.55, dayFrac > 0.75 ? '#c96f5a' : '#bfe6ef');
  sky.addColorStop(1, '#ffe3b3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_X, WATER_Y + 2);
  // sun travelling across the day
  const sunX = 150 + dayFrac * 660, sunY = 300 - Math.sin(dayFrac * Math.PI) * 190;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,214,120,0.95)');
  glow.addColorStop(0.25, 'rgba(255,190,90,0.45)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#ffd873';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 6.29); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, sc] of [[180, 92, 1], [520, 64, 0.75], [800, 118, 1.15], [660, 170, 0.6]]) {
    const drift = ((s.t * 6 + cx) % 1120) - 80;
    for (const [ox, oy, r] of [[0, 0, 30], [34, 6, 24], [-34, 8, 22], [8, -14, 24]]) {
      ctx.beginPath(); ctx.arc(drift + ox * sc, cy + oy * sc, r * sc, 0, 6.29); ctx.fill();
    }
  }
  // far mountains, then the pine shore
  ctx.fillStyle = '#5d7d9c';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (const [x, y] of [[120, 268], [260, 336], [420, 238], [580, 330], [730, 262], [880, 340], [PANEL_X, 300]]) ctx.lineTo(x, y);
  ctx.lineTo(PANEL_X, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [x, y] of [[420, 238], [730, 262], [120, 268]]) {
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 30); ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 30);
    ctx.lineTo(x + 9, y + 22); ctx.lineTo(x, y + 32); ctx.lineTo(x - 10, y + 21);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2e5d4b';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(300, WATER_Y - 64, 620, WATER_Y - 40);
  ctx.quadraticCurveTo(830, WATER_Y - 26, PANEL_X, WATER_Y - 44);
  ctx.lineTo(PANEL_X, WATER_Y); ctx.closePath(); ctx.fill();
  const pineCols = ['#1f4a3a', '#27604a', '#1a4034'];
  for (let i = 0; i < 26; i++) {
    const x = 18 + i * 38 + ((i * 53) % 17);
    const base = WATER_Y - 18 - ((i * 29) % 30);
    pine(ctx, x, base, 66 + ((i * 37) % 58), pineCols[i % 3]);
  }
}

function drawWater(ctx, s) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, '#3d9db8');
  g.addColorStop(0.25, '#22748f');
  g.addColorStop(1, '#0d3d57');
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y);
  // sun glitter + drifting light bands
  ctx.fillStyle = 'rgba(255,225,160,0.35)';
  for (let i = 0; i < 42; i++) {
    const x = ((i * 173 + Math.sin(s.t * 1.3 + i) * 26) % PANEL_X + PANEL_X) % PANEL_X;
    const y = WATER_Y + 8 + ((i * 47) % 120);
    ctx.fillRect(x, y, 18 + (i % 4) * 9, 2.4);
  }
  // depth zones, so a long cast reads as deep water
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('SHALLOWS', 448, WATER_Y + 26);
  ctx.fillText('DEEP WATER — big fish', 726, WATER_Y + 26);
  // lake bed: rocks and reeds
  ctx.fillStyle = '#0a3049';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.quadraticCurveTo(320, H - 54, 640, H - 34);
  ctx.quadraticCurveTo(840, H - 22, PANEL_X, H - 46);
  ctx.lineTo(PANEL_X, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 16; i++) {
    const x = 400 + i * 36 + ((i * 41) % 19);
    ctx.strokeStyle = i % 2 ? '#1d7a5f' : '#2a9d74';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, H - 26);
    ctx.quadraticCurveTo(x + Math.sin(s.t + i) * 7, H - 78, x + Math.sin(s.t * 0.8 + i * 2) * 12, H - 118 - (i % 4) * 16);
    ctx.stroke();
  }
  // ambient fish under the surface
  for (const f of s.ambient) {
    if (s.mode === 'reel' && s.fish && Math.abs(f.x - s.fish.x) < 120 && Math.abs(f.y - s.fish.y) < 80) continue;
    drawFish(ctx, f.x, f.y, f.size * 0.85, f.dir, f.species, f.phase, 0.82);
  }
  // ripples
  for (const r of s.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${r.a})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, WATER_Y + 3, r.r, r.r * 0.24, 0, 0, 6.29); ctx.stroke();
  }
  // surface line
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(0, WATER_Y - 1.5, PANEL_X, 3);
}

function drawDockAndAngler(ctx, s) {
  // dock planks and posts
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(28, WATER_Y - 26, 330, 16);
  ctx.fillStyle = '#8f6238';
  for (let i = 0; i < 8; i++) ctx.fillRect(34 + i * 41, WATER_Y - 26, 36, 16);
  ctx.fillStyle = '#5d3d22';
  for (const x of [58, 196, 330]) ctx.fillRect(x, WATER_Y - 12, 15, 118);
  // lantern on a post — the lucky one, lit when upgraded
  ctx.fillRect(52, WATER_Y - 128, 8, 104);
  const lit = s.upgrades.lantern > 0 || s.mode === 'menu';
  if (lit) {
    const glow = ctx.createRadialGradient(56, WATER_Y - 140, 4, 56, WATER_Y - 140, 78);
    glow.addColorStop(0, 'rgba(255,205,110,0.85)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-30, WATER_Y - 226, 172, 172);
  }
  ctx.fillStyle = '#31424f';
  rr(ctx, 42, WATER_Y - 160, 28, 38, 5); ctx.fill();
  ctx.fillStyle = lit ? '#ffd873' : '#9db4c0';
  rr(ctx, 47, WATER_Y - 155, 18, 28, 4); ctx.fill();
  // tackle box + bucket of the day's catch
  ctx.fillStyle = '#b34a3a';
  rr(ctx, 96, WATER_Y - 52, 54, 27, 5); ctx.fill();
  ctx.fillStyle = '#8c382c';
  ctx.fillRect(96, WATER_Y - 44, 54, 5);
  ctx.fillStyle = '#46606e';
  ctx.beginPath();
  ctx.moveTo(176, WATER_Y - 58); ctx.lineTo(214, WATER_Y - 58);
  ctx.lineTo(208, WATER_Y - 26); ctx.lineTo(182, WATER_Y - 26);
  ctx.closePath(); ctx.fill();
  if (s.catches.length) drawFish(ctx, 195, WATER_Y - 62, 0.42, 1, s.catches[s.catches.length - 1].species, s.t * 6);

  // the angler
  const ax = 268, ay = WATER_Y - 26;
  const lean = s.mode === 'reel' ? -7 - (s.fish ? s.fish.tension * 0.07 : 0)
    : s.mode === 'power' ? -6 : s.mode === 'cast' ? 5 : Math.sin(s.t * 1.6) * 1.6;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(lean * Math.PI / 180);
  ctx.strokeStyle = '#33475b'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(-9, 0); ctx.stroke();      // legs
  ctx.beginPath(); ctx.moveTo(2, -58); ctx.lineTo(17, -2); ctx.stroke();
  ctx.fillStyle = '#e2704e';                                                  // jacket
  rr(ctx, -17, -122, 36, 70, 13); ctx.fill();
  ctx.fillStyle = '#f2c49b';                                                  // head
  ctx.beginPath(); ctx.arc(3, -140, 16, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2e5d4b';                                                  // hat
  ctx.beginPath(); ctx.ellipse(3, -150, 27, 7, -0.06, 0, 6.29); ctx.fill();
  rr(ctx, -12, -172, 30, 24, 8); ctx.fill();
  ctx.strokeStyle = '#e2704e'; ctx.lineWidth = 11;                            // arms to the rod
  ctx.beginPath(); ctx.moveTo(10, -108); ctx.lineTo(46, -88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -96); ctx.lineTo(38, -72); ctx.stroke();
  ctx.restore();
  // rod, bending with the fight
  const bend = s.mode === 'reel' && s.fish ? 14 + s.fish.tension * 0.55
    : s.mode === 'power' ? -16 - s.power * 22 : 6;
  ctx.strokeStyle = '#5d3d22'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(302, WATER_Y - 112);
  ctx.quadraticCurveTo(338, WATER_Y - 158 + bend * 0.4, ROD_TIP.x, ROD_TIP.y + bend);
  ctx.stroke();
  ctx.fillStyle = '#31424f';
  ctx.beginPath(); ctx.arc(312, WATER_Y - 104, 8, 0, 6.29); ctx.fill();
  return { tipX: ROD_TIP.x, tipY: ROD_TIP.y + bend };
}

function drawLineAndBobber(ctx, s, tip) {
  let end = null;
  if (s.mode === 'cast' || s.mode === 'wait' || s.mode === 'bite') end = { x: s.bobber.x + (s.nibble || 0), y: s.bobber.y };
  if (s.mode === 'reel' && s.fish) end = { x: s.fish.x - 40, y: Math.min(s.fish.y, WATER_Y + 16) };
  if (s.mode === 'caught') end = { x: 392, y: WATER_Y - 30 };
  if (!end) return;
  ctx.strokeStyle = 'rgba(240,248,255,0.9)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  const sag = s.mode === 'reel' ? 4 : 34;
  ctx.quadraticCurveTo((tip.tipX + end.x) / 2, Math.max(tip.tipY, end.y) + sag, end.x, end.y);
  ctx.stroke();
  if (s.mode !== 'reel' && s.mode !== 'caught') {
    // red-and-white bobber
    ctx.fillStyle = '#f4f6f8';
    ctx.beginPath(); ctx.arc(end.x, end.y, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d64541';
    ctx.beginPath(); ctx.arc(end.x, end.y, 9, Math.PI, 6.29); ctx.fill();
    ctx.fillRect(end.x - 1.6, end.y - 20, 3.2, 12);
    ctx.beginPath(); ctx.arc(end.x, end.y - 21, 3.6, 0, 6.29); ctx.fill();
  }
  if (s.mode === 'bite') {
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath(); ctx.arc(end.x, WATER_Y - 58 + Math.sin(s.t * 18) * 4, 27, 0, 6.29); ctx.fill();
    ctx.font = `900 54px ${FONT}`;
    ctx.fillStyle = '#ffd23e';
    ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 7;
    ctx.strokeText('!', end.x - 8, WATER_Y - 40 + Math.sin(s.t * 18) * 4);
    ctx.fillText('!', end.x - 8, WATER_Y - 40 + Math.sin(s.t * 18) * 4);
  }
}

function meter(ctx, x, y, w, frac, color, label, dangerFrom = 1.1) {
  ctx.fillStyle = 'rgba(10,32,44,0.72)';
  rr(ctx, x - 8, y - 26, w + 16, 46, 10); ctx.fill();
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = '#dff2fa';
  ctx.fillText(label, x, y - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  rr(ctx, x, y, w, 13, 6); ctx.fill();
  ctx.fillStyle = frac >= dangerFrom ? '#e64541' : color;
  if (frac > 0.01) { rr(ctx, x, y, Math.max(13, w * Math.min(1, frac)), 13, 6); ctx.fill(); }
  if (dangerFrom <= 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(x + w * dangerFrom, y - 3, 2.4, 19);
  }
}

function drawHud(ctx, s) {
  ctx.fillStyle = 'rgba(10,32,44,0.78)';
  rr(ctx, 18, 16, 610, 58, 14); ctx.fill();
  const mm = Math.floor(s.dayLeft / 60), ss = String(Math.floor(s.dayLeft % 60)).padStart(2, '0');
  ctx.font = `800 25px ${FONT}`;
  ctx.fillStyle = s.dayLeft < 30 ? '#ffb3ae' : '#ffffff';
  ctx.fillText(`☀ ${mm}:${ss}`, 38, 54);
  ctx.fillStyle = '#ffd873';
  ctx.fillText(`🪙 ${s.coins}`, 196, 54);
  ctx.fillStyle = '#bfe6ef';
  ctx.fillText(`🐟 ${s.catches.length} caught`, 330, 54);
  ctx.font = `700 17px ${FONT}`;
  ctx.fillStyle = '#9fd8c9';
  ctx.fillText(`score ${s.score}`, 516, 52);

  const prompts = {
    aim: 'Hold SPACE / mouse — charge your cast',
    power: 'Release to cast!  Farther = deeper = bigger fish',
    cast: '…', wait: 'Wait for the bite…  (pressing now scares it)',
    bite: 'NOW! Press SPACE to hook it!',
    reel: s.holding ? 'Reeling… watch the tension!' : 'Hold to reel — ease off in a surge',
    caught: 'What a catch!', escaped: 'Oh no…',
  };
  if (prompts[s.mode]) {
    ctx.font = `800 24px ${FONT}`;
    const text = prompts[s.mode];
    const w = ctx.measureText(text).width + 44;
    ctx.fillStyle = s.mode === 'bite' ? 'rgba(160,90,0,0.92)' : 'rgba(10,32,44,0.78)';
    rr(ctx, (PANEL_X - w) / 2, H - 62, w, 46, 13); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(text, (PANEL_X - w) / 2 + 22, H - 31);
  }
  if (s.messageT > 0 && s.message) {
    ctx.font = `700 20px ${FONT}`;
    const w = ctx.measureText(s.message).width + 40;
    ctx.fillStyle = 'rgba(255,248,230,0.94)';
    rr(ctx, (PANEL_X - w) / 2, 88, w, 40, 12); ctx.fill();
    ctx.fillStyle = '#4a3423';
    ctx.fillText(s.message, (PANEL_X - w) / 2 + 20, 115);
  }
  if (s.mode === 'power') meter(ctx, 330, 150, 320, s.power, '#57c785', `CAST POWER — ${Math.round(s.power * 100)}%`);
  if (s.mode === 'reel' && s.fish) {
    meter(ctx, 330, 150, 320, s.fish.tension / 100, '#57c785',
      `LINE TENSION — ${s.fish.species.name} ${s.fish.kg}kg · ${s.fish.dist.toFixed(0)}m`, 0.85);
    meter(ctx, 330, 208, 320, Math.max(0, s.fish.stamina) / 100, '#f2b04e', 'FISH STAMINA — tire it in the green');
  }
}

function drawPanel(ctx, s) {
  ctx.fillStyle = '#f7ecd4';
  ctx.fillRect(PANEL_X, 0, W - PANEL_X, H);
  ctx.fillStyle = '#e8d5ae';
  ctx.fillRect(PANEL_X, 0, 6, H);
  const x = PANEL_X + 24;
  ctx.fillStyle = '#4a3423';
  ctx.font = `900 27px ${FONT}`;
  ctx.fillText('🏮 Lantern Tide', x, 44);
  ctx.font = `600 14.5px ${FONT}`;
  ctx.fillStyle = '#8a6d4a';
  ctx.fillText('One day. One lake. One big catch?', x, 68);

  // catch log
  ctx.fillStyle = '#4a3423';
  ctx.font = `900 20px ${FONT}`;
  ctx.fillText(`📖 Catch log — ${s.catches.length} fish`, x, 108);
  ctx.font = `600 15.5px ${FONT}`;
  if (!s.log.length) {
    ctx.fillStyle = '#8a6d4a';
    ctx.fillText('Nothing yet. The lake is waiting…', x, 136);
  }
  s.log.slice(0, 7).forEach((c, i) => {
    const y = 136 + i * 31;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.65)';
    rr(ctx, x - 6, y - 20, W - PANEL_X - 36, 27, 7); ctx.fill();
    drawFish(ctx, x + 24, y - 6, 0.52, 1, c.species, i * 1.7);
    ctx.fillStyle = '#4a3423';
    ctx.font = `700 15.5px ${FONT}`;
    ctx.fillText(c.name, x + 58, y);
    ctx.font = `600 14.5px ${FONT}`;
    ctx.fillStyle = '#8a6d4a';
    ctx.fillText(`${c.kg} kg`, x + 176, y);
    ctx.fillStyle = '#b07d10';
    ctx.font = `800 15.5px ${FONT}`;
    ctx.fillText(`🪙${c.value}`, x + 226, y);
  });
  const logBottom = 136 + Math.max(1, Math.min(7, s.log.length)) * 31 + 8;
  ctx.fillStyle = '#2e5d4b';
  rr(ctx, x - 6, logBottom, W - PANEL_X - 36, 40, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `900 18px ${FONT}`;
  ctx.fillText(`Day's worth so far: 🪙 ${dayWorth(s)}`, x + 8, logBottom + 27);

  // tackle shop
  const shopY = logBottom + 72;
  ctx.fillStyle = '#4a3423';
  ctx.font = `900 20px ${FONT}`;
  ctx.fillText('🎣 Tackle shop', x, shopY);
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = '#b07d10';
  ctx.fillText(`you have 🪙 ${s.coins}`, x + 168, shopY);
  SHOP.forEach((item, i) => {
    const y = shopY + 14 + i * 74;
    const level = s.upgrades[item.id];
    const price = shopPrice(item, level);
    const afford = level < 3 && s.coins >= price;
    ctx.fillStyle = afford ? '#ffffff' : 'rgba(255,255,255,0.55)';
    rr(ctx, x - 6, y, W - PANEL_X - 36, 64, 11); ctx.fill();
    ctx.strokeStyle = afford ? '#57c785' : '#d8c49a';
    ctx.lineWidth = 2;
    rr(ctx, x - 6, y, W - PANEL_X - 36, 64, 11); ctx.stroke();
    ctx.fillStyle = '#4a3423';
    ctx.font = `800 17px ${FONT}`;
    ctx.fillText(`${i + 1}. ${item.name}`, x + 8, y + 24);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? '#57c785' : '#e0d0aa';
      ctx.beginPath(); ctx.arc(x + 196 + p * 20, y + 18, 6.5, 0, 6.29); ctx.fill();
    }
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = '#8a6d4a';
    ctx.fillText(item.blurb, x + 8, y + 46);
    ctx.font = `900 16px ${FONT}`;
    ctx.fillStyle = level >= 3 ? '#57c785' : afford ? '#b07d10' : '#b8a888';
    ctx.fillText(level >= 3 ? 'MAX' : `🪙 ${price}`, x + 214, y + 47);
  });

  ctx.font = `600 13.5px ${FONT}`;
  ctx.fillStyle = '#8a6d4a';
  const fy = H - 66;
  ctx.fillText('SPACE / mouse: cast · hook · reel', x, fy);
  ctx.fillText('1-3 buy · P pause · H help · M mute', x, fy + 21);
  ctx.fillText('Far casts reach deep-water fish.', x, fy + 42);
}

function card(ctx, w, h) {
  const x = (PANEL_X - w) / 2, y = (H - h) / 2;
  ctx.fillStyle = 'rgba(8,26,38,0.55)';
  ctx.fillRect(0, 0, PANEL_X, H);
  ctx.fillStyle = '#fff8e6';
  rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#e8c97a'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 20); ctx.stroke();
  return { x, y };
}

function drawOverlays(ctx, s) {
  if (s.mode === 'menu') {
    const { x, y } = card(ctx, 640, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2e5d4b';
    ctx.font = `900 56px ${FONT}`;
    ctx.fillText('🏮 Lantern Tide', PANEL_X / 2, y + 78);
    ctx.font = `700 21px ${FONT}`;
    ctx.fillStyle = '#8a6d4a';
    ctx.fillText('A day of fishing from the old dock', PANEL_X / 2, y + 114);
    ctx.font = `600 19px ${FONT}`;
    ctx.fillStyle = '#4a3423';
    const lines = [
      'Hold SPACE (or the mouse) to charge a cast, release to throw.',
      'Farther casts land in deep water, where the big fish live.',
      'When the bobber dives — ! — press fast to hook it.',
      'Hold to reel in, but ease off when it surges:',
      'a line in the red will snap.',
      'Sell your catch, upgrade your tackle, beat the sunset.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, PANEL_X / 2, y + 162 + i * 31));
    // a row of the lake's fish
    SPECIES.forEach((sp, i) => drawFish(ctx, x + 78 + i * 70, y + 378, 0.72, 1, sp, i * 1.3));
    ctx.font = `900 25px ${FONT}`;
    ctx.fillStyle = '#b07d10';
    ctx.fillText('▶  Press SPACE or click to start the day', PANEL_X / 2, y + 436);
    ctx.textAlign = 'left';
  }
  if (s.mode === 'caught' && s.lastCatch) {
    const c = s.lastCatch;
    const { x, y } = card(ctx, 460, 300);
    ctx.textAlign = 'center';
    ctx.font = `900 34px ${FONT}`;
    ctx.fillStyle = '#2e5d4b';
    ctx.fillText('🎉 Caught!', PANEL_X / 2, y + 56);
    drawFish(ctx, PANEL_X / 2, y + 138, 2.5, 1, c.species, s.t * 7);
    ctx.font = `900 30px ${FONT}`;
    ctx.fillStyle = '#4a3423';
    ctx.fillText(`${c.name} — ${c.kg} kg`, PANEL_X / 2, y + 222);
    ctx.font = `800 23px ${FONT}`;
    ctx.fillStyle = '#b07d10';
    ctx.fillText(`sold for 🪙 ${c.value}   ·   ${s.catches.length} fish today`, PANEL_X / 2, y + 260);
    ctx.textAlign = 'left';
    void x;
  }
  if (s.mode === 'dayend') {
    const { x, y } = card(ctx, 580, 470);
    ctx.textAlign = 'center';
    ctx.font = `900 42px ${FONT}`;
    ctx.fillStyle = '#2e5d4b';
    ctx.fillText('🌇 Sunset — day over', PANEL_X / 2, y + 64);
    ctx.font = `700 21px ${FONT}`;
    ctx.fillStyle = '#4a3423';
    ctx.fillText(`${s.catches.length} fish caught · best ${s.stats.bestKg} kg · score ${s.score}`, PANEL_X / 2, y + 104);
    ctx.font = `900 27px ${FONT}`;
    ctx.fillStyle = '#b07d10';
    ctx.fillText(`The day was worth 🪙 ${dayWorth(s)}`, PANEL_X / 2, y + 146);
    ctx.textAlign = 'left';
    s.log.slice(0, 6).forEach((c, i) => {
      const ly = y + 188 + i * 34;
      drawFish(ctx, x + 70, ly - 6, 0.6, 1, c.species, i);
      ctx.font = `700 18px ${FONT}`;
      ctx.fillStyle = '#4a3423';
      ctx.fillText(c.name, x + 116, ly);
      ctx.fillText(`${c.kg} kg`, x + 330, ly);
      ctx.fillStyle = '#b07d10';
      ctx.fillText(`🪙 ${c.value}`, x + 430, ly);
    });
    ctx.textAlign = 'center';
    ctx.font = `900 23px ${FONT}`;
    ctx.fillStyle = '#2e5d4b';
    ctx.fillText('Press SPACE for another day', PANEL_X / 2, y + 436);
    ctx.textAlign = 'left';
  }
  if (s.help) {
    const { y } = card(ctx, 560, 380);
    ctx.font = `900 32px ${FONT}`;
    ctx.fillStyle = '#2e5d4b';
    ctx.fillText('How to fish', 240, y + 58);
    ctx.font = `600 19px ${FONT}`;
    ctx.fillStyle = '#4a3423';
    [
      'SPACE / mouse hold — charge the cast, release to throw',
      'SPACE / click on the ! — hook the fish',
      'Hold to reel; release during a surge to save the line',
      '1 / 2 / 3 or click — buy tackle in the shop',
      'P pause · H help · M mute · R new day',
      '',
      'Shallows: minnows and perch. Deep water: pike,',
      'catfish, golden koi — and, rarely, the Crown Salmon.',
    ].forEach((line, i) => ctx.fillText(line, 240, y + 104 + i * 32));
  }
  if (s.paused) {
    ctx.fillStyle = 'rgba(8,26,38,0.55)';
    ctx.fillRect(0, 0, PANEL_X, H);
    ctx.font = `900 44px ${FONT}`;
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('⏸ Paused', PANEL_X / 2, H / 2);
    ctx.textAlign = 'left';
  }
}

export function drawGame(ctx, s) {
  ctx.clearRect(0, 0, W, H);
  drawSkyAndShore(ctx, s);
  drawWater(ctx, s);
  const tip = drawDockAndAngler(ctx, s);
  if (s.mode === 'reel' && s.fish) {
    drawFish(ctx, s.fish.x, s.fish.y, 1.15 + s.fish.kg * 0.14, -1, s.fish.species, s.fish.phase);
  }
  if (s.mode === 'caught' && s.lastCatch) {
    drawFish(ctx, 392, WATER_Y - 34, 1.2, -1, s.lastCatch.species, s.t * 9);
  }
  drawLineAndBobber(ctx, s, tip);
  // splashes on top of everything wet
  ctx.fillStyle = 'rgba(235,250,255,0.95)';
  for (const p of s.splashes) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 6.29); ctx.fill();
  }
  drawHud(ctx, s);
  drawPanel(ctx, s);
  drawOverlays(ctx, s);
}
