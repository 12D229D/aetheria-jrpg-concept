/* game.js — Núcleo del prototipo "Sincronía Cinética".
 * Bucle: input → update (escalado por slomo/hitstop) → render canvas + HUD DOM.
 * Paradigma híbrido: entidades como objetos planos + sistemas imperativos por frame. */
'use strict';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/* ---------- Estado ---------- */
const S = {
  state: 'start', // start | play | dial | tuning | paused | end
  wave: 0, party: [], enemies: [], shots: [], fx: [], texts: [],
  apm: 0, band: 1, loot: 0, crystals: [], hitstop: 0, shake: 0,
  slomo: 1, waveClear: 0, time: 0,
};
const input = { keys: {}, mouse: { x: W / 2, y: H / 2 }, attack: false, parry: false };

/* ---------- Stats derivados de las Matrices Diapasón ---------- */
function stats() {
  const s = { dmg: 1, apm: 1, tension: 1, dodge: 1, regen: 0, parry: 1 };
  const apply = (m) => {
    s.dmg += m.dmg || 0; s.apm += m.apm || 0; s.tension += m.tension || 0;
    s.dodge -= m.dodge || 0; s.regen += m.regen || 0; s.parry += m.parry || 0;
  };
  S.crystals.forEach((c) => apply(c.mod));
  if (synergyActive()) apply(SYNERGY.mod);
  return s;
}
function synergyActive() {
  return S.crystals.length === 3 && S.crystals.every((c) => c.band === S.crystals[0].band);
}

/* ---------- Creación ---------- */
function makeParty() {
  S.party = PARTY.map((p, i) => ({
    ...p, x: 380 - i * 40, y: 300 + i * 50, r: 17, maxHp: p.hp, hp: p.hp,
    face: 0, atkCd: 0, combo: 0, comboT: 0, swing: 0, parryT: 0, guardT: 0,
    dodgeT: 0, dodgeCd: 0, vx: 0, vy: 0, down: false, aiT: rand(0, 1), band: i % 3,
  }));
}
function makeEnemy(type, i, n) {
  const t = ENEMY_TYPES[type];
  const a = (i / n) * Math.PI * 2;
  const band = Math.floor(Math.random() * 3);
  return {
    type, ...t, maxHp: t.hp, x: W * 0.7 + Math.cos(a) * 180, y: H / 2 + Math.sin(a) * 200,
    band, hz: genHz(band), tension: 0, inverted: 0, stun: 0, root: 0,
    windup: 0, atkCd: rand(1, 2.5), target: null, flash: 0, bandShift: 8, vx: 0, vy: 0,
  };
}
function genHz(band) {
  const b = BANDS[band];
  return band === 2 ? rand(b.min, b.max).toFixed(1) : Math.round(rand(b.min, b.max));
}
function startWave() {
  const list = WAVES[S.wave];
  S.enemies = list.map((t, i) => makeEnemy(t, i, list.length));
  S.shots = [];
  $('wave-label').textContent = `Oleada ${S.wave + 1} / ${WAVES.length}`;
  toast(S.wave === WAVES.length - 1 ? 'EL HERALDO DESCIENDE' : `OLEADA ${S.wave + 1}`);
}
function newGame() {
  Object.assign(S, { wave: 0, apm: 0, loot: 0, crystals: [], fx: [], texts: [], band: 1, slomo: 1 });
  makeParty(); buildPartyHud(); setBand(1); startWave(); updateSynergy();
  S.state = 'play';
}

/* ---------- Utilidades de feedback ---------- */
let toastT;
function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1600);
}
function floatText(x, y, txt, color, size = 18) { S.texts.push({ x, y, txt, color, size, t: 1 }); }
function burst(x, y, color, n = 10, spd = 220) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), v = rand(spd * 0.3, spd);
    S.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rand(0.3, 0.7), color, r: rand(1.5, 3.5) });
  }
}
function ring(x, y, color, max = 80, t = 0.4) { S.fx.push({ ring: true, x, y, color, max, t, life: t }); }
function gainApm(v) { S.apm = clamp(S.apm + v * stats().apm, 0, 100); }

