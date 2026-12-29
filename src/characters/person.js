// Procedural stylized human builder, idle/walk/run animation, and wall-safe movement helper.
import * as THREE from 'three';
import { scene } from '../core/scene.js';
import { blocked, LIM } from '../world/campus.js';
import { animGLB } from './loaders.js';

export const SKINS=[0xf1c9a5,0xd9a47c,0xb97d56,0x8d5a3b,0x6b4328],HAIRS=[0x0d0d0d,0x1b1209,0x2c1a0e,0x3a2a1a],PANTS=[0x2a3f7a,0x1c1c24,0x4a4a52,0x5c4630,0x23406b];
export const pick=a=>a[Math.floor(Math.random()*a.length)];
export const STD=(c,r=.85,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
// Realistic-proportion human (about 1.75 m): oval torso, neck, shaped head with face, hair styles, upper/lower arms and legs with elbow and knee joints,
// optional gear: cap, vest, belt, radio, baton, backpack, glasses, ID lanyard. Gait is animated in animP().
export function person(o){
 if(typeof o=='number')o={shirt:o};
 const fem=!!o.female,sw=fem?.9:1;
 const skin=STD(o.skin??pick(SKINS),.62),shirt=STD(o.shirt??0xcccccc,.92),pants=STD(o.pants??pick(PANTS),.9),shoe=STD(o.shoe??0x1a1a1a,.55,.05),hairM=STD(o.hair??pick(HAIRS),.5);
 const g=new THREE.Group(),rig=new THREE.Group();rig.position.y=.93;g.add(rig);
 const add=(geo,mat,x,y,z,par)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);(par||g).add(m);return m};
 const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d),S=(r,a=12,b=10,...x)=>new THREE.SphereGeometry(r,a,b,...x),CY=(a,b,h,s=12)=>new THREE.CylinderGeometry(a,b,h,s),CP=(r,l)=>new THREE.CapsuleGeometry(r,l,4,10);
 // pelvis, abdomen, chest (oval cross-sections), shoulders, neck
 add(CY(.19*sw,.18*sw,.2),pants,0,-.02,0,rig).scale.z=.65;
 add(CY(.2*sw,.19*sw,.22),shirt,0,.17,0,rig).scale.z=.68;
 add(CY(.25*sw,.2*sw,.34),shirt,0,.43,0,rig).scale.z=.7;
 [-1,1].forEach(s=>add(S(.07,10,8),shirt,s*.27*sw,.58,0,rig));
 add(CY(.05,.06,.1,10),skin,0,.66,0,rig);
 // head: cranium, jaw, brow ridge, cheekbones, nose (bridge, tip, nostrils), lips, eyes (sclera, iris, pupil, catchlight, lid), brows, ears, hair details
 const head=new THREE.Group();head.position.set(0,.82,0);rig.add(head);
 skin.emissive=skin.color.clone().multiplyScalar(.1);
 add(S(.115,22,16),skin,0,0,0,head).scale.set(.92,1.12,1);
 add(S(fem?.07:.078,14,10),skin,0,-.06,.02,head).scale.set(fem?.95:1.1,.85,.9);
 add(B(fem?.15:.17,.022,.03),skin,0,.043,.095,head);
 [-1,1].forEach(s=>add(S(.03,10,8),skin,.068*s,-.025,.07,head).scale.set(1,.8,.7));
 add(B(.016,.05,.02),skin,0,-.002,.108,head).rotation.x=.18;add(S(.017,10,8),skin,0,-.03,.123,head);
 [-1,1].forEach(s=>add(S(.007,6,5),STD(0x2a1512,.8),.011*s,-.036,.128,head));
 const lipM=STD(new THREE.Color(skin.color).lerp(new THREE.Color(0xb04a4a),.45).getHex(),.35);
 add(CP(.006,.034),lipM,0,-.058,.106,head).rotation.z=Math.PI/2;add(CP(.008,.032),lipM,0,-.068,.104,head).rotation.z=Math.PI/2;
 const eyes=[],irisC=pick([0x3a2412,0x2a180c,0x4a3520,0x1a1008]);
 [-1,1].forEach(s=>{const eg=new THREE.Group();eg.position.set(.04*s,.015,.098);head.add(eg);
  add(S(.02,12,10),STD(0xf1ede6,.25),0,0,0,eg);add(S(.0115,10,8),STD(irisC,.25),0,0,.0135,eg).scale.z=.5;add(S(.006,8,6),STD(0x050505,.1),0,0,.0178,eg).scale.z=.4;
  add(S(.0028,6,5),new THREE.MeshBasicMaterial({color:0xffffff}),.004,.004,.0215,eg);
  add(S(.0235,10,8,0,Math.PI*2,0,Math.PI*.42),skin,0,.002,0,eg).rotation.x=.15;
  eyes.push(eg);
  add(B(.052,.011,.013),hairM,.042*s,.052,.108,head).rotation.z=(o.angry?.4:-.08)*s;
  if(fem)add(B(.046,.004,.006),STD(0x0a0a0a,.5),.04*s,.036,.118,head);
  const ear=add(S(.025,8,6),skin,.108*s,-.005,0,head);ear.scale.x=.5;add(S(.012,6,5),STD(0xb8756a,.7),.112*s,-.005,.004,head).scale.x=.4});
 if(o.mustache)[-1,1].forEach(s=>add(B(.034,.012,.02),hairM,.018*s,-.049,.113,head).rotation.z=-.25*s);
 if(o.stubble||o.mustache){const sm=new THREE.Mesh(S(.0795,12,10),new THREE.MeshStandardMaterial({color:0x1a1410,transparent:true,opacity:.28,roughness:1}));sm.position.set(0,-.06,.02);sm.scale.set(1.1,.85,.9);head.add(sm)}
 if(!fem)add(S(.012,6,5),skin,0,.645,.045,rig);
 if(o.whistle){const w=add(CY(.008,.008,.035,6),STD(0xffd400,.3,.6),.02,-.07,.118,head);w.rotation.z=Math.PI/2}
 if(!o.cap&&!fem){add(B(.17,.03,.03),hairM,0,.082,.098,head).rotation.x=-.2;[-1,1].forEach(s=>add(B(.014,.06,.02),hairM,.1*s,-.01,.04,head))}
 if(o.cap){const cm=STD(o.cap,.8);add(CY(.12,.122,.06),cm,0,.075,0,head);const cr=add(S(.12,14,8,0,Math.PI*2,0,Math.PI/2),cm,0,.07,0,head);add(B(.22,.012,.11),cm,0,.062,.125,head).rotation.x=.12;add(B(.04,.045,.01),STD(0xffc928,.3,.7),0,.085,.127,head)}
 else{const hStyle=o.hairStyle||(fem?pick(['long','bun']):'short');
  const hc=add(S(.123,16,12,0,Math.PI*2,0,Math.PI*.44),hairM,0,.012,-.012,head);hc.rotation.x=-.3;
  if(hStyle=='long'){add(B(.22,.3,.07),hairM,0,-.1,-.085,head);[-1,1].forEach(s=>add(B(.03,.2,.07),hairM,.1*s,-.06,-.03,head))}
  if(hStyle=='bun')add(S(.05,10,8),hairM,0,.1,-.09,head)}
 if(o.glasses){const gm=STD(0x111111,.3,.4);[-1,1].forEach(s=>add(new THREE.TorusGeometry(.03,.004,6,16),gm,.04*s,.015,.118,head));add(B(.03,.004,.004),gm,0,.02,.12,head)}
 // arms: shoulder -> elbow -> hand
 const foreM=o.long?shirt:skin,arms=[];
 [-1,1].forEach(s=>{const sh=new THREE.Group();sh.position.set(s*.29*sw,.57,0);rig.add(sh);add(CP(.048,.24),shirt,0,-.17,0,sh);
  const el=new THREE.Group();el.position.y=-.34;sh.add(el);add(CP(.042,.22),foreM,0,-.16,0,el);add(S(.042,8,6),skin,0,-.35,0,el).scale.y=1.2;arms.push([sh,el])});
 // legs: hip -> knee -> shoe
 const legs=[];
 [-1,1].forEach(s=>{const hip=new THREE.Group();hip.position.set(s*.095*sw,.93,0);g.add(hip);add(CP(.075,.3),pants,0,-.24,0,hip);
  const kn=new THREE.Group();kn.position.y=-.47;hip.add(kn);add(CP(.06,.28),pants,0,-.21,0,kn);add(B(.11,.08,.27),shoe,0,-.42,.05,kn);legs.push([hip,kn])});
 // gear
 if(o.bag){const bm=STD(o.bagCol??pick([0x222222,0x8a1c1c,0x1c4a8a,0x3a4a2a]),.85);add(B(.34,.42,.16),bm,0,.38,-.21,rig);[-1,1].forEach(s=>add(B(.04,.4,.02),bm,s*.1,.42,.175,rig))}
 if(o.lanyard){add(B(.012,.28,.01),STD(0xd33,.6),0,.5,.18,rig);add(B(.06,.085,.008),STD(0xffffff,.5),0,.34,.185,rig)}
 if(o.vest){const vm=STD(0x2b2f36,.7);add(B(.5*sw,.34,.37),vm,0,.43,0,rig);[-1,0,1].forEach(x=>add(B(.09,.1,.05),vm,x*.12,.32,.2,rig));add(B(.07,.05,.01),STD(0xc9a227,.4,.6),-.13,.55,.2,rig);
  add(CY(.195,.195,.05),STD(0x14161a,.5),0,.05,0,rig).scale.z=.66}
 if(o.radio){add(B(.04,.1,.03),STD(0x111111,.4),.2,.6,.14,rig);add(CY(.004,.004,.12,6),STD(0x111111),.21,.7,.14,rig)}
 if(o.baton){const b=add(CY(.018,.018,.45,8),STD(0x0d0d0d,.3,.3),0,-.4,.1,arms[1][1]);b.rotation.x=1.3}
 g.traverse(m=>{if(m.isMesh)m.castShadow=true});
 g.scale.setScalar(.95);if(o.chubby){rig.scale.set(1.22,1,1.18);head.scale.set(1/1.22,1,1/1.18)}
 g.userData={female:fem,mat:shirt,limbs:{rig,head,eyes,armL:arms[0][0],elbL:arms[0][1],armR:arms[1][0],elbR:arms[1][1],legL:legs[0][0],kneeL:legs[0][1],legR:legs[1][0],kneeR:legs[1][1]},phase:Math.random()*6,amp:0};
 scene.add(g);return g}
