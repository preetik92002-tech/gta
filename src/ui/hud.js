// Performance-optimized static film grain, cached offscreen minimap, and dirty-checked HUD.
import { $ } from '../core/dom.js';
import { S } from '../core/state.js';
import { mapRects, d2, gateState } from '../world/campus.js';
import { player, car, vehicles, C, file, beacon, guards, guardPatrol, peds, friends, highwayTraffic } from '../characters/entities.js';
import { lootItems } from '../gameplay/gameplay.js';
import { nearCafe } from './cafes.js';

const mini = $('mini').getContext('2d');

// ---------- performance helpers: static film grain + cached minimap + dirty-checked HUD ----------
const grainEl = $('grain');
const gctx = grainEl.getContext('2d');
{
  // Generate the film-grain noise buffer ONCE instead of 14,400 Math.random() calls every 2 frames
  const gimg = gctx.createImageData(160, 90);
  const d = gimg.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.random() * 255;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  gctx.putImageData(gimg, 0, 0);
}


export function grainStep() {
  // Flip the pre-rendered grain texture on the GPU compositor (zero CPU pixel loop or texture upload)
  S.grainFlip = (S.grainFlip + 1) & 3;
  grainEl.style.transform = 'scale(' + (S.grainFlip & 1 ? -1 : 1) + ',' + (S.grainFlip & 2 ? -1 : 1) + ')';
}

// Pre-render the static campus map rects onto an offscreen canvas ONCE (instead of looping every frame)
const MINI_R = 320;
const MINI_SPAN = MINI_R * 2;
const miniBg = document.createElement('canvas');
miniBg.width = MINI_SPAN;
miniBg.height = MINI_SPAN;
const miniBgCtx = miniBg.getContext('2d');

function ensureMiniBg() {
  if (S.miniBgCount === mapRects.length) return;
  S.miniBgCount = mapRects.length;
  miniBgCtx.fillStyle = '#7d8450';
  miniBgCtx.fillRect(0, 0, MINI_SPAN, MINI_SPAN);
  mapRects.forEach(q => {
    miniBgCtx.save();
    miniBgCtx.translate(MINI_R + q.x, MINI_R + q.z);
    miniBgCtx.rotate(-q.rot);
    miniBgCtx.fillStyle = '#' + q.col.toString(16).padStart(6, '0');
    miniBgCtx.fillRect(-q.w / 2, -q.d / 2, q.w, q.d);
    miniBgCtx.restore();
  });
}

