// Entry point: wires all modules together and runs the main requestAnimationFrame loop.
import * as THREE from 'three';
import { $ } from './core/dom.js';
import { S } from './core/state.js';
import { scene, cam, r, hemi, sun, sky, sunVec } from './core/scene.js';
import { sfx } from './audio/audio.js';
import { initVoice } from './audio/voice.js';
import { SHOTS, cin, cinFrame, initIntroUI } from './intro/cinematic.js';
import { inHall, inLight, sway, d2, blocked, LIM, camClip, floorHeightAt, stepGate, gateState, faceGates, stepFaceGates } from './world/campus.js';
import { animP, mvp } from './characters/person.js';
import { player, car, vehicles, C, file, beacon, guards, guardPatrol, stepGuardPatrol, peds, arrivingPeds, highwayTraffic, friends, greetFriend, rpt, stepDog, resolveCharCollisions, alertGuard } from './characters/entities.js';
import { tintGuard, seated, initModels, getLoadProgress } from './characters/loaders.js';
import { lamp, knife, pickups, lootItems, collectLoot, fxList, hurt, losBlocked, initGameplay } from './gameplay/gameplay.js';
import { cup, initCafes } from './ui/cafes.js';
import { pinMeshes, drawBigMap, initBigMap } from './ui/bigmap.js';
import { say, banner, addWanted, initControls } from './ui/controls.js';
import { grainStep, updateHud, drawMinimap } from './ui/hud.js';

export const clock = new THREE.Clock();
const dayCol = new THREE.Color(0x87ceeb);
const nightCol = new THREE.Color(0x0a1030);
const fogDay = new THREE.Color(0xbcd0e0);
const tmpV = new THREE.Vector3();

let titleLit = false;
export function resetTitleLit() { titleLit = false; }

// ---------- 15-second preloader: compiles shaders, bakes shadows & loads avatars so start/intro run silky smooth ----------
const LOAD_DUR = 15;
const LOAD_TIPS = [
  'Heating up samosas in AC Canteen (yesterday’s oil, today’s taste)...',
  'Checking ID cards at Main Gate... (forgot it in hostel again?)',
  'Attendance: 62%. Calculating medical certificate probability...',
  'Waking up Director sahab from his afternoon power nap...',
  'Bribing the lab assistant with Rs.20 wali cutting chai...',
  'Loading 28 students pretending to go to an 8 AM lecture...',
  'Placement cell update: "CTC 40 LPA* (*conditions apply)"...',
  'Warning: guard dogs bite harder than viva examiners!'
];
let loadStart = performance.now();
let loadWarmed = false;
function finishLoading() {
  if (!S.loading) return;
  S.loading = false;
  const el = $('loader');
  if (el) {
    el.classList.add('done');
    setTimeout(() => { el.style.display = 'none'; }, 700);
  }
  document.body.classList.remove('loading');
}
const ldSkipBtn = $('ldSkip');
if (ldSkipBtn) ldSkipBtn.onclick = finishLoading;