/* ---------- Combate ---------- */
function damageEnemy(e, base, band, src) {
  const st = stats();
  const match = band === e.band;
  let dmg = base * st.dmg * (match ? 1.25 : 1) * (e.inverted > 0 ? 2.5 : 1);
  dmg = Math.round(dmg * rand(0.9, 1.1));
  e.hp -= dmg; e.flash = 0.12;
  if (e.inverted <= 0) {
    e.tension = clamp(e.tension + (match ? 9 : 2) * st.tension * (base / 12), 0, 100);
    if (e.tension >= 100) invert(e);
  } else if (Math.random() < 0.35) { S.loot++; floatText(e.x, e.y - 40, '◆', 'hsl(186 85% 70%)'); }
  floatText(e.x + rand(-10, 10), e.y - e.r - 6, dmg, match ? BANDS[band].color : '#eee', match ? 22 : 16);
  burst(e.x, e.y, BANDS[band].color, match ? 10 : 5);
  Sound.hit(band);
  if (src && src.player) { gainApm(e.inverted > 0 ? 4 : 7); S.hitstop = 0.045; }
  if (e.hp <= 0) killEnemy(e);
}
function invert(e) {
  e.inverted = 6; e.tension = 100; e.windup = 0; e.stun = 0;
  ring(e.x, e.y, 'hsl(42 90% 65%)', 160, 0.7);
  toast('INVERSIÓN GRAVITATORIA'); Sound.chord(); S.shake = 0.35;
}
function killEnemy(e) {
  const drops = e.type === 'heraldo' ? 12 : e.inverted > 0 ? 3 : 1;
  S.loot += drops; burst(e.x, e.y, e.color, 26, 320); ring(e.x, e.y, e.color, 90);
  floatText(e.x, e.y - 30, `+${drops} ◆`, 'hsl(186 85% 70%)', 16);
  S.enemies = S.enemies.filter((x) => x !== e);
}
function damageAlly(a, dmg, srcEnemy) {
  if (a.down || a.dodgeT > 0) return;
  // Parry sónico en el marco justo
  if (a.player && a.parryT > 0) {
    Sound.parry(); gainApm(25); S.hitstop = 0.12; S.shake = 0.15;
    ring(a.x, a.y, 'hsl(186 90% 75%)', 70, 0.35); floatText(a.x, a.y - 34, 'PARRY', 'hsl(186 90% 75%)', 20);
    if (srcEnemy) {
      srcEnemy.stun = 1.2; srcEnemy.windup = 0;
      if (srcEnemy.band === S.band) srcEnemy.tension = clamp(srcEnemy.tension + 15 * stats().tension, 0, 100);
      if (srcEnemy.tension >= 100 && srcEnemy.inverted <= 0) invert(srcEnemy);
    }
    return 'parried';
  }
  if (a.player && a.guardT > 0) { dmg *= 0.3; gainApm(5); }
  a.hp -= dmg; Sound.hurt(); floatText(a.x, a.y - 30, Math.round(dmg), 'hsl(355 80% 65%)');
  pulseMember(a.key);
  if (a.player) S.shake = 0.2;
  if (a.hp <= 0) { a.hp = 0; a.down = true; burst(a.x, a.y, a.color, 20); }
}

/* ---------- Jugador ---------- */
function updatePlayer(p, dt) {
  if (p.down) return;
  const st = stats();
  p.face = angleTo(p, input.mouse);
  ['atkCd', 'parryT', 'guardT', 'dodgeT', 'dodgeCd', 'swing', 'comboT'].forEach((k) => (p[k] = Math.max(0, p[k] - dt)));
  if (p.comboT <= 0) p.combo = 0;

  let mx = (input.keys.KeyD ? 1 : 0) - (input.keys.KeyA ? 1 : 0);
  let my = (input.keys.KeyS ? 1 : 0) - (input.keys.KeyW ? 1 : 0);
  const len = Math.hypot(mx, my) || 1; mx /= len; my /= len;

  if (p.dodgeT > 0) { p.x += p.vx * dt; p.y += p.vy * dt; }
  else {
    const spd = p.guardT > 0 ? 120 : 260;
    p.x += mx * spd * dt; p.y += my * spd * dt;
    if ((input.keys.ShiftLeft || input.keys.ShiftRight) && p.dodgeCd <= 0) {
      const a = mx || my ? Math.atan2(my, mx) : p.face;
      p.vx = Math.cos(a) * 720; p.vy = Math.sin(a) * 720;
      p.dodgeT = 0.2; p.dodgeCd = 0.7 * st.dodge; Sound.dodge();
    }
  }
  if (input.parry && p.parryT <= 0 && p.guardT <= 0) { p.parryT = 0.18 * st.parry; p.guardT = 0.45; input.parry = false; }
  if (input.attack && p.atkCd <= 0 && p.dodgeT <= 0) {
    p.combo = (p.combo % 3) + 1; p.comboT = 0.8; p.swing = 0.14;
    p.atkCd = p.combo === 3 ? 0.42 : 0.24;
    const reach = p.combo === 3 ? 92 : 74, arc = p.combo === 3 ? 1.6 : 1.1;
    const base = p.combo === 3 ? 20 : 12;
    S.enemies.slice().forEach((e) => {
      if (dist(p, e) < reach + e.r && angDiff(angleTo(p, e), p.face) < arc) damageEnemy(e, base, S.band, p);
    });
    p.x += Math.cos(p.face) * 10; p.y += Math.sin(p.face) * 10;
  }
  input.attack = false;
  keepInArena(p);
}

