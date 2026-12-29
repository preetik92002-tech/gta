// Notifications, Pause/Back menu, keyboard (WASD + Arrows) & mouse input, interact, and reset.
import { $ } from '../core/dom.js';
import { S } from '../core/state.js';
import { cam, r } from '../core/scene.js';
import { AU, auSetVol } from '../audio/audio.js';
import { cin, clearCinTimers, cancelSpeech, introKey } from '../intro/cinematic.js';
import { d2, toggleGate, gateState } from '../world/campus.js';
import { player, car, vehicles, C, file, beacon, guards, friends, greetFriend } from '../characters/entities.js';
import { setMode, takedown, melee, startHeal } from '../gameplay/gameplay.js';
import { nearCafe, openMenu, closeMenu, order } from './cafes.js';
import { toggleMap, syncPins } from './bigmap.js';
import { clock, resetTitleLit } from '../main.js';

// ---------- UI ----------
export function say(m,t=300){const e=$('msg');e.textContent=m;e.style.display='block';e.classList.remove('in');void e.offsetWidth;e.classList.add('in');S.msgT=t}
export function banner(t,col){const b=$('banner');b.textContent=t;b.style.color=col;b.style.display=t?'block':'none';b.classList.remove('in');void b.offsetWidth;if(t)b.classList.add('in')}

export function addWanted(n){S.wanted=Math.min(5,Math.max(S.wanted,0)+n);S.wantedT=600}

export function setPaused(p){
 if(S.introOn)return;
 S.paused=p!==undefined?!!p:!S.paused;
 $('pauseOv').style.display=S.paused?'flex':'none';
 $('pauseBtn').innerHTML=S.paused?'&#9654; RESUME':'&#10074;&#10074; PAUSE';
 if(S.paused){
  S.keys={};S.ads=false;
  if(document.pointerLockElement)try{document.exitPointerLock()}catch(e){}
  if(AU.ctx)auSetVol(0,.15);
  try{if('speechSynthesis' in window)speechSynthesis.pause()}catch(e){}
 }else{
  if(AU.ctx&&S.musicOn)auSetVol(S.prePauseVol,.2);
  try{if('speechSynthesis' in window&&speechSynthesis.paused)speechSynthesis.resume()}catch(e){}
  clock.getDelta();
 }}
export function backToMenu(){
 S.paused=false;S.keys={};S.ads=false;
 $('pauseOv').style.display='none';
 $('pauseBtn').innerHTML='&#10074;&#10074; PAUSE';
 if(document.pointerLockElement)try{document.exitPointerLock()}catch(e){}
 if(S.menuOpen)closeMenu();
 if(S.mapOpen)toggleMap(false);
 cin.token++;clearCinTimers();cancelSpeech();
 S.introOn=true;S.introPhase='wait';cin.shot=-1;cin.phase='idle';cin.camPos=null;cin.camLook=null;cin.snapCam=true;cin.lastNow=0;resetTitleLit();r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
 AU.energy=0;if(AU.ctx)auSetVol(S.musicOn?.22:0,.3);
 ['sub','card','flash','popWrap','lt','agent','wipe','cinProg','cinMeta'].forEach(id=>{const el=$(id);if(el)el.style.display=''});
 $('card').style.opacity=0;$('lt').classList.remove('on');$('agent').classList.remove('on');$('sub').innerHTML='';$('popWrap').innerHTML='';
 const pb=$('cinProgBar');if(pb)pb.style.transform='scaleX(0)';
 $('start').style.display='flex';
 $('msg').style.display='none';S.msgT=0;banner('');
 document.body.classList.remove('cin','shake');document.body.classList.add('pre');
 player.userData.force=null;player.rotation.y=0;{const li=player.userData.limbs;if(li&&li.armR){li.armR.rotation.x=0;if(li.elbR)li.elbR.rotation.x=0}}
 reset();say('',0);$('msg').style.display='none';S.msgT=0;
 cam.fov=50;cam.updateProjectionMatrix();clock.getDelta()}