function stepLoader() {
  const elapsed = (performance.now() - loadStart) / 1000;
  const prog = Math.min(1, elapsed / LOAD_DUR);
  const lp = getLoadProgress();
  const bar = $('ldBar'), pct = $('ldPct'), sec = $('ldSec'), status = $('ldStatus'), tip = $('ldTip');
  if (bar) bar.style.transform = 'scaleX(' + prog.toFixed(4) + ')';
  if (pct) pct.textContent = Math.round(prog * 100) + '%';
  if (sec) sec.textContent = Math.max(0, Math.ceil(LOAD_DUR - elapsed)) + 's';
  if (status) {
    if (lp.done) status.textContent = 'All avatars ready! Finalizing intro & lighting...';
    else if (lp.total > 0) status.textContent = 'Loading human avatars (' + lp.loaded + '/' + lp.total + ')...';
    else status.textContent = 'Compiling shaders & preparing campus...';
  }
  if (tip) tip.textContent = LOAD_TIPS[Math.floor(elapsed / 2.2) % LOAD_TIPS.length];

  // Warm up scene lighting, shadows, and WebGL shaders during the loader so frame 1 is instant
  if (!titleLit) {
    titleLit = true;
    const a = (S.gtime - 6) / 12 * Math.PI, dayness = Math.max(0, Math.sin(a));
    sunVec.set(Math.cos(a) * 0.8, Math.sin(a), 0.35).normalize();
    sky.material.uniforms.sunPosition.value.copy(sunVec);
    sun.target.position.set(0, 0, -50);
    sun.position.set(sunVec.x * 160, Math.max(0.2, sunVec.y) * 160, -50 + sunVec.z * 160);
    const lit = Math.max(dayness, 0.34);
    sun.intensity = 0.45 + lit * 2.2;
    sun.color.setHSL(dayness > 0.18 ? 0.09 : 0.6, dayness > 0.18 ? 0.55 * (1 - dayness) + 0.05 : 0.45, 0.82 + 0.1 * lit);
    hemi.intensity = 0.3 + lit * 0.75;
    scene.fog.color.copy(nightCol).lerp(fogDay, Math.max(dayness, 0.45));
    r.toneMappingExposure = 0.75 + lit * 0.35;
    r.shadowMap.needsUpdate = true;
  }
  if (!loadWarmed && elapsed > 0.4) {
    loadWarmed = true;
    cinFrame();
    try { r.compile(scene, cam); } catch (e) {}
    r.render(scene, cam);
  }
  if (elapsed >= LOAD_DUR) finishLoading();
}

function stepPed(p,k,mult){if(p.down>0){if(--p.down==0){p.m.rotation.x=0;p.m.position.y=0}return}
 if(p.shoutT>0){p.shoutT-=k;p.m.rotation.y=Math.atan2(player.position.x-p.m.position.x,player.position.z-p.m.position.z);return}
 const dx=p.tx-p.m.position.x,dz=p.tz-p.m.position.z;if(Math.hypot(dx,dz)<1){const[x,z]=rpt();p.tx=x;p.tz=z}
 else{const an=Math.atan2(dx,dz);mvp(p.m,Math.sin(an)*.04*k*mult,Math.cos(an)*.04*k*mult);p.m.rotation.y=an}
 if(C.inCar&&Math.abs(C.v)>.1&&d2(p.m.position,car.position)<8){const an=Math.atan2(p.m.position.x-car.position.x,p.m.position.z-car.position.z);mvp(p.m,Math.sin(an)*.15*k,Math.cos(an)*.15*k)}}