/* ---------- IA de aliados (StateTree simplificado) ---------- */
function nearestEnemy(from, maxD = Infinity) {
  let best = null, bd = maxD;
  S.enemies.forEach((e) => { const d = dist(from, e); if (d < bd) { bd = d; best = e; } });
  return best;
}
function moveToward(u, tx, ty, spd, dt, stopAt = 0) {
  const d = Math.hypot(tx - u.x, ty - u.y);
  if (d > stopAt) { u.x += ((tx - u.x) / d) * spd * dt; u.y += ((ty - u.y) / d) * spd * dt; }
}
function updateAlly(a, dt) {
  if (a.down) return;
  a.atkCd = Math.max(0, a.atkCd - dt); a.swing = Math.max(0, a.swing - dt);
  const leader = S.party[0];
  const tgt = nearestEnemy(a.ai === 'tank' ? leader : a);
  if (a.ai === 'tank') {
    if (tgt) {
      moveToward(a, tgt.x, tgt.y, 150, dt, tgt.r + 26); a.face = angleTo(a, tgt);
      if (dist(a, tgt) < tgt.r + 40 && a.atkCd <= 0) { a.atkCd = 1.1; a.swing = 0.15; damageEnemy(tgt, 10, a.band, a); }
    } else moveToward(a, leader.x - 50, leader.y + 30, 150, dt, 10);
  } else if (a.ai === 'ranged') {
    if (tgt) {
      const d = dist(a, tgt); a.face = angleTo(a, tgt);
      if (d < 220) moveToward(a, a.x - (tgt.x - a.x), a.y - (tgt.y - a.y), 120, dt);
      else if (d > 380) moveToward(a, tgt.x, tgt.y, 140, dt);
      if (a.atkCd <= 0) {
        a.atkCd = 1.3; a.band = tgt.band; // Nesta sintoniza automáticamente la banda del objetivo
        S.shots.push({ x: a.x, y: a.y, vx: Math.cos(a.face) * 520, vy: Math.sin(a.face) * 520, r: 5, ally: true, band: a.band, dmg: 7, t: 2 });
      }
    } else moveToward(a, leader.x + 40, leader.y - 60, 140, dt, 10);
  } else { // support
    moveToward(a, leader.x - 60, leader.y + 50, 170, dt, 20);
    a.aiT -= dt;
    if (a.aiT <= 0) {
      a.aiT = 4;
      const hurt = S.party.filter((m) => !m.down).sort((m, n) => m.hp / m.maxHp - n.hp / n.maxHp)[0];
      if (hurt && hurt.hp < hurt.maxHp * 0.85) {
        hurt.hp = Math.min(hurt.maxHp, hurt.hp + 18); floatText(hurt.x, hurt.y - 30, '+18', 'hsl(152 70% 60%)');
        ring(hurt.x, hurt.y, 'hsl(152 60% 55%)', 40, 0.3);
      }
    }
  }
  keepInArena(a);
}

