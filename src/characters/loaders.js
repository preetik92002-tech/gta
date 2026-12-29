// 3D human model loaders (Microsoft Rocketbox GLBs with Mixamo fallback) and seated NPCs.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { $ } from '../core/dom.js';
import { S } from '../core/state.js';
import { scene } from '../core/scene.js';
import { seatDefs } from '../world/campus.js';
import { pick } from './person.js';
import { player, guards, peds, arrivingPeds, friends } from './entities.js';

// ---------- real rigged characters (Mixamo "Vanguard" soldier + "Michelle", loaded from the three.js example set) ----------
// Skeletons share Mixamo bone names, so the Soldier's Idle/Walk/Run clips also drive Michelle (rotation tracks only). Procedural people stay as fallback.
const MODELS={};
export function loadModels(){const ld=new GLTFLoader(),base='https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/models/gltf/';
 ['Soldier','Michelle'].forEach(nm=>ld.load(base+nm+'.glb',g=>{MODELS[nm]=g;applyModels()},undefined,e=>console.warn('model load failed',nm,e)))}
function glbize(g,kind,o={}){const u=g.userData;if(u.glb)return;const srcM=MODELS[kind=='soldier'?'Soldier':'Michelle'],srcA=MODELS.Soldier;if(!srcM||!srcA)return;
 const model=SkeletonUtils.clone(srcM.scene),holder=new THREE.Group();holder.add(model);
 const b1=new THREE.Box3().setFromObject(model),h=Math.max(.001,b1.max.y-b1.min.y);model.scale.multiplyScalar((kind=='soldier'?1.85:1.68)/h/.95);
 model.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(model);model.position.y-=b2.min.y;
 const mats=[];model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.frustumCulled=false;const mm=m.material.clone();if(o.tint!=null&&!/visor/i.test(mm.name||''))mm.color.multiply(new THREE.Color(o.tint));m.material=mm;mats.push(mm)}});
 const mixer=new THREE.AnimationMixer(model),acts={};
 [['idle','Idle'],['walk','Walk'],['run','Run']].forEach(([key,nm])=>{let c=THREE.AnimationClip.findByName(srcA.animations,nm);if(!c)return;c=c.clone();if(kind!='soldier')c.tracks=c.tracks.filter(t=>t.name.endsWith('.quaternion'));acts[key]=mixer.clipAction(c)});
 if(!acts.idle||!acts.walk||!acts.run)return;
 acts.idle.play();g.children.forEach(ch=>ch.visible=false);g.add(holder);u.glb={mixer,acts,cur:'idle',holder,mats,kind}}
function unglb(g){const G=g.userData.glb;if(!G)return;G.mixer.stopAllAction();g.remove(G.holder);g.children.forEach(ch=>ch.visible=true);delete g.userData.glb}
export function playerGlb(){if(RB.roster){playerRB();return}unglb(player);glbize(player,S.playerKind,{tint:S.playerKind=='soldier'?0xffb070:null})}
function applyModels(){guards.forEach(q=>glbize(q.m,'soldier',{tint:0x8fb0ff}));playerGlb();
 peds.forEach(p=>{if(p.m.userData.female)glbize(p.m,'michelle',{tint:pick([0xffffff,0xe8c9a8,0xc9a07a,0xa8805a])})})}
