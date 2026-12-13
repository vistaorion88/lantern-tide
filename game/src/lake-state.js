// Lantern Tide — the lake itself: a small deterministic state machine.
// One cast is a loop of aim -> power -> cast -> wait -> bite -> reel ->
// caught (or escaped). Rendering and sound only read this state, so the
// same code drives the browser game, the screenshots and main.ts's
// seeded simulation of a whole day.
import { SPECIES, SHOP, shopPrice } from './fish-species.js';

export const W = 1280, H = 800;
export const WATER_Y = 438;          // surface line
export const ROD_TIP = { x: 356, y: 292 };
export const DAY_SECONDS = 180;

export function createGame(seed = 20261213) {
  const s = {
    seed, rng: seed >>> 0, t: 0, mode: 'menu', modeT: 0,
    dayLeft: DAY_SECONDS, coins: 20, score: 0,
    catches: [], log: [], upgrades: { bait: 0, line: 0, lantern: 0 },
    power: 0, powerDir: 1, aim: 0.55,
    bobber: { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0 },
    castX: 640, biteIn: 0, biteWindow: 0, nibble: 0,
    fish: null, lastCatch: null, message: '', messageT: 0,
    stats: { casts: 0, bites: 0, hooked: 0, escaped: 0, snapped: 0, bestKg: 0 },
    ambient: [], ripples: [], splashes: [],
    paused: false, help: false, muted: false, holding: false,
    events: [],
  };
  for (let i = 0; i < 9; i++) {
    s.ambient.push({
      x: 380 + rand(s) * 540, y: 500 + rand(s) * 240,
      dir: rand(s) < 0.5 ? -1 : 1, speed: 14 + rand(s) * 26,
      species: SPECIES[Math.floor(rand(s) * 6)], phase: rand(s) * 6.28,
      size: 0.7 + rand(s) * 0.9,
    });
  }
  return s;
}

// mulberry32 — tiny, seeded, identical in browser and Node.
export function rand(s) {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let z = s.rng;
  z = Math.imul(z ^ (z >>> 15), z | 1);
  z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
  return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
}

function setMode(s, mode) { s.mode = mode; s.modeT = 0; }
function say(s, text) { s.message = text; s.messageT = 3.2; }
function emit(s, kind) { s.events.push(kind); }

export function startDay(s) {
  const keep = { upgrades: s.upgrades, muted: s.muted };
  const fresh = createGame(s.seed + Math.floor(s.t));
  Object.assign(s, fresh, keep, { mode: 'aim' });
  say(s, 'A new day on the lake. Hold SPACE to cast!');
  emit(s, 'start');
}

export function buy(s, index) {
  const item = SHOP[index];
  if (!item) return false;
  const level = s.upgrades[item.id];
  if (level >= 3) { say(s, `${item.name} is already the best there is.`); return false; }
  const price = shopPrice(item, level);
  if (s.coins < price) { say(s, `Not enough coins for ${item.name} (${price}).`); emit(s, 'deny'); return false; }
  s.coins -= price;
  s.upgrades[item.id]++;
  say(s, `${item.name} upgraded to level ${level + 1}!`);
  emit(s, 'buy');
  return true;
}