/* ---------- IA enemiga ---------- */
function pickTarget(e) {
  const alive = S.party.filter((m) => !m.down);
  if (!alive.length) return null;
  const brant = alive.find((m) => m.key === 'brant');
  if (brant && Math.random() < 0.35) return brant;
  return Math.random() < 0.6 && !S.party[0].down ? S.party[0] : alive[Math.floor(Math.random() * alive.length)];
}
function updateEnemy(e, dt) {
  e.flash = Math.max(0, e.flash - dt);
  if (e.inverted > 0) {
    e.inverted -= dt;
    if (e.inverted <= 0) { e.tension = 0; e.atkCd = 1.5; }
    return;
  }
  if (e.tension > 0) e.tension = Math.max(0, e.tension - 2.5 * dt); // la tensión se disipa lentamente
  if (e.stun > 0) { e.stun -= dt; return; }
  if (e.type === 'heraldo') {
    e.bandShift -= dt;
    if (e.bandShift <= 0) { e.bandShift = 8; e.band = (e.band + 1) % 3; e.hz = genHz(e.band); ring(e.x, e.y, BANDS[e.band].color, 120); }
  }
  if (!e.target || e.target.down || Math.random() < dt * 0.15) e.target = pickTarget(e);
  const t = e.target; if (!t) return;
  e.atkCd -= dt;

  if (e.windup > 0) {
    e.windup -= dt;
    if (e.windup <= 0) enemyStrike(e, t);
    return;
  }
  const d = dist(e, t);
  if (e.root <= 0) {
    if (e.kind === 'ranged') {
      if (d < 260) moveToward(e, e.x - (t.x - e.x), e.y - (t.y - e.y), e.speed, dt);
      else if (d > 420) moveToward(e, t.x, t.y, e.speed, dt);
    } else moveToward(e, t.x, t.y, e.speed, dt, e.r + t.r + 18);
  } else e.root -= dt;

  const range = e.kind === 'ranged' ? 520 : e.r + t.r + 34;
  if (d < range && e.atkCd <= 0) {
    e.windup = e.kind === 'boss' ? 0.8 : 0.6; e.face = angleTo(e, t);
    e.atkCd = e.kind === 'boss' ? 1.8 : rand(1.6, 2.6);
  }
  keepInArena(e);
}
function enemyStrike(e, t) {
  if (e.kind === 'ranged') {
    const a = angleTo(e, t);
    S.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 8, ally: false, band: e.band, dmg: e.dmg, t: 3, owner: e });
    return;
  }
  const reach = e.kind === 'boss' ? 130 : e.r + 46;
  ring(e.x, e.y, 'hsl(355 70% 60%)', reach, 0.25);
  S.party.forEach((m) => {
    if (!m.down && dist(e, m) < reach + m.r && (e.kind === 'boss' || angDiff(angleTo(e, m), e.face) < 1.2)) damageAlly(m, e.dmg, e);
  });
}

/* ---------- Proyectiles ---------- */
function updateShots(dt) {
  S.shots.forEach((s) => {
    s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt;
    if (s.ally) {
      const hit = S.enemies.find((e) => dist(s, e) < e.r + s.r);
      if (hit) { damageEnemy(hit, s.dmg, s.band, s); s.t = 0; }
    } else {
      const hit = S.party.find((m) => !m.down && dist(s, m) < m.r + s.r);
      if (hit) {
        const res = damageAlly(hit, s.dmg, null);
        if (res === 'parried') { // el parry refleja el orbe
          s.vx *= -1.6; s.vy *= -1.6; s.ally = true; s.band = S.band; s.dmg = 22; s.t = 2;
        } else s.t = 0;
      }
    }
  });
  S.shots = S.shots.filter((s) => s.t > 0 && s.x > -20 && s.x < W + 20 && s.y > -20 && s.y < H + 20);
}
function keepInArena(u) { u.x = clamp(u.x, 40 + u.r, W - 40 - u.r); u.y = clamp(u.y, 40 + u.r, H - 40 - u.r); }

/* ---------- Dial táctico (slomo 5%) ---------- */
function openDial() {
  if (S.state !== 'play' || S.party[0].down) return;
  S.state = 'dial'; Sound.dial(true); renderDial(); $('dial').classList.remove('hidden');
}
function closeDial() { if (S.state !== 'dial') return; S.state = 'play'; Sound.dial(false); $('dial').classList.add('hidden'); }
function renderDial() {
  $('dial-grid').innerHTML = SKILLS.map((sk, i) => {
    const owner = S.party.find((m) => m.key === sk.owner);
    const ok = S.apm >= sk.cost && !owner.down;
    return `<button class="skill" id="skill-${sk.id}" data-i="${i}" ${ok ? '' : 'disabled'}>
      <span class="cost">${sk.cost}</span><b>${i + 1}. ${sk.name}</b><small>${owner.name} · ${sk.desc}</small></button>`;
  }).join('');
}
function castSkill(i) {
  const sk = SKILLS[i]; if (!sk) return;
  const owner = S.party.find((m) => m.key === sk.owner);
  if (S.apm < sk.cost || owner.down) return;
  S.apm -= sk.cost; Sound.skill();
  let target = null, bd = Infinity;
  S.enemies.forEach((e) => { const d = dist(e, input.mouse); if (d < bd) { bd = d; target = e; } });

  if (sk.id === 'bifurcacion' && target) {
    const p = S.party[0];
    S.fx.push({ line: true, x1: p.x, y1: p.y, x2: target.x, y2: target.y, t: 0.35, life: 0.35, color: BANDS[S.band].color });
    const a = angleTo(target, p);
    p.x = target.x + Math.cos(a) * -(target.r + 30); p.y = target.y + Math.sin(a) * -(target.r + 30); keepInArena(p);
    damageEnemy(target, 45, S.band, null);
    if (S.enemies.includes(target) && target.inverted <= 0) { target.tension = clamp(target.tension + 25, 0, 100); if (target.tension >= 100) invert(target); }
  } else if (sk.id === 'capsula') {
    S.party.forEach((m) => { if (!m.down) { const h = Math.round(m.maxHp * 0.35); m.hp = Math.min(m.maxHp, m.hp + h); floatText(m.x, m.y - 30, `+${h}`, 'hsl(152 70% 60%)'); ring(m.x, m.y, 'hsl(152 60% 55%)', 50); } });
  } else if (sk.id === 'anclaje') {
    S.enemies.forEach((e) => {
      if (dist(e, owner) < 340 && e.type !== 'heraldo') { const a = angleTo(owner, e); e.x = owner.x + Math.cos(a) * 70; e.y = owner.y + Math.sin(a) * 70; }
      if (dist(e, owner) < 340) { e.stun = 2; e.windup = 0; }
    });
    ring(owner.x, owner.y, 'hsl(20 70% 55%)', 340, 0.6); S.shake = 0.3;
  } else if (sk.id === 'red') {
    S.enemies.forEach((e) => {
      e.root = 3; e.windup = 0; e.stun = Math.max(e.stun, 1);
      if (e.inverted <= 0) { e.tension = clamp(e.tension + 15, 0, 100); if (e.tension >= 100) invert(e); }
      S.fx.push({ line: true, x1: owner.x, y1: owner.y, x2: e.x, y2: e.y, t: 0.5, life: 0.5, color: 'hsl(186 85% 58%)' });
    });
  }
  closeDial();
}

