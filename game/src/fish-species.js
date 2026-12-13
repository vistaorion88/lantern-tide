// The fish of Lantern Tide: eight species, from a pocket minnow to the
// Crown Salmon that only rises for a long cast and a lucky lantern.
// depth: 0 = shallows by the dock, 1 = the deep middle of the lake.
export const SPECIES = [
  { id: 'minnow',  name: 'Moon Minnow',  depth: 0.05, rarity: 30, kg: [0.1, 0.4],  coins: 4,   strength: 0.25, body: '#b8d8e8', fin: '#7fb2cc', belly: '#eef7fb' },
  { id: 'perch',   name: 'Sunperch',     depth: 0.2,  rarity: 26, kg: [0.3, 0.9],  coins: 8,   strength: 0.4,  body: '#f2b04e', fin: '#d97f2e', belly: '#ffe3ae' },
  { id: 'tench',   name: 'Reed Tench',   depth: 0.35, rarity: 20, kg: [0.6, 1.6],  coins: 14,  strength: 0.55, body: '#7fae5a', fin: '#55793a', belly: '#d8e6b8' },
  { id: 'trout',   name: 'Ember Trout',  depth: 0.5,  rarity: 15, kg: [0.8, 2.4],  coins: 24,  strength: 0.75, body: '#e2704e', fin: '#b34a2e', belly: '#ffd9b0' },
  { id: 'pike',    name: 'Mist Pike',    depth: 0.62, rarity: 10, kg: [1.5, 4.2],  coins: 40,  strength: 1.0,  body: '#5e8f7b', fin: '#3c6353', belly: '#cfe4d4' },
  { id: 'catfish', name: 'Dusk Catfish', depth: 0.75, rarity: 7,  kg: [2.5, 6.5],  coins: 65,  strength: 1.25, body: '#6b6f9e', fin: '#474a73', belly: '#c9cbe0' },
  { id: 'koi',     name: 'Golden Koi',   depth: 0.85, rarity: 4,  kg: [1.2, 3.0],  coins: 120, strength: 0.9,  body: '#f7c948', fin: '#e08a1e', belly: '#fff3cf' },
  { id: 'salmon',  name: 'Crown Salmon', depth: 1.0,  rarity: 2,  kg: [4.0, 9.5],  coins: 200, strength: 1.6,  body: '#d95f6e', fin: '#a53a4a', belly: '#ffd7d2' },
];

export const SHOP = [
  { id: 'bait',    name: 'Honey Bait',    base: 30, blurb: 'Bites sooner, rares closer' },
  { id: 'line',    name: 'Braided Line',  base: 45, blurb: 'Line takes far more tension' },
  { id: 'lantern', name: 'Lucky Lantern', base: 60, blurb: 'Golden fish rise to light' },
];

export function shopPrice(item, level) {
  return Math.round(item.base * (1 + level * 0.9));
}