export function animP(g,k){const u=g.userData,l=u.limbs;if(u.glb){animGLB(g,k);return}if(u.lx===undefined){u.lx=g.position.x;u.lz=g.position.z}
 const sp=Math.hypot(g.position.x-u.lx,g.position.z-u.lz)/Math.max(k,.001);u.lx=g.position.x;u.lz=g.position.z;
 const run=sp>.13,tgt=sp>.015&&sp<.5?Math.min(1,sp*7):0;u.amp+=(tgt-u.amp)*.25;u.phase+=Math.max(sp,.05)*k*(run?2.4:3.4);
 const s=Math.sin(u.phase),c=Math.cos(u.phase),A=u.amp,sw=(run?.95:.6)*A,t=performance.now()/1000;
 l.legL.rotation.x=s*sw;l.legR.rotation.x=-s*sw;
 l.kneeL.rotation.x=Math.max(0,-c)*sw*1.5;l.kneeR.rotation.x=Math.max(0,c)*sw*1.5;
 l.armL.rotation.x=-s*sw*.9;l.armR.rotation.x=s*sw*.9;
 l.elbL.rotation.x=-(.12+(run?.9:.25)*A);l.elbR.rotation.x=-(.12+(run?.9:.25)*A);
 l.rig.position.y=.93+Math.abs(c)*.018*A+Math.sin(t*1.6+u.phase*0)*.004*(1-A);
 l.rig.rotation.y=s*.12*A;l.rig.rotation.x=(run?.2:.04)*A;l.head.rotation.x=-(run?.15:.03)*A+Math.sin(t*.7)*.02*(1-A);
 l.armL.rotation.z=.05;l.armR.rotation.z=-.05;
 // blink every 2-6 s and glance around when idle
 if(t>(u.nb||0)){u.nb=t+2+Math.random()*4;u.bu=t+.14}const bl=t<(u.bu||0)?.12:1;l.eyes.forEach(e=>e.scale.y=bl);
 l.head.rotation.y=Math.sin(t*.45+u.phase)*.28*(1-A);
 // mid-air jump pose
 if(g.position.y>.22&&!u.emote){
  l.armL.rotation.x=-.9;l.armR.rotation.x=-.9;l.armL.rotation.z=.35;l.armR.rotation.z=-.35;
  l.kneeL.rotation.x=.75;l.kneeR.rotation.x=.45;l.legL.rotation.x=-.45;l.legR.rotation.x=-.25;
 }
 // character emotes: wave, clap, dance, shake (handshake), slap
 if(u.emote){
  const em=u.emote,et=t*8;
  if(em==='wave'){
   l.armR.rotation.x=-2.7;l.armR.rotation.z=-.35+Math.sin(et*1.4)*.45;l.elbR.rotation.x=-.35+Math.sin(et*1.4)*.25;
   l.head.rotation.z=.08;
  }else if(em==='clap'){
   l.armL.rotation.x=-1.35;l.armR.rotation.x=-1.35;
   l.armL.rotation.z=-.45+Math.abs(Math.sin(et*1.6))*.32;l.armR.rotation.z=.45-Math.abs(Math.sin(et*1.6))*.32;
   l.elbL.rotation.x=-1.15;l.elbR.rotation.x=-1.15;
  }else if(em==='dance'){
   l.rig.position.y=.93+Math.abs(Math.sin(et*1.2))*.09;
   l.rig.rotation.y=Math.sin(et*.6)*.35;l.rig.rotation.z=Math.sin(et*.6)*.08;
   l.armL.rotation.x=-1.5+Math.sin(et*1.2)*.9;l.armR.rotation.x=-1.5-Math.sin(et*1.2)*.9;
   l.armL.rotation.z=.45;l.armR.rotation.z=-.45;
   l.kneeL.rotation.x=Math.max(0,Math.sin(et*1.2))*.6;l.kneeR.rotation.x=Math.max(0,-Math.sin(et*1.2))*.6;
  }else if(em==='shake'){
   l.armR.rotation.x=-1.25+Math.sin(et*1.5)*.22;l.elbR.rotation.x=-.3;l.rig.rotation.x=.08;
  }else if(em==='slap'){
   l.armR.rotation.x=-1.8;l.armR.rotation.z=-.9+Math.sin(et*2.2)*.8;l.elbR.rotation.x=-.4;
  }
 }
}
export function mvp(o,dx,dz){const y=o.position.y||0;if(!blocked(o.position.x+dx,o.position.z,.6,y))o.position.x+=dx;if(!blocked(o.position.x,o.position.z+dz,.6,y))o.position.z+=dz;o.position.x=Math.max(-LIM,Math.min(LIM,o.position.x));o.position.z=Math.max(-LIM,Math.min(LIM,o.position.z))}