/* ---------- Matrices Diapasón (entre oleadas) ---------- */
function openTuning() {
  S.state = 'tuning';
  const pool = [...CRYSTALS].sort(() => Math.random() - 0.5).slice(0, 3).map((c) => ({ ...c, band: Math.floor(Math.random() * 3) }));
  // Garantiza una opción que acerque al Acorde Sinfónico
  if (S.crystals.length) pool[2].band = S.crystals[S.crystals.length - 1].band;
  $('tuning-slots').innerHTML = [0, 1, 2].map((i) => {
    const c = S.crystals[i];
    return `<div class="slot ${c ? 'filled' : ''}" style="${c ? `border-color:${BANDS[c.band].color}` : ''}">${c ? `${c.name}<br><small style="color:${BANDS[c.band].color}">${BANDS[c.band].name}</small>` : 'Ranura vacía'}</div>`;
  }).join('');
  $('tuning-choices').innerHTML = pool.map((c, i) => `
    <button class="crystal" id="crystal-${i}" data-i="${i}" style="--c:${BANDS[c.band].color}">
      <div class="gem" style="background:${BANDS[c.band].color};box-shadow:0 0 18px ${BANDS[c.band].color}"></div>
      <span class="tag" style="color:${BANDS[c.band].color}">${c.type} · ${BANDS[c.band].name}</span>
      <b>${c.name}</b><small>${c.desc}</small></button>`).join('');
  $('tuning-choices').onclick = (ev) => {
    const btn = ev.target.closest('.crystal'); if (!btn) return;
    S.crystals.push(pool[+btn.dataset.i]); if (S.crystals.length > 3) S.crystals.shift();
    updateSynergy(); $('screen-tuning').classList.add('hidden');
    S.party.forEach((m) => { if (m.down) { m.down = false; m.hp = m.maxHp * 0.5; } else m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.25); });
    S.wave++; startWave(); S.state = 'play';
  };
  $('screen-tuning').classList.remove('hidden');
}
function updateSynergy() {
  $('synergy-label').textContent = synergyActive() ? `♫ ${SYNERGY.name}: ${SYNERGY.desc}` : `Cristales: ${S.crystals.length}/3`;
}