function patrolG(g,k){const p=g.m.position,t=g.pts[g.i],an=Math.atan2(t[0]-p.x,t[1]-p.z);p.x+=Math.sin(an)*.07*k;p.z+=Math.cos(an)*.07*k;g.m.rotation.y=an;if(Math.hypot(t[0]-p.x,t[1]-p.z)<1)g.i=(g.i+1)%g.pts.length}
function hit(p){if(p.down==0){p.down=300;p.m.rotation.x=-1.4;p.m.position.y=.3}}
function loop(){requestAnimationFrame(loop);const k=Math.min(clock.getDelta(),.05)*60;
 if(S.loading){stepLoader();return}
 if(S.paused)return;
 // Ultra-light title screen: compute lighting/shadows once, then gently orbit at ~30 fps
 if(S.introOn&&S.introPhase=='wait'){
  if(!titleLit){
   titleLit=true;
   const a=(S.gtime-6)/12*Math.PI,dayness=Math.max(0,Math.sin(a));
   sunVec.set(Math.cos(a)*.8,Math.sin(a),.35).normalize();
   sky.material.uniforms.sunPosition.value.copy(sunVec);
   sun.target.position.set(0,0,-50);
   sun.position.set(sunVec.x*160,Math.max(.2,sunVec.y)*160,-50+sunVec.z*160);
   const lit=Math.max(dayness,.34);
   sun.intensity=.45+lit*2.2;
   sun.color.setHSL(dayness>.18?.09:.6,dayness>.18?.55*(1-dayness)+.05:.45,.82+.1*lit);
   hemi.intensity=.3+lit*.75;
   scene.fog.color.copy(nightCol).lerp(fogDay,Math.max(dayness,.45));
   r.toneMappingExposure=.75+lit*.35;
   r.shadowMap.needsUpdate=true;
  }
  cinFrame();
  if((S.frameN++&1)==0)r.render(scene,cam);
  return}
 if(S.introOn&&S.introPhase=='play'){peds.forEach(p=>stepPed(p,k,SHOTS[Math.max(0,cin.shot)].run?2.2:1.2));guards.forEach(g=>patrolG(g,k))}
 if(!S.introOn&&!S.hunter&&S.autoTime)S.gtime=(S.gtime+k/60/150)%24;const a=(S.gtime-6)/12*Math.PI;const dayness=Math.max(0,Math.sin(a));
 sunVec.set(Math.cos(a)*.8,Math.sin(a),.35).normalize();sky.material.uniforms.sunPosition.value.copy(sunVec);
 if(S.introOn){cam.getWorldDirection(tmpV);const tx=cam.position.x+tmpV.x*45,tz=cam.position.z+tmpV.z*45;sun.target.position.x+=(tx-sun.target.position.x)*.12;sun.target.position.z+=(tz-sun.target.position.z)*.12}else sun.target.position.set(player.position.x,0,player.position.z);
 {const ey=Math.max(.2,sunVec.y);sun.position.set(sun.target.position.x+sunVec.x*160,ey*160,sun.target.position.z+sunVec.z*160)}
 const lit=S.hunter?dayness:Math.max(dayness,.34);sun.intensity=.45+lit*2.2;sun.color.setHSL(dayness>.18?.09:.6,dayness>.18?.55*(1-dayness)+.05:.45,.82+.1*lit);hemi.intensity=.3+lit*.75;
 scene.fog.color.copy(nightCol).lerp(fogDay,S.hunter?dayness:Math.max(dayness,.45));r.toneMappingExposure=S.hunter?.5+dayness*.35:.75+lit*.35;
 if(!S.introOn&&S.state=='play'&&!S.menuOpen){
  if(C.inCar){
   const veh=C.veh||car,maxSp=veh.userData.white?.42:.55,rad=(veh.userData.white||veh.userData.auto)?1.15:1.65;
   const acc=((S.keys.KeyW||S.keys.ArrowUp)?1:0)-((S.keys.KeyS||S.keys.ArrowDown)?1:0);C.v+=acc*.012*k;C.v*=S.keys.Space?.94:.99;C.v=Math.max(-.25,Math.min(maxSp,C.v));
   const steer=(((S.keys.KeyA||S.keys.ArrowLeft)?1:0)-((S.keys.KeyD||S.keys.ArrowRight)?1:0))*.035*Math.min(1,Math.abs(C.v)*3)*Math.sign(C.v||1);C.h+=steer*k;
   const nx=veh.position.x+Math.sin(C.h)*C.v*k,nz=veh.position.z+Math.cos(C.h)*C.v*k;
   if(blocked(nx,nz,rad)&&!blocked(veh.position.x,veh.position.z,rad)){if(Math.abs(C.v)>.2)S.hp-=Math.abs(C.v)*8;C.v*=-.3}else{veh.position.x=Math.max(-LIM,Math.min(LIM,nx));veh.position.z=Math.max(-LIM,Math.min(LIM,nz))}
   veh.rotation.y=C.h;
   if(veh.userData.white||veh.userData.auto){player.visible=true;player.position.set(veh.position.x,.35,veh.position.z);player.rotation.y=C.h}
   else{player.visible=false;player.position.set(veh.position.x,0,veh.position.z)}
   const ty=C.h+Math.PI;const dy=((ty-S.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;S.yaw+=dy*.04*k;
   peds.forEach(p=>{if(p.down==0&&Math.abs(C.v)>.12&&d2(p.m.position,veh.position)<2.2){hit(p);addWanted(1);say('Arre! Bechare ko mat uda, bhai!',120)}});
   guards.forEach(g=>{if(g.down==0&&Math.abs(C.v)>.12&&d2(g.m.position,veh.position)<2.4){hit(g);g.chase=false;addWanted(2)}});
  }else{
   let f=((S.keys.KeyW||S.keys.ArrowUp)?1:0)-((S.keys.KeyS||S.keys.ArrowDown)?1:0),s=((S.keys.KeyD||S.keys.ArrowRight)?1:0)-((S.keys.KeyA||S.keys.ArrowLeft)?1:0);
   const run=(S.keys.ShiftLeft||S.keys.ShiftRight)&&S.st>0&&(f||s);const sp=(run?.18:.1)*k*(S.healT>0?.4:1)*(S.boostT>0?1.25:1);
   if(run)S.st-=.6*k*(S.boostT>0?.3:1);else S.st=Math.min(100,S.st+.4*k);
   if(f||s){const l=Math.hypot(f,s);f/=l;s/=l;const dx=(-Math.sin(S.yaw)*f+Math.cos(S.yaw)*s)*sp,dz=(-Math.cos(S.yaw)*f-Math.sin(S.yaw)*s)*sp;mvp(player,dx,dz);if(!(S.viewFPP||S.ads))player.rotation.y=Math.atan2(dx,dz)}
   if(S.viewFPP||S.ads)player.rotation.y=S.yaw+Math.PI;
   const gy=floorHeightAt(player.position.x,player.position.z,player.position.y);
   if(S.keys.Space&&player.position.y<=gy+.04)S.vy=.25;S.vy-=.012*k;player.position.y=Math.max(gy,player.position.y+S.vy*k);if(player.position.y<=gy+.001)S.vy=0;
  }
  peds.forEach(p=>stepPed(p,k,1));
  arrivingPeds.forEach((ap,idx)=>{
   const p=ap.m.position;
   if(!gateState.open&&p.z>6.5&&p.z<9.2)return;
   if(ap.scanT>0){ap.scanT-=k;ap.m.rotation.y=Math.PI;return}
   const pts=[[ap.side*4.5,5.5],[ap.lane,2.6],[ap.lane,-48]];
   const[tx,tz]=pts[ap.wp];
   const dx=tx-p.x,dz=tz-p.z,dd=Math.hypot(dx,dz);
   if(dd<1.1){
    if(ap.wp===1)ap.scanT=42;
    if(ap.wp<2)ap.wp++;
    else{p.set(ap.side*(3.2+(idx%3)*1.2),0,12+idx*1.6);ap.wp=0}
   }else{const an=Math.atan2(dx,dz);mvp(ap.m,Math.sin(an)*.048*k,Math.cos(an)*.048*k);ap.m.rotation.y=an}
  });
  if(!C.inCar){resolveCharCollisions();friends.forEach(fr=>{if(d2(fr.m.position,player.position)<4.5)greetFriend(fr,false)})}
  guards.forEach(g=>{const p=g.m.position;if(g.down>0){if(--g.down==0){g.m.rotation.x=0;p.y=0;g.hp=60;if(g.dog)g.dog.visible=true}return}
   const d=d2(p,player.position);
   if(g.stun>0){g.stun-=k;g.swing=0;g.m.rotation.x=-.35;return}g.m.rotation.x=0;
   if(g.shoutT>0&&!g.chase){g.shoutT-=k;g.m.rotation.y=Math.atan2(player.position.x-p.x,player.position.z-p.z);return}
   if(g.hp<18&&g.chase&&g.flee<=0){g.flee=320;g.chase=false;say('Guard bhaag gaya!',90)}
   if(g.flee>0){g.flee-=k;const fa=Math.atan2(p.x-player.position.x,p.z-player.position.z);mvp(g.m,Math.sin(fa)*.15*k,Math.cos(fa)*.15*k);g.m.rotation.y=fa;tintGuard(g.m,false);if(g.flee<=0){g.hp=45;g.chase=true}return}
   if(S.hunter&&!g.chase){const dx=player.position.x-p.x,dz=player.position.z-p.z,fx=Math.sin(g.m.rotation.y),fz=Math.cos(g.m.rotation.y),seen=d<16&&(dx*fx+dz*fz)/Math.max(d,.001)>Math.cos(.575)&&!losBlocked(p.x,p.z,player.position.x,player.position.z);
    g.alert=Math.max(0,Math.min(1.2,g.alert+(seen?.025*k*(1+(16-d)/8):-.012*k)));if(g.alert>=1){g.chase=true;addWanted(1);alertGuard()}}
   g.cone.material.color.setHex(g.chase?0xff2a2a:(g.alert>.05?0xff9a2a:0xffe14a));
   if(!g.chase&&!S.hunter&&((S.doc&&d<25)||(S.wanted>0&&d<70))){g.chase=true;alertGuard()}if(g.chase&&d>90&&S.wanted==0)g.chase=false;
   if(g.chase&&S.doc&&d<25)addWanted(0.04*k);
   tintGuard(g.m,g.chase);
   if(g.chase){const an=Math.atan2(player.position.x-p.x,player.position.z-p.z);const sp2=(.1+S.wanted*.02)*k;mvp(g.m,Math.sin(an)*sp2,Math.cos(an)*sp2);g.m.rotation.y=an;g.atk-=k;if(d<2&&!C.inCar&&g.atk<=0&&g.swing<=0){g.swing=18;g.hitDone=false;g.atk=70;sfx('whoosh')}if(d<2.8&&C.inCar)S.hp-=.15*k}
   else if(g.waitT>0){g.waitT-=k}
   else{const t=g.pts[g.i],an=Math.atan2(t[0]-p.x,t[1]-p.z);p.x+=Math.sin(an)*.07*k;p.z+=Math.cos(an)*.07*k;g.m.rotation.y=an;if(Math.hypot(t[0]-p.x,t[1]-p.z)<1){g.i=(g.i+1)%g.pts.length;g.waitT=45+Math.random()*50}}});
  if(S.wanted>0&&!guards.some(g=>g.chase&&g.down==0&&d2(g.m.position,player.position)<60)){if(--S.wantedT<=0){S.wanted=Math.max(0,S.wanted-.01*k)}}
  if(S.hp<=0){S.state='lose';C.inCar=false;player.visible=true;banner('WASTED','#ff3333');say('Attendance short ho gayi. E = retry',99999)}
 }
 stepGate(k);
 stepGuardPatrol(k);
 stepFaceGates(k,player.position.x,player.position.z,S.wanted,arrivingPeds);
 highwayTraffic.forEach(t=>{
  t.m.position.x+=t.dir*t.sp*k;
  if(t.dir===1&&t.m.position.x>245)t.m.position.x=-245;
  if(t.dir===-1&&t.m.position.x<-245)t.m.position.x=245;
  if(!S.introOn&&S.state==='play'&&!C.inCar&&d2(t.m.position,player.position)<(t.isBus?3.2:2.2)){
   hurt(12);mvp(player,0,t.dir===1?2.5:-2.5);say('Arre! Highway dekh ke cross kar bhai!',100);
  }
 });
 {const tw=performance.now()/1000;for(const s of sway){s.m.rotation.z=Math.sin(tw*1.1+s.ph)*s.a;s.m.rotation.x=Math.cos(tw*.9+s.ph)*s.a*.7}}
 scene.fog.near=S.hunter?8:90;scene.fog.far=S.hunter?70:520;S.indoor=inHall(player.position.x,player.position.z);if(S.indoor)hemi.intensity*=.45;inLight.intensity=S.indoor?10:0;inLight.position.set(player.position.x,3,player.position.z);lamp.intensity=S.hunter?70:0;lamp.position.set(player.position.x,3.5,player.position.z);knife.visible=S.hunter;cup.visible=S.eatT>0;if(S.eatT>0)cup.position.y=1.0+Math.sin((1-S.eatT/150)*Math.PI)*.55;
 guards.forEach(q=>{q.cone.visible=S.hunter&&q.down==0&&!S.introOn;q.cone.position.set(q.m.position.x,.2,q.m.position.z);q.cone.rotation.y=q.m.rotation.y});
 if(S.boostT>0)S.boostT-=k;if(S.eatT>0)S.eatT-=k;if(S.atkCD>0)S.atkCD-=k;if(S.immune>0)S.immune-=k;if(S.shakeT>0)S.shakeT-=k;
 if(S.healT>0&&S.state=='play'){S.healT-=k;if(S.healT<=0){S.hp=Math.min(100,S.hp+40);S.healItems--;S.immune=240;sfx('stinger');say('Chai peeke fresh! 4 second immunity.',150)}}
 $('healWrap').style.display=S.healT>0?'block':'none';$('healBar').style.width=S.healT>0?((1-S.healT/120)*100)+'%':'0';
 if(S.emoteT>0){S.emoteT-=k;if(S.emoteT<=0){S.emote=null;player.userData.emote=null}}
 pickups.forEach(pk=>{if(!pk.m.visible){if((pk.t-=k)<=0)pk.m.visible=true;return}pk.m.rotation.y+=.04*k;pk.m.position.y=.8+Math.sin(performance.now()/300)*.15;if(!S.introOn&&S.healItems<S.maxHeal&&d2(pk.m.position,player.position)<1.6){S.healItems++;pk.m.visible=false;pk.t=2400;sfx('pop');say('Chai-bandage mila! Q se use karo.',100)}});
 lootItems.forEach(it=>{if(!it.m.visible){if((it.t-=k)<=0)it.m.visible=true;return}it.m.rotation.y+=.035*k;it.m.position.y=it.baseY+Math.sin(performance.now()/280)*.12;if(!S.introOn&&S.state=='play'&&!C.inCar&&d2(it.m.position,player.position)<1.65&&Math.abs(player.position.y-(it.y||0))<1.8)collectLoot(it)});
 for(let i=fxList.length-1;i>=0;i--){const m=fxList[i];m.userData.life-=k;m.scale.setScalar(1+(14-m.userData.life)*.35);m.material.opacity=Math.max(0,m.userData.life/14);m.quaternion.copy(cam.quaternion);if(m.userData.life<=0){scene.remove(m);fxList.splice(i,1)}}
 animP(player,k);
 friends.forEach(fr=>animP(fr.m,k));
 {const G=player.userData.glb;if(S.punchAnim>0){S.punchAnim-=k;const s=Math.sin((1-Math.max(0,S.punchAnim)/18)*Math.PI);if(G){G.holder.position.z=s*.5;G.holder.rotation.x=s*.35}}else if(G){G.holder.position.z=0;G.holder.rotation.x=0}
  if(G)G.mats.forEach(m=>{if(m.emissive)m.emissive.setHex(S.immune>0?0x1f4fff:0)})}
 peds.forEach(p=>animP(p.m,k));arrivingPeds.forEach(ap=>animP(ap.m,k));guards.forEach(q=>{animP(q.m,k);if(q.dog)stepDog(q,k);
  // guard punch: wind-up, lunge, hit lands at the middle of the swing
  if(q.swing>0){q.swing-=k;const s=Math.sin((1-Math.max(0,q.swing)/18)*Math.PI),G=q.m.userData.glb,L=q.m.userData.limbs;
   if(!q.hitDone&&q.swing<9){q.hitDone=true;if(d2(q.m.position,player.position)<2.5&&!C.inCar&&q.down==0)hurt(8)}
   if(G){G.holder.position.z=s*.55;G.holder.rotation.x=s*.4}else if(L){L.armR.rotation.x=-2.2*s;L.rig.rotation.x=.25*s}}
  else{const G=q.m.userData.glb;if(G){G.holder.position.z=0;G.holder.rotation.x=0}}});
 file.rotation.y+=.03;seated.forEach(s=>{const dd=Math.hypot(s.x-player.position.x,s.z-player.position.z);s.g.visible=dd<90;if(dd<55)s.mixer.update(k/60)});pinMeshes.forEach(m=>m.userData.dia.rotation.y+=.04*k);if(S.mapOpen)drawBigMap();
 if(S.introOn)cinFrame();else{
 // PUBG-style views: V = first/third person, hold right mouse = aim-down-sights zoom, X = swap shoulder
 const fpp=S.viewFPP&&!C.inCar&&S.state=='play';
 cam.fov+=((fpp?(S.ads?38:75):(S.ads?44:60))-cam.fov)*.18;cam.updateProjectionMatrix();
 $('xh').style.display=(fpp||(S.ads&&!C.inCar))?'block':'none';
 if(fpp){player.visible=false;const hy=player.position.y+1.62,cx=player.position.x-Math.sin(S.yaw)*.12,cz=player.position.z-Math.cos(S.yaw)*.12;
  cam.position.set(cx,hy,cz);cam.lookAt(cx-Math.sin(S.yaw)*Math.cos(S.pitch),hy-Math.sin(S.pitch),cz-Math.cos(S.yaw)*Math.cos(S.pitch))}
 else{if(!C.inCar)player.visible=true;
  const tp=C.inCar?(C.veh||car).position:player.position,dd=S.dist*(S.ads&&!C.inCar?.55:1),off=C.inCar||S.hunter?0:S.shoulder*(S.ads?1.1:.9),rx=Math.cos(S.yaw)*off,rz=-Math.sin(S.yaw)*off;
  const ox=Math.sin(S.yaw)*Math.cos(S.pitch)*dd,oz=Math.cos(S.yaw)*Math.cos(S.pitch)*dd,cf=camClip(tp.x+rx,tp.z+rz,tp.x+rx+ox,tp.z+rz+oz),cy0=(C.inCar?0:player.position.y)+2;let cyy=cy0+Math.sin(S.pitch)*dd*cf;if(S.indoor)cyy=Math.min(cyy,player.position.y+3.2);
  const skx=S.shakeT>0?(Math.random()-.5)*.35:0,sky2=S.shakeT>0?(Math.random()-.5)*.25:0;cam.position.set(tp.x+rx+ox*cf+skx,cyy+sky2,tp.z+rz+oz*cf+skx);
  cam.lookAt(tp.x+rx,(C.inCar?1:player.position.y+1.5),tp.z+rz)}}
 if (S.msgT > 0 && --S.msgT == 0) $('msg').style.display = 'none';
 // GPU-only film grain flip + skip hidden HUD/minimap during intro + cached HUD/minimap in gameplay
 if ((S.frameN++ % (S.introOn ? 8 : 4)) == 0) grainStep();
 if (!S.introOn) {
   updateHud(performance.now());
   if ((S.frameN & 1) == 0) drawMinimap();
 }
 r.render(scene, cam);
}



// Bootstrap attachments, UI handlers, voices, and async 3D avatar loaders
initGameplay();
initCafes();
initVoice();
initIntroUI();
initBigMap();
initControls();
initModels();
faceGates.forEach(fg=>{
 fg.onScan=isAlert=>{
  sfx(isAlert?'whistle':'pop');
  const el=$('faceScan');
  if(el){
   el.classList.toggle('alert',isAlert);
   el.innerHTML=isAlert?'<b>FACE ID: WANTED!</b><small>GUARD ALERTED</small>':'<b>FACE ID VERIFIED ✓</b><small>'+(S.playerKind==='michelle'?'CHINKI':'CHINTU')+' • 62% ATT.</small>';
   el.style.display='flex';
   clearTimeout(el._t);el._t=setTimeout(()=>{el.style.display='none'},2200);
  }
 };
});

// Start game loop
loop();
