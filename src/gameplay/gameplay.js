// Hunter Assassin stealth mode, silent takedowns, close combat, healing, and pickups.
import * as THREE from 'three';
import { S } from '../core/state.js';
import { scene, cam, r, hemi, sun, sky } from '../core/scene.js';
import { sfx } from '../audio/audio.js';
import { d2, blocked, inLight } from '../world/campus.js';
import { STD, mvp } from '../characters/person.js';
import { player, car, C, guards, peds, file } from '../characters/entities.js';
import { seated } from '../characters/loaders.js';
import { say, banner, addWanted, reset } from '../ui/controls.js';

// ---------- HUNTER ASSASSIN mode: night, top-down camera, guards with vision cones, silent takedowns ----------

export function makeCone(R=16,A=1.15){const seg=16,pos=[0,0,0],idx=[];for(let i=0;i<=seg;i++){const f=-A/2+A*i/seg;pos.push(Math.sin(f)*R,0,Math.cos(f)*R);if(i>0)idx.push(0,i,i+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide}));m.renderOrder=3;m.visible=false;scene.add(m);return m}
export function losBlocked(x1,z1,x2,z2){const d=Math.hypot(x2-x1,z2-z1),n=Math.ceil(d/.35);for(let i=1;i<n;i++){const t=i/n;if(blocked(x1+(x2-x1)*t,z1+(z2-z1)*t,0))return true}return false}
export const lamp=new THREE.PointLight(0xcfe8ff,0,34,2);scene.add(lamp);
export const knife=new THREE.Mesh(new THREE.BoxGeometry(.03,.03,.34),STD(0xcfd6dd,.2,.9));knife.position.set(.28,.95,.4);knife.visible=false;
export function initGameplay(){
 player.add(knife);
 window.__G={setT:h=>{S.gtime=h},get seated(){return seated.length},sun,hemi,r,scene,sky,inLight,player,cam,guards,file,tp:(x,z)=>player.position.set(x,0,z),face:a=>{S.yaw=a},info:()=>({indoor:S.indoor,state:S.state,hp:S.hp,x:player.position.x,z:player.position.z,doc:S.doc})};
}
export function setMode(h){S.hunter=h;reset();if(h){S.gtime=23;S.pitch=1.15;S.dist=24;S.viewFPP=false}else{S.gtime=10;S.pitch=.35;S.dist=10}
 say(h?'HUNTER MODE: chupke se guards ko khatam karo. Paas jao aur F dabao. Peeli cone me aaye to alert!':'Open world mode',420)}
export function takedown(){if(S.state!='play'||C.inCar)return;let best=null,bd=2.6;guards.forEach(q=>{if(q.down==0){const dd=d2(q.m.position,player.position);if(dd<bd){bd=dd;best=q}}});if(!best)return;
 best.down=99999999;best.chase=false;best.alert=0;best.m.rotation.x=-1.4;best.m.position.y=.3;if(best.dog)best.dog.visible=false;sfx('thump');S.kills++;
 if(S.hunter&&guards.every(q=>q.down>0)){S.state='win';S.money+=1000;banner('ALL TARGETS ELIMINATED','#ff4655');say('+Rs.1000. Clean sweep. (E = replay)',99999)}
 else say('Takedown! '+guards.filter(q=>q.down==0).length+' guards bache',120)}
// ---------- close combat (punch / slap / push), chai-bandage healing with PUBG-style cast time and short immunity ----------