/* ---------- HUD ---------- */
function buildPartyHud() {
  $('party-hud').innerHTML = S.party.map((m) => `
    <div class="member" id="member-${m.key}">
      <div class="sig" style="background:${m.color}">${m.sig}</div>
      <div><div class="name">${m.name}<em id="hp-txt-${m.key}"></em></div><div class="hp"><div id="hp-${m.key}"></div></div></div>
    </div>`).join('');
}
function pulseMember(key) { const el = $(`member-${key}`); if (!el) return; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
function setBand(b) {
  S.band = b; S.party[0] && (S.party[0].band = b);
  document.querySelectorAll('.band').forEach((el) => el.classList.toggle('active', +el.dataset.band === b));
}
function updateHud() {
  $('apm-fill').style.width = `${S.apm}%`;
  $('loot-label').textContent = `◆ ${S.loot} cristales`;
  S.party.forEach((m) => {
    $(`hp-${m.key}`).style.width = `${(m.hp / m.maxHp) * 100}%`;
    $(`hp-txt-${m.key}`).textContent = `${Math.ceil(m.hp)}`;
    $(`member-${m.key}`).classList.toggle('down', m.down);
  });
}

/* ---------- Update ---------- */
function update(rawDt) {
  if (S.state !== 'play' && S.state !== 'dial') return;
  S.time += rawDt;
  const target = S.state === 'dial' ? 0.05 : 1;
  S.slomo += (target - S.slomo) * Math.min(1, rawDt * 14);
  let dt = rawDt * S.slomo;
  if (S.hitstop > 0) { S.hitstop -= rawDt; dt *= 0.08; }
  S.shake = Math.max(0, S.shake - rawDt);

  const reg = stats().regen;
  S.party.forEach((m) => { if (!m.down && reg) m.hp = Math.min(m.maxHp, m.hp + reg * dt); });
  updatePlayer(S.party[0], dt);
  S.party.slice(1).forEach((a) => updateAlly(a, dt));
  S.enemies.slice().forEach((e) => updateEnemy(e, dt));
  separate();
  updateShots(dt);

  S.fx.forEach((f) => { f.t -= dt; if (!f.ring && !f.line) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; f.vy *= 0.92; } });
  S.fx = S.fx.filter((f) => f.t > 0);
  S.texts.forEach((t) => { t.t -= rawDt * 1.2; t.y -= 40 * rawDt; });
  S.texts = S.texts.filter((t) => t.t > 0);

  const maxT = S.enemies.reduce((m, e) => Math.max(m, e.inverted > 0 ? 1 : e.tension / 100), 0);
  Sound.setIntensity(maxT);

  if (S.state === 'dial') renderDialLive();
  if (S.party[0].down) { // Reanimación de emergencia por Lyra (cuesta 25 APM); si no es posible, derrota
    const lyra = S.party[1];
    if (!lyra.down && S.apm >= 25) { S.apm -= 25; S.party[0].down = false; S.party[0].hp = S.party[0].maxHp * 0.4; toast('REANIMACIÓN SALINA'); }
    else return endGame(false);
  }
  if (!S.enemies.length) {
    S.waveClear += rawDt;
    if (S.waveClear > 1.2) { S.waveClear = 0; S.wave >= WAVES.length - 1 ? endGame(true) : openTuning(); }
  }
}
let lastDialApm = -1;
function renderDialLive() { const v = Math.floor(S.apm); if (v !== lastDialApm) { lastDialApm = v; renderDial(); } }
function separate() {
  const all = [...S.party.filter((m) => !m.down), ...S.enemies];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], d = dist(a, b), min = a.r + b.r;
    if (d > 0 && d < min) { const push = (min - d) / 2, nx = (b.x - a.x) / d, ny = (b.y - a.y) / d; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push; }
  }
}
function endGame(win) {
  S.state = 'end'; Sound.setIntensity(win ? 1 : 0); if (win) Sound.chord();
  $('end-eyebrow').textContent = win ? 'Sincronía completada' : 'Fin de la sincronía';
  $('end-title').textContent = win ? 'El Tono resuena de nuevo' : 'El Silencio prevalece';
  $('end-text').textContent = win
    ? `El Heraldo del Null-Vector ha caído. Cristales recuperados: ${S.loot}.`
    : `Oleada alcanzada: ${S.wave + 1}. Cristales recuperados: ${S.loot}.`;
  $('btn-restart').textContent = win ? 'Jugar de nuevo' : 'Reintentar';
  $('dial').classList.add('hidden'); $('screen-end').classList.remove('hidden');
}