// E key: open cafe menu, retry after win/lose, enter/exit car, or pick up/deliver mission file
export function interact() {
  if (S.state == 'play' && !C.inCar && !S.introOn) {
    const cf = nearCafe();
    if (cf) { openMenu(cf); return; }
  }
  if (S.state == 'win' || S.state == 'lose') { reset(); return; }
  if (C.inCar) {
    const veh = C.veh || car;
    C.inCar = false;
    player.visible = true;
    player.position.set(veh.position.x + Math.cos(C.h) * 2.5, 0, veh.position.z - Math.sin(C.h) * 2.5);
    C.v = 0;
    return;
  }
  const nearFr = friends.find(fr => d2(player.position, fr.m.position) < 3.4);
  if (nearFr && !nearCafe()) { greetFriend(nearFr, true); return; }
  if (!S.doc && !S.hunter && d2(player.position, file.position) < 4) {
    S.doc = true; file.visible = false; beacon.visible = true; addWanted(1);
    say('File mil gayi! Ab 75% attendance pakki — Canteen bhaago (hari beam, right side)!');
  } else if (S.doc && d2(player.position, beacon.position) < 10) {
    S.doc = false; S.state = 'win'; S.money += 500; beacon.visible = false; S.wanted = 0;
    banner('MISSION PASSED', '#ffd700');
    say('+Rs.500! Canteen wale bhaiya ne free chai aur 2 samosa diya. (E = replay)', 99999);
  } else {
    let nearVeh = null, bestD = 99;
    vehicles.forEach(v => { const dd = d2(player.position, v.position); if (dd < (v.userData.bus ? 7.5 : 5.5) && dd < bestD) { bestD = dd; nearVeh = v; } });
    if (nearVeh) {
      C.veh = nearVeh; C.h = nearVeh.rotation.y; C.v = 0; C.inCar = true;
      player.visible = !!(nearVeh.userData.white || nearVeh.userData.auto);
      say((nearVeh.userData.name || 'Gaadi') + ' me baith gaye! W/S chalao, A/D mod, Space brake.', 200);
    } else if (Math.hypot(player.position.x, player.position.z - 7.5) < 7.5) {
      const op = toggleGate();
      say(op ? 'Black Main Gate khul gaya!' : 'Black Main Gate band ho gaya!', 100);
    }
  }
}

export function triggerEmote(type) {
  if (S.introOn || S.state != 'play' || C.inCar) return;
  if (type === 'slap') { melee('slap'); S.emote = 'slap'; S.emoteT = 28; player.userData.emote = 'slap'; return; }
  S.emote = type; S.emoteT = 150; player.userData.emote = type;
  const nearFr = type === 'shake' && friends.find(fr => d2(player.position, fr.m.position) < 4.5);
  if (nearFr) greetFriend(nearFr, true);
}

// Reset run state (used on retry, mode toggle, and Back to Menu)
export function reset() {
  banner('');
  player.visible = true;
  C.inCar = false;
  C.veh = car;
  player.position.set(0, 0, 12);
  vehicles.forEach(v => { const h = v.userData.home; if (h) { v.position.set(h[0], 0, h[1]); v.rotation.y = h[2]; } });
  C.h = Math.PI; C.v = 0;
  S.emote = null; S.emoteT = 0; player.userData.emote = null;
  S.hp = 100; S.st = 100; S.doc = false; S.wanted = 0; S.state = 'play';
  file.visible = !S.hunter; beacon.visible = false;
  guards.forEach(g => {
    g.chase = false;
    g.m.position.set(g.pts[0][0], 0, g.pts[0][1]);
    g.m.rotation.x = 0;
    g.down = 0; g.alert = 0; g.hp = 60; g.stun = 0; g.flee = 0; g.atk = 0; g.swing = 0;
    if (g.dog) g.dog.visible = true;
  });
  S.kills = 0; S.healT = 0; S.immune = 0;
  say('Dobara try karo.');
}