export const MOVES={punch:{reach:2.5,dmg:14,stun:26,kb:.9,cd:28},slap:{reach:2.1,dmg:7,stun:60,kb:.35,cd:22},push:{reach:2.7,dmg:0,stun:55,kb:3.4,cd:55}};
export const fxList=[];
function impactFx(x,y,z){const m=new THREE.Mesh(new THREE.RingGeometry(.15,.3,20),new THREE.MeshBasicMaterial({color:0xfff2a0,transparent:true,depthTest:false,side:THREE.DoubleSide}));m.position.set(x,y,z);m.renderOrder=9;m.userData.life=14;scene.add(m);fxList.push(m)}
export function hurt(n){if(S.immune>0||S.state!='play')return;S.hp-=n;S.shakeT=14;S.healT=0;sfx('thump');document.body.classList.add('hurt');setTimeout(()=>document.body.classList.remove('hurt'),260)}
export function startHeal(){if(S.introOn||S.state!='play'||C.inCar||S.healT>0)return;if(S.healItems<=0){say('Chai-bandage khatam! Campus me hare dabbe ya Cafe 2004 dhundo.',100);return}if(S.hp>=100){say('HP full hai, faltu chai waste mat kar!',65);return}S.healT=120;say('Adrak wali chai-bandage laga rahe ho... (2 sec)',100)}
export function melee(kind){if(S.introOn||S.state!='play'||C.inCar||S.atkCD>0)return;S.healT=0;const M=MOVES[kind];S.atkCD=M.cd;S.punchAnim=18;let best=null,bd=M.reach;
 guards.forEach(q=>{if(q.down==0){const dd=d2(q.m.position,player.position);if(dd<bd){bd=dd;best=q}}});
 sfx(best?(kind=='slap'?'pop':'thump'):'whoosh');if(!best)return;
 const dx=best.m.position.x-player.position.x,dz=best.m.position.z-player.position.z,dl=Math.max(.001,Math.hypot(dx,dz));player.rotation.y=Math.atan2(dx,dz);
 best.hp-=M.dmg;best.stun=M.stun;if(best.flee<=0)best.chase=true;mvp(best.m,dx/dl*M.kb,dz/dl*M.kb);impactFx(best.m.position.x,1.3,best.m.position.z);S.shakeT=10;addWanted(.4);
 if(kind=='push')say('Dhakka! Social distancing please!',45);
 if(kind=='slap')say('Chataak! Semester yaad aa gaya!',45);
 if(best.hp<=0){best.down=S.hunter?99999999:1800;best.chase=false;best.flee=0;best.m.rotation.x=-1.4;best.m.position.y=.3;if(best.dog)best.dog.visible=false;S.kills++;say('Guard KO! Chashma ud gaya!',95);
  if(S.hunter&&guards.every(q=>q.down>0)){S.state='win';S.money+=1000;banner('ALL TARGETS ELIMINATED','#ff4655');say('+Rs.1000. Clean sweep. (E = replay)',99999)}}}
export const pickups=[[-40,-30],[40,-30],[-100,-30],[110,-22],[0,-62],[-30,10],[30,10]].map(([x,z])=>{const g=new THREE.Group();
 g.add(new THREE.Mesh(new THREE.BoxGeometry(.6,.6,.6),new THREE.MeshStandardMaterial({color:0x1fa04a,emissive:0x0b4a1f,roughness:.5})),new THREE.Mesh(new THREE.BoxGeometry(.5,.14,.62),new THREE.MeshBasicMaterial({color:0xffffff})),new THREE.Mesh(new THREE.BoxGeometry(.14,.5,.62),new THREE.MeshBasicMaterial({color:0xffffff})));
 g.position.set(x,.8,z);scene.add(g);return{m:g,t:0}});