// Cached HUD state so we only touch the DOM when values actually change
const hudCache = { stars: '', hp: '', st: '', info: '', nextInfoT: 0 };
export function updateHud(nowMs) {
  const starCount = Math.ceil(S.wanted);
  const starsTxt = '★'.repeat(starCount) + '☆'.repeat(5 - starCount);
  if (starsTxt !== hudCache.stars) {
    hudCache.stars = starsTxt;
    $('stars').textContent = starsTxt;
  }
  if (starCount > S.lastStars) {
    const sEl = $('stars');
    sEl.classList.remove('pulse');
    void sEl.offsetWidth;
    sEl.classList.add('pulse');
  }
  S.lastStars = starCount;

  const hpPct = Math.round(Math.max(0, S.hp)) + '%';
  if (hpPct !== hudCache.hp) { hudCache.hp = hpPct; $('hpb').style.width = hpPct; }
  const stPct = Math.round(Math.max(0, S.st)) + '%';
  if (stPct !== hudCache.st) { hudCache.st = stPct; $('stb').style.width = stPct; }

  // Rebuild HUD text at most ~10 Hz and only when the string actually changes
  if (nowMs < hudCache.nextInfoT) return;
  hudCache.nextInfoT = nowMs + 100;
  const deg = ((Math.round((-S.yaw * 180 / Math.PI)) % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const cDir = $('compDir'), cDeg = $('compDeg');
  if (cDir) cDir.textContent = dirs[Math.round(deg / 45) % 8];
  if (cDeg) cDeg.textContent = String(deg).padStart(3, '0') + '°';

  const hh = Math.floor(S.gtime), mm = Math.floor((S.gtime % 1) * 60);
  const cf = nearCafe();
  const nearVeh = !C.inCar && vehicles.find(v => d2(player.position, v.position) < 5);
  const nearFr = !C.inCar && friends.find(fr => d2(player.position, fr.m.position) < 3.4);
  const nextInfo =
    'HP ' + Math.max(0, S.hp | 0) +
    ' | STA ' + (S.st | 0) +
    ' | Chai ' + S.healItems + '/' + S.maxHeal + (S.immune > 0 ? ' IMMUNE' : '') +
    ' | Rs.' + S.money +
    ' | ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + '<br>' +
    'Outfit: ' + S.outfit + ' | Bag Lv.' + S.bagLv + '<br>' +
    (C.inCar ? (C.veh && C.veh.userData.name ? C.veh.userData.name + ' · ' : '') + 'Speed ' + Math.abs(C.v * 180 | 0) + ' km/h<br>' : '') +
    (S.hunter
      ? 'HUNTER: sab guards ko F se khatam karo (' + guards.filter(q => q.down == 0).length + ' bache) | Alert ' +
        Math.round(Math.min(1, Math.max(0, ...guards.map(q => q.alert))) * 100) + '%'
      : 'Objective: ' + (S.doc
          ? 'Canteen ke andar hari beam me file do - E'
          : 'Admin Tower ke andar Director office se peeli file uthao - E')) +
    (nearVeh ? '<br>[E] ' + (nearVeh.userData.name || 'Gaadi') + ' me baitho' : '') +
    (!C.inCar && !nearVeh && Math.hypot(player.position.x, player.position.z - 7.5) < 7.5 ? '<br>[E / G] ' + (gateState.open ? 'Close' : 'Open') + ' Black Gate' : '') +
    (nearFr ? '<br>[E] ' + nearFr.name + ' se baat karo' : '') +
    (S.pins.length ? '<br>PIN: ' + Math.round(Math.min(...S.pins.map(p => Math.hypot(p.x - player.position.x, p.z - player.position.z)))) + ' m' : '') +
    (cf ? '<br>[E] Order at ' + cf.name : '') +
    (S.boostT > 0 ? '<br>ENERGY BOOST' : '') +
    '<br>View: ' + (S.viewFPP ? 'FPP' : 'TPP') + ' (V)';
  if (nextInfo !== hudCache.info) {
    hudCache.info = nextInfo;
    $('info').innerHTML = nextInfo;
  }
}

export function drawMinimap() {
  ensureMiniBg();
  const scale = S.bigMap ? .3 : .8, px = player.position.x, pz = player.position.z;
  mini.save();
  mini.clearRect(0, 0, 170, 170);
  mini.beginPath();
  mini.arc(85, 85, 85, 0, 7);
  mini.clip();
  mini.fillStyle = '#7d8450';
  mini.fillRect(0, 0, 170, 170);
  // Single blit of the entire static campus map
  mini.drawImage(miniBg, 85 + (-MINI_R - px) * scale, 85 + (-MINI_R - pz) * scale, MINI_SPAN * scale, MINI_SPAN * scale);
  const dot = (x, z, c, rad = 3) => {
    mini.fillStyle = c;
    mini.beginPath();
    mini.arc(85 + (x - px) * scale, 85 + (z - pz) * scale, rad, 0, 7);
    mini.fill();
  };
  peds.forEach(p => dot(p.m.position.x, p.m.position.z, p.role === 'teacher' ? '#f59e0b' : '#fff', p.role === 'teacher' ? 2.2 : 1.5));
  friends.forEach(fr => dot(fr.m.position.x, fr.m.position.z, '#6ee7b7', 2.5));
  guards.forEach(g => dot(g.m.position.x, g.m.position.z, g.chase ? '#f00' : '#38f'));
  dot(guardPatrol.m.position.x, guardPatrol.m.position.z, Math.floor(performance.now() / 220) % 2 === 0 ? '#ef4444' : '#3b82f6', 4);
  lootItems.forEach(it => { if (it.m.visible) dot(it.m.position.x, it.m.position.z, it.kind === 'cloth' ? '#d966ff' : it.kind === 'bag' ? '#38bdf8' : '#fbbf24', 2); });
  if (!S.doc) dot(file.position.x, file.position.z, '#ff0', 4);
  else dot(beacon.position.x, beacon.position.z, '#0f6', 5);
  vehicles.forEach(v => dot(v.position.x, v.position.z, v.userData.bus ? '#facc15' : (v.userData.white ? '#f8fafc' : '#f55'), v.userData.bus ? 4 : 3.2));
  highwayTraffic.forEach(t => dot(t.m.position.x, t.m.position.z, t.isBus ? '#facc15' : '#cbd5e1', t.isBus ? 3.5 : 2.2));
  S.pins.forEach(p => {
    let dx = (p.x - px) * scale, dy = (p.z - pz) * scale;
    const dd = Math.hypot(dx, dy);
    if (dd > 76) { dx *= 76 / dd; dy *= 76 / dd; }
    mini.fillStyle = '#3fe0ff';
    mini.strokeStyle = '#05303c';
    mini.lineWidth = 1.5;
    mini.beginPath();
    mini.moveTo(85 + dx, 85 + dy - 6);
    mini.lineTo(85 + dx + 5, 85 + dy);
    mini.lineTo(85 + dx, 85 + dy + 6);
    mini.lineTo(85 + dx - 5, 85 + dy);
    mini.closePath();
    mini.fill();
    mini.stroke();
  });
  // Player directional arrow so the player can track facing direction
  mini.save();
  mini.translate(85, 85);
  mini.rotate(Math.atan2(Math.cos(player.rotation.y), Math.sin(player.rotation.y)));
  mini.fillStyle = '#fff';
  mini.strokeStyle = '#0b1a14';
  mini.lineWidth = 1.8;
  mini.beginPath();
  mini.moveTo(7, 0);
  mini.lineTo(-5, -5);
  mini.lineTo(-3, 0);
  mini.lineTo(-5, 5);
  mini.closePath();
  mini.fill();
  mini.stroke();
  mini.restore();
  mini.restore();
}