export function initControls() {
  $('pauseBtn').onclick=e=>{e.stopPropagation();setPaused()};
  $('resumeBtn').onclick=e=>{e.stopPropagation();setPaused(false)};
  $('backBtn').onclick=e=>{e.stopPropagation();backToMenu()};
  $('pauseBackBtn').onclick=e=>{e.stopPropagation();backToMenu()};
  if($('helpBtn'))$('helpBtn').onclick=e=>{e.stopPropagation();$('help').classList.toggle('collapsed')};
  // Key input: supports both WASD and Arrow keys; P toggles Pause; Enter starts/skips intro
  addEventListener('keydown', e => {
    if (S.loading) return;
    S.keys[e.code] = true;
    if (/^Arrow(Up|Down|Left|Right)$/.test(e.code) || e.code == 'Space') e.preventDefault();
    if (S.menuOpen) {
      if (e.code == 'Escape' || e.code == 'KeyE') closeMenu();
      else if (/^Digit[1-9]$/.test(e.code)) order(+e.code.slice(5) - 1);
      e.preventDefault();
      return;
    }
    if (e.code == 'KeyP' && !S.introOn) { setPaused(); return; }
    if (S.paused) { if (e.code == 'Escape') setPaused(false); return; }
    if (e.code == 'Enter' || (e.code == 'Escape' && S.introPhase == 'play')) introKey();
    if (e.code == 'KeyM' && !S.introOn) toggleMap();
    if (e.code == 'Escape' && S.mapOpen) toggleMap(false);
    if (S.mapOpen && e.code == 'KeyC') { S.pins.length = 0; syncPins(); }
    if (!S.introOn && e.code == 'KeyV') {
      S.viewFPP = !S.viewFPP;
      S.pitch = S.viewFPP ? 0 : .35;
      say(S.viewFPP ? 'First person view' : 'Third person view', 90);
    }
    if (!S.introOn && e.code == 'KeyX') S.shoulder = -S.shoulder;
    if (!S.introOn && e.code == 'KeyT' && !S.hunter) {
      const P = [[10, 'Subah 10:00'], [13, 'Dopahar 1:00'], [17.5, 'Shaam 5:30'], [20, 'Raat 8:00'], [6.8, 'Savera 6:50']];
      const i = (P.findIndex(q => Math.abs(q[0] - S.gtime) < .6) + 1) % P.length;
      S.gtime = P[i][0];
      say('Time: ' + P[i][1], 80);
    }
    if (!S.introOn && e.code == 'KeyF') takedown();
    if (!S.introOn && e.code == 'KeyJ') melee('punch');
    if (!S.introOn && e.code == 'KeyK') triggerEmote('slap');
    if (!S.introOn && e.code == 'KeyL') melee('push');
    if (!S.introOn && e.code == 'Digit1') triggerEmote('wave');
    if (!S.introOn && e.code == 'Digit2') triggerEmote('clap');
    if (!S.introOn && e.code == 'Digit3') triggerEmote('dance');
    if (!S.introOn && e.code == 'Digit4') triggerEmote('shake');
    if (!S.introOn && e.code == 'KeyQ') startHeal();
    if (!S.introOn && e.code == 'KeyH') setMode(!S.hunter);
    if (!S.introOn && e.code == 'KeyG' && Math.hypot(player.position.x, player.position.z - 7.5) < 9) {
      const op = toggleGate();
      say(op ? 'Black Main Gate khul gaya!' : 'Black Main Gate band ho gaya!', 100);
    }
    if (e.code == 'KeyE' && !S.introOn) interact();
  });
  document.querySelectorAll('#emoteBar button').forEach(b => {
    b.onclick = e => { e.stopPropagation(); triggerEmote(b.dataset.em); };
  });
  addEventListener('keyup', e => S.keys[e.code] = false);
  r.domElement.addEventListener('click', () => {
    if (!S.introOn && !S.paused && !S.menuOpen && !S.mapOpen) r.domElement.requestPointerLock();
  });
  addEventListener('mousemove', e => {
    if (!document.pointerLockElement) return;
    S.yaw -= e.movementX * .003;
    const fp = S.viewFPP && !C.inCar, sens = S.ads ? .0018 : .003;
    S.yaw = S.yaw - e.movementX * (sens - .003);
    S.pitch = Math.max(fp ? -1.3 : -.2, Math.min(fp ? 1.3 : 1.2, S.pitch + e.movementY * sens));
  });
  addEventListener('mousedown', e => {
    if (e.button == 2) S.ads = true;
    if (e.button == 0 && document.pointerLockElement) melee('punch');
  });
  addEventListener('mouseup', e => { if (e.button == 2) S.ads = false; });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('wheel', e => { S.dist = Math.max(5, Math.min(30, S.dist + e.deltaY * .01)); });
  
  
}
