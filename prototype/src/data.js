/* data.js — Tablas declarativas del prototipo (bandas, party, enemigos, cristales, oleadas). */
'use strict';

const BANDS = [
  { id: 0, name: 'Sub-Grave',   color: 'hsl(268 70% 64%)', min: 20,    max: 80,    unit: 'Hz',  tone: 55 },
  { id: 1, name: 'Armónica',    color: 'hsl(42 85% 60%)',  min: 220,   max: 880,   unit: 'Hz',  tone: 220 },
  { id: 2, name: 'Ultrasónica', color: 'hsl(186 85% 58%)', min: 18,    max: 24,    unit: 'kHz', tone: 880 },
];

const PARTY = [
  { key: 'kaelen', name: 'Kaelen Voss', role: 'Afinador',      sig: 'K', color: 'hsl(42 85% 60%)',  hp: 140, player: true },
  { key: 'lyra',   name: 'Dra. Lyra Vane', role: 'Litoterapeuta', sig: 'L', color: 'hsl(152 60% 55%)', hp: 95,  ai: 'support' },
  { key: 'brant',  name: "Brant 'El Lastre'", role: 'Pilar',     sig: 'B', color: 'hsl(20 70% 55%)',  hp: 210, ai: 'tank' },
  { key: 'nesta',  name: 'Nesta-09', role: 'Cinetista',          sig: 'N', color: 'hsl(186 85% 58%)', hp: 100, ai: 'ranged' },
];

/* Sobretonos del dial táctico */
const SKILLS = [
  { id: 'bifurcacion', owner: 'kaelen', name: 'Bifurcación Ultrasónica', cost: 25, desc: 'Tajo lineal al objetivo · gran daño + tensión' },
  { id: 'capsula',     owner: 'lyra',   name: 'Cápsula Salina',          cost: 25, desc: 'Regenera 35% de vida a todo el grupo' },
  { id: 'anclaje',     owner: 'brant',  name: 'Anclaje Tectónico',       cost: 50, desc: 'Atrae enemigos cercanos y los aturde 2 s' },
  { id: 'red',         owner: 'nesta',  name: 'Red de Torsión',          cost: 50, desc: 'Inmoviliza a todos 3 s · +15% tensión' },
];

const ENEMY_TYPES = {
  eco:      { name: 'Eco Calcificado',   r: 20, hp: 90,  speed: 95, dmg: 16, kind: 'melee',  color: 'hsl(30 15% 62%)' },
  ambar:    { name: 'Resonador Ámbar',   r: 18, hp: 70,  speed: 80, dmg: 12, kind: 'ranged', color: 'hsl(32 80% 55%)' },
  heraldo:  { name: 'Heraldo del Null-Vector', r: 46, hp: 900, speed: 70, dmg: 28, kind: 'boss', color: 'hsl(250 20% 30%)' },
};

const WAVES = [
  ['eco', 'eco', 'eco'],
  ['eco', 'eco', 'eco', 'ambar', 'ambar'],
  ['eco', 'eco', 'eco', 'eco', 'ambar', 'ambar', 'ambar'],
  ['eco', 'eco', 'eco', 'eco', 'ambar', 'ambar', 'ambar', 'ambar'],
  ['heraldo', 'eco', 'ambar'],
];

/* Cristales de Torsión: efectos declarativos sobre stats */
const CRYSTALS = [
  { name: 'Modulador de Choque',   type: 'Modulador', desc: '+25% daño físico',          mod: { dmg: 0.25 } },
  { name: 'Modulador de Plasma',   type: 'Modulador', desc: '+15% daño · +10% tensión',  mod: { dmg: 0.15, tension: 0.10 } },
  { name: 'Resonador de Presión',  type: 'Resonador', desc: '+35% ganancia de APM',      mod: { apm: 0.35 } },
  { name: 'Resonador Cinético',    type: 'Resonador', desc: '-35% enfriamiento de evasión', mod: { dodge: 0.35 } },
  { name: 'Resonador Celular',     type: 'Resonador', desc: 'Regenera 2 PV/s al grupo',  mod: { regen: 2 } },
  { name: 'Sobretono de Fase',     type: 'Sobretono', desc: '+60% ventana de parry',     mod: { parry: 0.6 } },
  { name: 'Sobretono Tectónico',   type: 'Sobretono', desc: '+30% tensión por impacto',  mod: { tension: 0.30 } },
];

const SYNERGY = { name: 'Acorde Sinfónico', desc: '+20% daño, +20% APM y 3 PV/s al grupo', mod: { dmg: 0.2, apm: 0.2, regen: 3 } };