export function tintGuard(g,chase){const G=g.userData.glb;if(G)G.mats.forEach(m=>{if(m.emissive)m.emissive.setHex(chase?0x551010:0)});else g.userData.mat.color.set(chase?0xb02020:0x2b3f6b)}
export function animGLB(g,k){const u=g.userData,G=u.glb;if(u.lx===undefined){u.lx=g.position.x;u.lz=g.position.z}
 const sp=Math.hypot(g.position.x-u.lx,g.position.z-u.lz)/Math.max(k,.001);u.lx=g.position.x;u.lz=g.position.z;
 let want=sp>.13?'run':sp>.015?'walk':'idle';if(u.emote==='wave'&&G.acts.wave)want='wave';else if(u.force&&G.acts[u.force])want=u.force;
 if(G.cur!==want){const a=G.acts[want],b=G.acts[G.cur];a.reset().fadeIn(.2).play();if(b)b.fadeOut(.2);G.cur=want}
 const rb=G.rb;G.acts[want].timeScale=want=='walk'?Math.max(.7,Math.min(2.2,sp*60/(rb?2.2:2.4))):want=='run'?Math.max(rb?1.4:.8,Math.min(2.6,sp*60/(rb?3.6:5.5))):1;
 if(G.face&&G.face.length){const t=performance.now()/1000;if(t>(u.nb||0)){u.nb=t+2+Math.random()*4;u.bu=t+.13}const bl=t<(u.bu||0)?1:0;G.face.forEach(f=>{f.m.morphTargetInfluences[f.bl[0]]=bl;f.m.morphTargetInfluences[f.bl[1]]=bl})}
 G.mixer.update(k/60);
 // PUBG-style upper-body bone poses for emotes, punches, and mid-air jumps on GLB avatars
 const B=G.bones,t=performance.now()/1000;
 if(B){
  if(u.emote==='clap'){
   const f=Math.abs(Math.sin(t*12))*.38;
   if(B.rArm){B.rArm.rotation.z+=.75;B.rArm.rotation.y+=1.05-f}if(B.lArm){B.lArm.rotation.z-=.75;B.lArm.rotation.y-=1.05-f}
   if(B.rFore)B.rFore.rotation.y+=.85;if(B.lFore)B.lFore.rotation.y-=.85;
  }else if(u.emote==='dance'){
   const s=Math.sin(t*9);
   G.holder.position.y=Math.abs(s)*.09;G.holder.rotation.y=s*.22;
   if(B.rArm){B.rArm.rotation.z+=1.2+s*.5;B.rArm.rotation.y+=.5}if(B.lArm){B.lArm.rotation.z-=1.2-s*.5;B.lArm.rotation.y-=.5}
   if(B.spine)B.spine.rotation.z+=s*.18;
  }else if(u.emote==='shake'){
   if(B.rArm){B.rArm.rotation.z+=.65+Math.sin(t*10)*.18;B.rArm.rotation.y+=1.15}
   if(B.rFore)B.rFore.rotation.y+=.35;
  }else if(u.emote==='slap'||(g===player&&S.punchAnim>0)){
   const p=g===player&&S.punchAnim>0?Math.sin((1-Math.max(0,S.punchAnim)/18)*Math.PI):Math.sin(t*16);
   if(B.rArm){B.rArm.rotation.z+=.85*p;B.rArm.rotation.y+=1.25*p}if(B.spine)B.spine.rotation.y+=.35*p;
  }else if(g.position.y>.25){
   if(B.rArm)B.rArm.rotation.z+=.85;if(B.lArm)B.lArm.rotation.z-=.85;
  }else if(!u.emote){G.holder.position.y=0;G.holder.rotation.y=0}
 }
}
// ---------- realistic humans: Microsoft Rocketbox avatars (MIT) with face blendshapes + shared walk/idle clips. Needs START_GAME.bat (local server). ----------
const RB={roster:null,gl:{},anims:{},total:0,loaded:0,done:false};
export function getLoadProgress(){return{loaded:RB.loaded,total:RB.total,done:!!RB.done,anims:!!(RB.anims.male&&RB.anims.female)}}
export async function loadRocketbox(){
 try{const r=await fetch('assets/avatars/roster.json');if(!r.ok)throw new Error('no roster');RB.roster=await r.json()}catch(e){$('rbHint').style.display='block';RB.done=true;return false}
 const ld=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 Promise.all(['male','female'].map(sx=>ld.loadAsync('assets/animations/rocketbox-anims-'+sx+'.glb').then(g=>{RB.anims[sx]=g.animations}))).then(rbApply).catch(e=>console.warn('anims',e));
 const q=[...RB.roster.guards,...RB.roster.males,...RB.roster.females];RB.total=q.length;let active=0;
 const pump=()=>{const maxConc=S.loading?4:(S.introPhase=='wait'?1:3);while(active<maxConc&&q.length){const n=q.shift();active++;ld.load('assets/avatars/'+n+'.low.glb',g=>{RB.gl[n]=g;RB.loaded++;active--;rbApply();pump()},undefined,e=>{RB.loaded++;active--;console.warn('avatar',n,e);pump()})}if(!q.length&&active==0){RB.done=true;rbApply()}};pump();
 return true}