// What might bite at this cast distance (0 shallows .. 1 deep water).
export function pickSpecies(s, depth01) {
  let total = 0;
  const weights = SPECIES.map((sp) => {
    const closeness = Math.max(0, 1 - Math.abs(sp.depth - depth01) * 3.4);
    let w = Math.sqrt(sp.rarity) * (0.03 + closeness * closeness);
    if (sp.coins >= 65) w *= 1 + s.upgrades.bait * 0.35 + s.upgrades.lantern * 0.8;
    total += w;
    return w;
  });
  let roll = rand(s) * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

function launchCast(s) {
  const depth01 = Math.min(1, Math.max(0, s.power));
  s.castX = 430 + depth01 * 470;
  const flight = 0.85;
  s.bobber.x = ROD_TIP.x; s.bobber.y = ROD_TIP.y;
  s.bobber.vx = (s.castX - ROD_TIP.x) / flight;
  s.bobber.vy = (WATER_Y - ROD_TIP.y) / flight - 0.5 * 620 * flight;
  s.stats.casts++;
  setMode(s, 'cast');
  emit(s, 'cast');
}

function landBobber(s) {
  s.bobber.y = WATER_Y;
  const depth01 = (s.castX - 430) / 470;
  const wait = Math.max(1.2, (4.2 + rand(s) * 5.2) * (1 - s.upgrades.bait * 0.18));
  s.biteIn = wait;
  s.pendingSpecies = pickSpecies(s, depth01);
  ripple(s, s.castX, 26);
  setMode(s, 'wait');
  emit(s, 'splash');
}

function hookFish(s) {
  const sp = s.pendingSpecies || SPECIES[0];
  const kg = +(sp.kg[0] + rand(s) * (sp.kg[1] - sp.kg[0])).toFixed(2);
  const value = Math.round(sp.coins * (0.7 + (kg - sp.kg[0]) / Math.max(0.01, sp.kg[1] - sp.kg[0]) * 0.9));
  s.fish = {
    species: sp, kg, value,
    dist: 6 + (s.castX - 430) / 470 * 34,   // metres of line out
    tension: 18, stamina: 38 + sp.strength * 36, surgeIn: 1 + rand(s) * 1.6,
    surge: 0, x: s.castX, y: WATER_Y + 46, phase: rand(s) * 6.28,
  };
  s.stats.hooked++;
  setMode(s, 'reel');
  say(s, `Hooked! Reel it in — ease off when the line screams!`);
  emit(s, 'hook');
}

function landFish(s) {
  const f = s.fish;
  const entry = { name: f.species.name, kg: f.kg, value: f.value, species: f.species };
  s.catches.push(entry);
  s.log.unshift(entry);
  s.coins += f.value;
  s.score += f.value * 10 + Math.round(f.kg * 25);
  s.stats.bestKg = Math.max(s.stats.bestKg, f.kg);
  s.lastCatch = entry;
  s.fish = null;
  ripple(s, 392, 40);
  setMode(s, 'caught');
  emit(s, 'caught');
}

function loseFish(s, why) {
  s.stats.escaped++;
  if (why === 'snap') s.stats.snapped++;
  s.fish = null;
  setMode(s, 'escaped');
  say(s, why === 'snap' ? 'The line snapped! It got away…' : 'It slipped the hook…');
  emit(s, why === 'snap' ? 'snap' : 'escape');
}

export function ripple(s, x, r) { s.ripples.push({ x, r: 4, max: r, a: 0.75 }); }
export function splash(s, x, y, n = 10) {
  for (let i = 0; i < n; i++) {
    s.splashes.push({ x, y, vx: (rand(s) - 0.5) * 190, vy: -60 - rand(s) * 170, life: 0.55 + rand(s) * 0.4 });
  }
}

// Press = space / mouse down / touch. Release ends a power charge or a reel.
export function press(s) {
  if (s.paused || s.help) return;
  s.holding = true;
  if (s.mode === 'menu' || s.mode === 'dayend') { startDay(s); return; }
  if (s.mode === 'aim') { s.power = 0; s.powerDir = 1; setMode(s, 'power'); return; }
  if (s.mode === 'bite') { hookFish(s); return; }
  if (s.mode === 'wait') { say(s, 'Too soon — you scared it off.'); setMode(s, 'aim'); emit(s, 'scare'); return; }
  if (s.mode === 'caught' || s.mode === 'escaped') { setMode(s, 'aim'); }
}

export function release(s) {
  s.holding = false;
  if (s.mode === 'power') launchCast(s);
}

export function update(s, dt) {
  if (s.paused) return;
  s.t += dt;
  s.modeT += dt;
  if (s.messageT > 0) s.messageT -= dt;

  // Ambient fish always swim; ripples and splashes always fade.
  for (const f of s.ambient) {
    f.x += f.dir * f.speed * dt;
    f.phase += dt * 5;
    if (f.x < 360) f.dir = 1;
    if (f.x > 935) f.dir = -1;
  }
  for (const r of s.ripples) { r.r += 42 * dt; r.a = Math.max(0, 0.75 * (1 - r.r / r.max)); }
  s.ripples = s.ripples.filter((r) => r.r < r.max);
  for (const p of s.splashes) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  s.splashes = s.splashes.filter((p) => p.life > 0);
  if (rand(s) < dt * 0.7) ripple(s, 400 + rand(s) * 520, 16 + rand(s) * 22);

  const playing = !['menu', 'dayend'].includes(s.mode);
  if (playing && s.mode !== 'reel') {
    s.dayLeft -= dt;
    if (s.dayLeft <= 0) { s.dayLeft = 0; setMode(s, 'dayend'); emit(s, 'dayend'); return; }
  }

  switch (s.mode) {
    case 'power':
      s.power += s.powerDir * dt * 0.85;
      if (s.power > 1) { s.power = 1; s.powerDir = -1; }
      if (s.power < 0) { s.power = 0; s.powerDir = 1; }
      break;
    case 'cast':
      s.bobber.vy += 620 * dt;
      s.bobber.x += s.bobber.vx * dt;
      s.bobber.y += s.bobber.vy * dt;
      if (s.bobber.y >= WATER_Y && s.bobber.vy > 0) landBobber(s);
      break;
    case 'wait': {
      s.bobber.y = WATER_Y + Math.sin(s.t * 2.4) * 2.5;
      s.biteIn -= dt;
      s.nibble = s.biteIn < 1.1 ? Math.sin(s.t * 14) * 3 : 0;
      if (s.biteIn <= 0) {
        s.biteWindow = 0.95;
        s.stats.bites++;
        setMode(s, 'bite');
        splash(s, s.castX, WATER_Y, 7);
        emit(s, 'bite');
      }
      break;
    }
    case 'bite':
      s.bobber.y = WATER_Y + 9 + Math.sin(s.t * 26) * 3;
      s.biteWindow -= dt;
      if (s.biteWindow <= 0) { say(s, 'It stole the bait! Cast again.'); setMode(s, 'aim'); emit(s, 'miss'); }
      break;
    case 'reel': {
      const f = s.fish;
      f.phase += dt * 7;
      f.surgeIn -= dt;
      if (f.surgeIn <= 0) { f.surge = 0.9 + rand(s) * 0.9; f.surgeIn = 1.4 + rand(s) * 2.0; splash(s, f.x, WATER_Y, 8); emit(s, 'surge'); }
      f.surge = Math.max(0, f.surge - dt * 0.8);
      const lineBonus = 1 + s.upgrades.line * 0.45;
      if (s.holding) {
        f.dist -= (2.7 - f.species.strength * 0.55) * dt;
        f.tension += (26 + f.species.strength * 20 + f.surge * 46) / lineBonus * dt;
        if (f.tension > 32 && f.tension < 88) f.stamina -= dt * 13;
      } else {
        f.tension -= 46 * dt;
        f.dist += (0.55 + f.surge * 1.5) * dt;   // a surging fish takes line back
      }
      f.tension = Math.max(0, f.tension);
      f.x = 392 + (f.dist / 40) * 508;
      f.y = WATER_Y + 34 + Math.sin(f.phase) * 13 + f.surge * 10;
      if (rand(s) < dt * 6) splash(s, f.x, WATER_Y, 3);
      if (f.tension >= 100) { loseFish(s, 'snap'); break; }
      if (f.stamina <= 0) f.dist -= dt * 5;      // a tired fish comes in fast
      if (f.dist <= 1.2) landFish(s);
      break;
    }
    case 'caught':
    case 'escaped':
      if (s.modeT > 2.6) setMode(s, s.dayLeft <= 0 ? 'dayend' : 'aim');
      break;
  }
  if (s.mode === 'reel' && s.dayLeft > 0) s.dayLeft = Math.max(0, s.dayLeft - dt * 0.35);
}

export function dayWorth(s) {
  return s.catches.reduce((sum, c) => sum + c.value, 0);
}