// ---------- PUBG-style ground loot: Clothes, Bags, and Food/Drinks ----------
const LOOT_DEFS=[
 {kind:'cloth',name:'Black Hoodie',x:-18,z:2,col:0x1e222b,beam:0xd966ff},
 {kind:'cloth',name:'Campus Varsity Jacket',x:18,z:-24,col:0x1c4a35,beam:0xd966ff},
 {kind:'cloth',name:'Desi Kurta',x:-85,z:-22,col:0xf4a261,beam:0xd966ff},
 {kind:'cloth',name:'Lab Coat',x:55,z:-56,col:0xf8f9fa,beam:0xd966ff},
 {kind:'bag',name:'Backpack Lv.1',lv:1,max:6,x:-24,z:-12,col:0x3b82f6,beam:0x38bdf8},
 {kind:'bag',name:'Backpack Lv.2',lv:2,max:8,x:72,z:-34,col:0x0284c7,beam:0x38bdf8},
 {kind:'bag',name:'Backpack Lv.3',lv:3,max:10,x:0,z:-108,y:3.9,col:0x1e3a8a,beam:0x38bdf8},
 {kind:'food',name:'Energy Drink',hp:15,st:40,boost:1200,x:8,z:-16,col:0x38bdf8,beam:0xfbbf24},
 {kind:'food',name:'Painkiller',hp:35,st:15,boost:600,x:-52,z:-52,col:0xf59e0b,beam:0xfbbf24},
 {kind:'food',name:'Maggi Box',hp:30,st:20,boost:0,x:115,z:-18,col:0xfacc15,beam:0xfbbf24},
 {kind:'food',name:'Samosa Pack',hp:20,st:10,money:20,x:-145,z:-52,col:0xea580c,beam:0xfbbf24}
];
export const lootItems=LOOT_DEFS.map(d=>{
 const g=new THREE.Group();
 const box=new THREE.Mesh(d.kind==='bag'?new THREE.BoxGeometry(.55,.65,.35):d.kind==='cloth'?new THREE.BoxGeometry(.68,.24,.55):new THREE.CylinderGeometry(.18,.18,.48,10),
  new THREE.MeshStandardMaterial({color:d.col,emissive:d.col,emissiveIntensity:.25,roughness:.45}));
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.06,.22,2.6,8,1,true),new THREE.MeshBasicMaterial({color:d.beam,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide}));
 beam.position.y=1.1;g.add(box,beam);
 g.position.set(d.x,(d.y||0)+.45,d.z);scene.add(g);
 return{...d,m:g,t:0,baseY:(d.y||0)+.45};
});
let wearJacket=null,wearBag=null;
function attachGear(kind,col,lv=1){
 const G=player.userData.glb,host=(G&&G.bones&&G.bones.spine)||player.userData.limbs.rig;
 if(!host)return;
 const isGlb=!!(G&&G.bones&&G.bones.spine);
 if(kind==='cloth'){
  if(wearJacket&&wearJacket.parent)wearJacket.parent.remove(wearJacket);
  const j=new THREE.Group(),jm=new THREE.MeshStandardMaterial({color:col,roughness:.65});
  const torso=new THREE.Mesh(new THREE.BoxGeometry(.44,.48,.27),jm);torso.castShadow=true;j.add(torso);
  const collar=new THREE.Mesh(new THREE.BoxGeometry(.26,.09,.28),new THREE.MeshStandardMaterial({color:col===0x1c4a35?0xe8bf55:0x111827,roughness:.5}));collar.position.y=.24;j.add(collar);
  [-.26,.26].forEach(sx=>{const sl=new THREE.Mesh(new THREE.CylinderGeometry(.07,.06,.34,8),jm);sl.position.set(sx,.06,0);sl.rotation.z=sx<0?.22:-.22;j.add(sl)});
  if(isGlb){j.scale.setScalar(1.0);j.position.set(0,.04,0)}else{j.position.set(0,.36,0)}
  host.add(j);wearJacket=j;
 }else if(kind==='bag'){
  if(wearBag&&wearBag.parent)wearBag.parent.remove(wearBag);
  const b=new THREE.Group(),bm=new THREE.MeshStandardMaterial({color:col,roughness:.6});
  const pack=new THREE.Mesh(new THREE.BoxGeometry(.32+lv*.03,.38+lv*.03,.16+lv*.02),bm);pack.castShadow=true;b.add(pack);
  const pocket=new THREE.Mesh(new THREE.BoxGeometry(.24,.16,.06),new THREE.MeshStandardMaterial({color:0x0f172a,roughness:.7}));pocket.position.set(0,-.08,-.1);b.add(pocket);
  if(isGlb){b.position.set(0,.04,-.18)}else{b.position.set(0,.36,-.2)}
  host.add(b);wearBag=b;
 }
}
export function collectLoot(it){
 it.m.visible=false;it.t=2400;sfx('pop');
 if(it.kind==='cloth'){
  S.outfit=it.name;
  if(player.userData.mat)player.userData.mat.color.setHex(it.col);
  attachGear('cloth',it.col);
  say(it.name+' pehen liya! Swag +100.',140);
 }else if(it.kind==='bag'){
  if(it.lv>S.bagLv){S.bagLv=it.lv;S.maxHeal=it.max}
  S.healItems=Math.min(S.maxHeal,S.healItems+1);
  attachGear('bag',it.col,it.lv);
  say(it.name+' mila! Max Chai-Bandage: '+S.maxHeal,140);
 }else{
  S.hp=Math.min(100,S.hp+(it.hp||0));S.st=Math.min(100,S.st+(it.st||0));
  if(it.boost)S.boostT=Math.max(S.boostT,it.boost);
  if(it.money)S.money+=it.money;
  say(it.name+'! HP +'+ (it.hp||0) + (it.boost?' + Energy Boost!':''),130);
 }
}