function rbGlb(g,name){const u=g.userData;if(u.glb)return false;const src=RB.gl[name],clips=RB.anims[/Female/.test(name)?'female':'male'];if(!src||!clips)return false;
 const model=SkeletonUtils.clone(src.scene),holder=new THREE.Group();holder.add(model);const mats=[],face=[],bones={};
 model.traverse(m=>{
  if(m.isBone){
   const n=m.name;
   if(/R[_ ]UpperArm|RightArm/i.test(n))bones.rArm=m;
   else if(/L[_ ]UpperArm|LeftArm/i.test(n))bones.lArm=m;
   else if(/R[_ ]Forearm|RightForeArm/i.test(n))bones.rFore=m;
   else if(/L[_ ]Forearm|LeftForeArm/i.test(n))bones.lFore=m;
   else if(/Spine1|Spine2/i.test(n))bones.spine=m;
  }
  if(m.isMesh){m.castShadow=true;m.frustumCulled=false;m.material=m.material.clone();mats.push(m.material);const d=m.morphTargetDictionary;
  if(d){const ks=Object.keys(d),b1=ks.find(k=>/^AK_09/.test(k)),b2=ks.find(k=>/^AK_10/.test(k));if(b1&&b2)face.push({m,bl:[d[b1],d[b2]]})}}});
 const mixer=new THREE.AnimationMixer(model),acts={};
 const mk=(key,cn)=>{let c=THREE.AnimationClip.findByName(clips,cn);if(!c)return;c=c.clone();c.name=key;c.tracks=c.tracks.filter(t=>t.name.endsWith('.quaternion'));acts[key]=mixer.clipAction(c)};
 mk('idle','idle');mk('walk','walk');mk('run','walk');mk('wave','wave');if(!acts.idle||!acts.walk)return false;
 acts.idle.play();g.children.forEach(ch=>ch.visible=false);g.add(holder);u.rbName=name;u.glb={mixer,acts,cur:'idle',holder,mats,face,bones,rb:true};return true}
function playerRB(){const R=RB.roster;if(!R)return;const n=S.playerKind=='michelle'?R.females[0]:R.males[0];if(player.userData.glb&&player.userData.rbName==n)return;unglb(player);rbGlb(player,n)}
function rbApply(){const R=RB.roster;if(!R||!RB.anims.male||!RB.anims.female)return;
 const pM=R.males[0],pF=R.females[0];
 const loadedM=R.males.slice(1).filter(n=>RB.gl[n]),loadedF=R.females.slice(1).filter(n=>RB.gl[n]),loadedG=R.guards.filter(n=>RB.gl[n]);
 guards.forEach((q,i)=>{if(q.m.userData.glb)return;const n=RB.gl[R.guards[i%R.guards.length]]?R.guards[i%R.guards.length]:loadedG[i%Math.max(1,loadedG.length)];if(n&&RB.gl[n])rbGlb(q.m,n)});
 const applyNpc=(m,i,strictUnique=false)=>{
  if(m.userData.glb)return;
  const fem=m.userData.female,pool=fem?loadedF:loadedM,raw=(fem?R.females:R.males).slice(1);
  if(!pool.length)return;
  const pref=raw[i%raw.length];
  const n=(pref&&pref!==pM&&pref!==pF&&RB.gl[pref])?pref:(strictUnique?null:pool[i%pool.length]);
  if(n&&RB.gl[n]&&rbGlb(m,n)){
   const tints=[0xffffff,0xffe4e6,0xdbeafe,0xdcfce7,0xfef3c7,0xf3e8ff,0xe2e8f0];
   const t=new THREE.Color(tints[i%tints.length]);
   m.userData.glb.mats.forEach(mt=>{if(mt.color)mt.color.multiply(t)});
  }
 };
 peds.forEach((p,i)=>applyNpc(p.m,i,false));
 arrivingPeds.forEach((ap,i)=>applyNpc(ap.m,Math.floor(i/2),true));
 friends.forEach((fr,i)=>applyNpc(fr.m,i+4,true));
 playerRB();if(!S.seatsDone&&(RB.done||Object.keys(RB.gl).length>=28)){S.seatsDone=true;populateSeats()}}
export const seated=[];
function spawnSeated(name,x,z,ry,clip,drop){const src=RB.gl[name],clips=RB.anims[/Female/.test(name)?'female':'male'];if(!src||!clips)return false;let c=THREE.AnimationClip.findByName(clips,clip);if(!c)return false;
 const g=new THREE.Group(),holder=new THREE.Group(),model=SkeletonUtils.clone(src.scene);holder.add(model);model.traverse(m=>{if(m.isMesh){m.material=m.material.clone()}});
 const mixer=new THREE.AnimationMixer(model);c=c.clone();c.tracks=c.tracks.filter(t=>t.name.endsWith('.quaternion'));mixer.clipAction(c).play();mixer.update(Math.random()*c.duration);
 holder.position.y=drop;g.add(holder);g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);seated.push({g,mixer,x,z});return true}
function populateSeats(){const R=RB.roster,ms=R.males.filter(n=>RB.gl[n]),fs=R.females.filter(n=>RB.gl[n]);if(!ms.length||!fs.length)return;const rp=a=>a[(Math.random()*a.length)|0];let n=0;
 seatDefs.forEach(s=>{if(n>=60)return;if(spawnSeated(rp(Math.random()<.5?ms:fs),s.x,s.z,s.ry,s.clip,s.role=='t'?0:window.__seatDrop??-.45))n++});console.log('seated people:',n)}loadRocketbox().then(ok=>{if(!ok)loadModels()});

export function initModels() {
  loadRocketbox().then(ok => { if (!ok) loadModels(); });
}