/* ---------- Render ---------- */
function drawArena() {
  const g = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 760);
  g.addColorStop(0, 'hsl(228 28% 15%)'); g.addColorStop(1, 'hsl(228 35% 5%)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Losas brutalistas de la Plataforma de Tensión
  ctx.strokeStyle = 'hsla(42 50% 70% / .05)'; ctx.lineWidth = 1;
  for (let x = 40; x <= W - 40; x += 80) { ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, H - 40); ctx.stroke(); }
  for (let y = 40; y <= H - 40; y += 80) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(W - 40, y); ctx.stroke(); }
  // Borde dorado deco + abismo del Silencio Vacuo
  ctx.strokeStyle = 'hsla(42 70% 60% / .35)'; ctx.lineWidth = 2; ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.strokeStyle = 'hsla(42 70% 60% / .12)'; ctx.strokeRect(52, 52, W - 104, H - 104);
  // Pulso de la telurita central
  const p = 0.5 + Math.sin(S.time * 2) * 0.5;
  ctx.strokeStyle = `hsla(186 80% 60% / ${0.05 + p * 0.06})`; ctx.beginPath(); ctx.arc(W / 2, H / 2, 140 + p * 10, 0, Math.PI * 2); ctx.stroke();
}
function drawUnit(u, isEnemy) {
  const lift = isEnemy && u.inverted > 0 ? 26 + Math.sin(S.time * 4) * 6 : 0;
  // sombra
  ctx.fillStyle = 'hsla(0 0% 0% / .45)';
  ctx.beginPath(); ctx.ellipse(u.x, u.y + u.r * 0.8, u.r * (lift ? 0.7 : 1), u.r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  const y = u.y - lift;

  if (isEnemy && u.windup > 0) { // telegrafía de ataque → ventana de parry
    const k = 1 - u.windup / (u.kind === 'boss' ? 0.8 : 0.6);
    ctx.strokeStyle = `hsla(355 80% 60% / ${0.3 + k * 0.6})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(u.x, y, u.r + 6 + (1 - k) * 22, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.save();
  ctx.shadowColor = isEnemy ? BANDS[u.band].color : u.color; ctx.shadowBlur = u.flash > 0 ? 30 : 14;
  ctx.fillStyle = u.flash > 0 ? '#fff' : u.color;
  ctx.beginPath();
  if (isEnemy) { // geometría litomorfa (polígono)
    const sides = u.kind === 'boss' ? 8 : u.kind === 'ranged' ? 3 : 6;
    for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2 + S.time * (u.inverted > 0 ? 3 : 0.4); ctx.lineTo(u.x + Math.cos(a) * u.r, y + Math.sin(a) * u.r); }
    ctx.closePath();
  } else ctx.arc(u.x, y, u.r, 0, Math.PI * 2);
  ctx.fill(); ctx.restore();

  if (isEnemy) {
    ctx.strokeStyle = BANDS[u.band].color; ctx.lineWidth = 2; ctx.stroke();
    // Etiqueta Hz + barras HP / Tensión
    const w = Math.max(56, u.r * 2.4), bx = u.x - w / 2, by = y - u.r - 22;
    ctx.fillStyle = 'hsla(0 0% 0% / .55)'; ctx.fillRect(bx, by, w, 5); ctx.fillRect(bx, by + 7, w, 4);
    ctx.fillStyle = 'hsl(355 70% 58%)'; ctx.fillRect(bx, by, (w * Math.max(0, u.hp)) / u.maxHp, 5);
    ctx.fillStyle = u.inverted > 0 ? 'hsl(50 100% 70%)' : BANDS[u.band].color; ctx.fillRect(bx, by + 7, (w * u.tension) / 100, 4);
    ctx.font = '600 11px Outfit'; ctx.textAlign = 'center';
    ctx.fillStyle = S.band === u.band ? BANDS[u.band].color : 'hsla(0 0% 100% / .6)';
    ctx.fillText(u.inverted > 0 ? `INVERTIDO ${u.inverted.toFixed(1)}s` : `${u.hz} ${BANDS[u.band].unit}${S.band === u.band ? ' ◉' : ''}`, u.x, by - 5);
    if (u.stun > 0 || u.root > 0) { ctx.fillStyle = 'hsl(186 85% 70%)'; ctx.fillText('✦', u.x, y + 4); }
  } else {
    if (u.down) { ctx.fillStyle = 'hsla(0 0% 0% / .6)'; ctx.beginPath(); ctx.arc(u.x, y, u.r, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.fillStyle = 'hsl(225 35% 8%)'; ctx.font = '800 14px Outfit'; ctx.textAlign = 'center'; ctx.fillText(u.sig, u.x, y + 5);
    // Indicador de arma/orientación
    ctx.strokeStyle = BANDS[u.band].color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(u.x, y, u.r + 5, u.face - 0.4, u.face + 0.4); ctx.stroke();
    if (u.swing > 0) {
      const arc = u.combo === 3 ? 1.6 : 1.1, reach = u.combo === 3 ? 92 : u.player ? 74 : 50;
      ctx.fillStyle = BANDS[u.band].color.replace('hsl', 'hsla').replace(')', ` / ${u.swing * 3})`);
      ctx.beginPath(); ctx.moveTo(u.x, y); ctx.arc(u.x, y, reach, u.face - arc, u.face + arc); ctx.closePath(); ctx.fill();
    }
    if (u.player && u.guardT > 0) {
      ctx.strokeStyle = u.parryT > 0 ? 'hsl(186 90% 75%)' : 'hsla(186 60% 70% / .4)'; ctx.lineWidth = u.parryT > 0 ? 4 : 2;
      ctx.beginPath(); ctx.arc(u.x, y, u.r + 12, 0, Math.PI * 2); ctx.stroke();
    }
    if (u.dodgeT > 0) { ctx.fillStyle = 'hsla(42 80% 70% / .25)'; ctx.beginPath(); ctx.arc(u.x - u.vx * 0.03, y - u.vy * 0.03, u.r, 0, Math.PI * 2); ctx.fill(); }
  }
}
function render() {
  ctx.save();
  if (S.shake > 0) ctx.translate(rand(-1, 1) * S.shake * 18, rand(-1, 1) * S.shake * 18);
  drawArena();
  const units = [...S.party.map((u) => [u, false]), ...S.enemies.map((u) => [u, true])].sort((a, b) => a[0].y - b[0].y);
  units.forEach(([u, e]) => drawUnit(u, e));
  S.shots.forEach((s) => {
    ctx.save(); ctx.shadowBlur = 16; ctx.shadowColor = BANDS[s.band].color;
    ctx.fillStyle = s.ally ? BANDS[s.band].color : 'hsl(32 90% 60%)';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });
  S.fx.forEach((f) => {
    if (f.ring) {
      const k = 1 - f.t / f.life; ctx.strokeStyle = f.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.max * k, 0, Math.PI * 2); ctx.stroke();
    } else if (f.line) {
      ctx.strokeStyle = f.color; ctx.globalAlpha = f.t / f.life; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
    } else { ctx.fillStyle = f.color; ctx.globalAlpha = Math.min(1, f.t * 2); ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  });
  S.texts.forEach((t) => {
    ctx.globalAlpha = Math.min(1, t.t * 1.5); ctx.fillStyle = t.color; ctx.font = `800 ${t.size}px Outfit`; ctx.textAlign = 'center';
    ctx.fillText(t.txt, t.x, t.y); ctx.globalAlpha = 1;
  });
  // Viñeta de dilatación temporal
  if (S.slomo < 0.9) {
    const k = 1 - S.slomo;
    const v = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 760);
    v.addColorStop(0, 'hsla(42 60% 40% / 0)'); v.addColorStop(1, `hsla(42 70% 30% / ${k * 0.45})`);
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
  if (S.state === 'paused') {
    ctx.fillStyle = 'hsla(225 40% 4% / .6)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'hsl(42 78% 62%)'; ctx.font = '700 42px Cinzel'; ctx.textAlign = 'center'; ctx.fillText('PAUSA', W / 2, H / 2);
  }
}

/* ---------- Input ---------- */
function toCanvas(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
}
window.addEventListener('keydown', (ev) => {
  input.keys[ev.code] = true;
  if (ev.code === 'Space') { ev.preventDefault(); S.state === 'dial' ? closeDial() : openDial(); }
  if (ev.code === 'Escape') closeDial();
  if (S.state === 'dial' && /^Digit[1-4]$/.test(ev.code)) castSkill(+ev.code.slice(5) - 1);
  if (S.state === 'play') {
    if (ev.code === 'KeyJ') input.attack = true;
    if (ev.code === 'KeyK') input.parry = true;
    if (ev.code === 'KeyQ') setBand((S.band + 2) % 3);
    if (ev.code === 'KeyE') setBand((S.band + 1) % 3);
  }
  if (ev.code === 'KeyP') { if (S.state === 'play') S.state = 'paused'; else if (S.state === 'paused') S.state = 'play'; }
});
window.addEventListener('keyup', (ev) => (input.keys[ev.code] = false));
window.addEventListener('blur', () => { input.keys = {}; if (S.state === 'play') S.state = 'paused'; });
canvas.addEventListener('mousemove', (ev) => (input.mouse = toCanvas(ev)));
canvas.addEventListener('mousedown', (ev) => {
  if (S.state !== 'play') return;
  if (ev.button === 0) input.attack = true;
  if (ev.button === 2) input.parry = true;
});
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
$('dial').addEventListener('contextmenu', (ev) => ev.preventDefault());
$('dial-grid').addEventListener('click', (ev) => { const b = ev.target.closest('.skill'); if (b && !b.disabled) castSkill(+b.dataset.i); });
$('band-selector').addEventListener('click', (ev) => { const b = ev.target.closest('.band'); if (b) setBand(+b.dataset.band); });
$('btn-start').addEventListener('click', () => { Sound.init(); $('screen-start').classList.add('hidden'); newGame(); });
$('btn-restart').addEventListener('click', () => { $('screen-end').classList.add('hidden'); newGame(); });

/* ---------- Loop ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt);
  if (S.party.length) { render(); updateHud(); } else drawArena();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
