// Player, car, mission objects, guards, guard dogs, pedestrians, and character collisions.
import * as THREE from 'three';
import { S } from '../core/state.js';
import { scene } from '../core/scene.js';
import { AU, sfx } from '../audio/audio.js';
import { isCharFemale, shout } from '../audio/voice.js';
import { d2, blocked, inHall } from '../world/campus.js';
import { pick, STD, person, mvp } from './person.js';
import { makeCone } from '../gameplay/gameplay.js';
import { say } from '../ui/controls.js';

// ---------- player ----------
export const player=person({shirt:0xe8661a,long:true,pants:0x2a3f7a,skin:0xc99466,hair:0x0d0d0d,hairStyle:'short',bag:true,bagCol:0x222222,shoe:0xf2f2f2,lanyard:true,glasses:true});player.position.set(0,0,12);

// ---------- cars: red sports car + white campus club cars ----------
export const car=new THREE.Group();
const cb=new THREE.Mesh(new THREE.BoxGeometry(2.2,.9,4.4),new THREE.MeshStandardMaterial({color:0xdd2222}));cb.position.y=.8;car.add(cb);
const cr=new THREE.Mesh(new THREE.BoxGeometry(1.9,.7,2.2),new THREE.MeshStandardMaterial({color:0x99ccee}));cr.position.set(0,1.45,-.2);car.add(cr);
[[-1.1,1.4],[1.1,1.4],[-1.1,-1.4],[1.1,-1.4]].forEach(p=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.4,12),new THREE.MeshStandardMaterial({color:0x111111}));w.rotation.z=Math.PI/2;w.position.set(p[0],.45,p[1]);car.add(w)});
car.traverse(o=>{if(o.isMesh)o.castShadow=true});car.position.set(12,0,12);car.userData={name:'Red Car',white:false,home:[12,12,Math.PI]};scene.add(car);

function makeClubCar(x,z,ry){
 const g=new THREE.Group(),wm=new THREE.MeshStandardMaterial({color:0xf4f6f8,roughness:.35,metalness:.1}),bm=new THREE.MeshStandardMaterial({color:0x1b222c,roughness:.7});
 const body=new THREE.Mesh(new THREE.BoxGeometry(1.9,.62,3.4),wm);body.position.y=.62;g.add(body);
 const hood=new THREE.Mesh(new THREE.BoxGeometry(1.8,.35,.9),wm);hood.position.set(0,.95,1.15);g.add(hood);
 const seat1=new THREE.Mesh(new THREE.BoxGeometry(1.5,.28,.65),bm);seat1.position.set(0,1.02,.25);g.add(seat1);
 const seat2=new THREE.Mesh(new THREE.BoxGeometry(1.5,.28,.65),bm);seat2.position.set(0,1.02,-.75);g.add(seat2);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(1.85,.12,2.4),wm);roof.position.set(0,2.05,-.25);g.add(roof);
 [[-.82,.82],[.82,.82],[-.82,-1.3],[.82,-1.3]].forEach(([px,pz])=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.1,6),bm);p.position.set(px,1.48,pz);g.add(p)});
 [[-.95,1.1],[.95,1.1],[-.95,-1.1],[.95,-1.1]].forEach(([px,pz])=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.32,12),bm);w.rotation.z=Math.PI/2;w.position.set(px,.38,pz);g.add(w)});
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});
 g.position.set(x,0,z);g.rotation.y=ry;g.userData={name:'White Club Car',white:true,home:[x,z,ry]};scene.add(g);return g;
}
export const clubCars=[makeClubCar(-12,0,Math.PI),makeClubCar(24,-56,Math.PI/2),makeClubCar(120,-28,-Math.PI/2),makeClubCar(-135,-55,0)];

function makeBus(x,z,ry){
 const g=new THREE.Group(),ym=new THREE.MeshStandardMaterial({color:0xf4b41a,roughness:.4,metalness:.1}),bm=new THREE.MeshStandardMaterial({color:0x141619,roughness:.6}),gm=new THREE.MeshStandardMaterial({color:0x1f3447,roughness:.15,metalness:.5});
 const body=new THREE.Mesh(new THREE.BoxGeometry(2.6,2.1,7.8),ym);body.position.y=1.65;g.add(body);
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(2.64,.28,7.84),bm);stripe.position.y=1.25;g.add(stripe);
 const winSide=new THREE.Mesh(new THREE.BoxGeometry(2.63,.75,6.4),gm);winSide.position.set(0,2.1,-.2);g.add(winSide);
 const wind=new THREE.Mesh(new THREE.BoxGeometry(2.2,.85,.1),gm);wind.position.set(0,2.05,3.91);g.add(wind);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(2.3,.14,7.2),new THREE.MeshStandardMaterial({color:0xfff6d8,roughness:.5}));roof.position.y=2.75;g.add(roof);
 [[-1.3,2.3],[1.3,2.3],[-1.3,-2.3],[1.3,-2.3]].forEach(([px,pz])=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.56,.56,.42,14),bm);w.rotation.z=Math.PI/2;w.position.set(px,.56,pz);g.add(w)});
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});
 g.position.set(x,0,z);g.rotation.y=ry;g.userData={name:'Yellow College Bus',bus:true,home:[x,z,ry]};scene.add(g);return g;
}
export const buses=[makeBus(-26,12,Math.PI/2),makeBus(-148,-46,0)];
export const vehicles=[car,...clubCars,...buses];

// ---------- moving highway traffic: cars and yellow buses on the 2-lane highway outside Main Gate ----------
function makeTrafficCar(col){
 const g=new THREE.Group(),bm=new THREE.MeshStandardMaterial({color:col,roughness:.4,metalness:.2}),gm=new THREE.MeshStandardMaterial({color:0x99ccee,roughness:.15,metalness:.4}),wm=new THREE.MeshStandardMaterial({color:0x111111});
 const b=new THREE.Mesh(new THREE.BoxGeometry(2.1,.85,4.2),bm);b.position.y=.75;g.add(b);
 const r=new THREE.Mesh(new THREE.BoxGeometry(1.8,.65,2.1),gm);r.position.set(0,1.4,-.15);g.add(r);
 [[-1.05,1.35],[1.05,1.35],[-1.05,-1.35],[1.05,-1.35]].forEach(([px,pz])=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.36,10),wm);w.rotation.z=Math.PI/2;w.position.set(px,.42,pz);g.add(w)});
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(g);return g;
}
const T_COLS=[0xffffff,0x2563eb,0xdc2626,0x94a3b8,0x1e293b,0x16a34a];
export const highwayTraffic=[];
for(let i=0;i<10;i++){
 const isBus=i%3===0,dir=i%2===0?1:-1,z=dir===1?18.2:14.0,x=-220+i*48;
 const m=isBus?makeBus(x,z,dir===1?Math.PI/2:-Math.PI/2):makeTrafficCar(T_COLS[i%T_COLS.length]);
 m.position.set(x,0,z);m.rotation.y=dir===1?Math.PI/2:-Math.PI/2;
 highwayTraffic.push({m,dir,sp:isBus?.22+Math.random()*.06:.3+Math.random()*.12,isBus,z});
}
export const C={h:Math.PI,v:0,inCar:false,veh:car};car.rotation.y=C.h;
// ---------- mission ----------
export const file=new THREE.Mesh(new THREE.BoxGeometry(1,.2,1.4),new THREE.MeshBasicMaterial({color:0xffee00}));file.position.set(0,.98,-113.4);scene.add(file);
export const beacon=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,40,16,1,true),new THREE.MeshBasicMaterial({color:0x00ff66,transparent:true,opacity:.35}));beacon.position.set(165,20,-42);beacon.visible=false;scene.add(beacon);
// ---------- guards ----------
// Subway-Surfers-style campus guard: stocky, bright blue uniform, peaked cap with badge, moustache, angry brows, whistle, baton, and (some) a bulldog
function makeDog(){const g=new THREE.Group(),bm=STD(0xc9a070,.8),dm=STD(0x3a2a1c,.85);
 const add=(geo,mat,x,y,z,p)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);(p||g).add(m);m.castShadow=true;return m};
 add(new THREE.CapsuleGeometry(.14,.4,4,8),bm,0,.45,0).rotation.x=Math.PI/2;
 const head=new THREE.Group();head.position.set(0,.6,.38);g.add(head);
 add(new THREE.SphereGeometry(.13,12,10),bm,0,0,0,head);add(new THREE.SphereGeometry(.075,10,8),dm,0,-.03,.11,head).scale.z=1.2;add(new THREE.SphereGeometry(.02,6,5),STD(0x050505,.2),0,0,.19,head);
 [-1,1].forEach(s=>{add(new THREE.BoxGeometry(.05,.1,.03),dm,.09*s,.09,-.02,head).rotation.z=-.3*s;add(new THREE.SphereGeometry(.015,6,5),STD(0x050505,.2),.05*s,.04,.1,head)});
 const legs=[[-.08,.3],[.08,.3],[-.08,-.28],[.08,-.28]].map(([x,z])=>{const p=new THREE.Group();p.position.set(x,.38,z);g.add(p);add(new THREE.CapsuleGeometry(.04,.22,4,6),bm,0,-.17,0,p);return p});
 const tail=new THREE.Group();tail.position.set(0,.55,-.38);g.add(tail);add(new THREE.CapsuleGeometry(.025,.2,4,6),bm,0,.08,0,tail).rotation.x=-.6;
 add(new THREE.TorusGeometry(.1,.015,6,12),STD(0xcc2222,.5),0,.55,.3).rotation.x=Math.PI/2.2;
 g.userData={legs,tail,ph:0};scene.add(g);return g}
function guard(pts,withDog){const m=person({shirt:0x1f55c4,long:true,pants:0x16295a,cap:0x1f55c4,chubby:true,mustache:true,angry:true,whistle:true,baton:true,radio:true,shoe:0x0d0d0d,hair:0x111111,skin:pick([0xd9a47c,0xb97d56])});m.position.set(pts[0][0],0,pts[0][1]);
 const dog=withDog?makeDog():null;if(dog)dog.position.set(pts[0][0]+1.5,0,pts[0][1]);return{m,pts,i:0,chase:false,down:0,dog,alert:0,cone:makeCone(),hp:60,stun:0,flee:0,atk:0,swing:0,hitDone:true}}
export function stepDog(q,k){const g=q.dog,p=g.position,ch=q.chase&&!S.introOn,tgt=ch?player.position:q.m.position,off=ch?0:1.6;
 const dx=tgt.x-p.x,dz=tgt.z-p.z,dgDist=Math.hypot(dx,dz);
 if(dgDist>off+.3&&q.down==0){const sp=(ch?.17:.11)*k;mvp(g,dx/dgDist*sp,dz/dgDist*sp);g.rotation.y=Math.atan2(dx,dz)}
 if(ch&&dgDist<1.3&&!C.inCar&&S.state=='play'&&S.immune<=0)S.hp-=.25*k;
 const u=g.userData,sp2=Math.hypot(p.x-(u.lx??p.x),p.z-(u.lz??p.z))/Math.max(k,.001);u.lx=p.x;u.lz=p.z;u.ph+=Math.max(sp2,.03)*k*5;const A=Math.min(1,sp2*9);
 u.legs.forEach((l,i)=>{l.rotation.x=Math.sin(u.ph+(i%2?Math.PI:0)+(i>1?Math.PI/2:0))*.8*A});u.tail.rotation.z=Math.sin(performance.now()/90)*(ch?.8:.3)}
export const SHOUTS=[['Ruko! Pakdo usse!','रुको! पकड़ो उसे!'],['Oye! Attendance dikha!','ओए! अटेंडेंस दिखा!'],['Stop right there, student!','रुको वहीं, स्टूडेंट!'],['Assignment copy karta hai?!','असाइनमेंट कॉपी करता है?!'],['ID card dikha warna fine!','आईडी कार्ड दिखा वरना फाइन!']];



const GUARD_LINES=[
 ['Beta aapki class kahan hai?','बेटा, आपकी क्लास कहाँ है?'],
 ['Attendance kitni hai tumhari?!','अटेंडेंस कितनी है तुम्हारी?!'],
 ['ID card dikha! Gate pass kahan hai?','आईडी कार्ड दिखा! गेट पास कहाँ है?']
];
const TEACHER_LINES=[
 ['Attendance kitni hai tumhari?!','अटेंडेंस कितनी है तुम्हारी?!'],
 ['ID card dikha! Class me kyun nahi aaye?','आईडी कार्ड दिखा! क्लास में क्यों नहीं आए?'],
 ['Assignment kal subah 9 baje submit chahiye!','असाइनमेंट कल सुबह 9 बजे सबमिट चाहिए!'],
 ['Lab me kyun nahi aaye? Back lagwa doon kya?','लैब में क्यों नहीं आए? बैक लगवा दूँ क्या?']
];

export function npcBumpShout(ent,isGuard){
 if(S.hunter)return;
 const now=performance.now();
 if(ent.bumpCD&&now<ent.bumpCD)return;
 if(now-S.lastBumpShout<2600)return;
 ent.bumpCD=now+4500;S.lastBumpShout=now;
 const isNpcFem=isCharFemale(ent.m),isPlayerFem=(S.playerKind==='michelle');
 let en,hi;
 if(isGuard){[en,hi]=pick(GUARD_LINES)}
 else if(ent.role==='teacher'){[en,hi]=pick(TEACHER_LINES)}
 else{
  en=isPlayerFem?'Dekh ke nahi chal pa rahi, abhi nikalun teri hekdi!':'Dekh ke nahi chal pa raha, abhi nikalun teri hekdi!';
  hi=isPlayerFem?'देख के नहीं चल पा रही, अभी निकालूं तेरी हेकड़ी!':'देख के नहीं चल पा रहा, अभी निकालूं तेरी हेकड़ी!';
 }
 ent.shoutT=75;
 const an=Math.atan2(player.position.x-ent.m.position.x,player.position.z-ent.m.position.z);
 ent.m.rotation.y=an;
 sfx('bump');
 const who=isGuard?(isNpcFem?'Guard Ma\'am: ':'Guard: '):(ent.role==='teacher'?(isNpcFem?'Prof. Ma\'am: ':'Prof. Sir: '):(isNpcFem?'Didi: ':'Bhai: '));
 say(who+en,200);
 shout(en,hi,isNpcFem)}
export function resolveCharCollisions(){
 if(player.position.y>1.75)return;
 const MIN_D=.98;
 const bumpOne=(ent,isGuard,pShare,nShare)=>{
  const m=ent.m,dx=player.position.x-m.position.x,dz=player.position.z-m.position.z;
  const d=Math.hypot(dx,dz);
  if(d<MIN_D){
   const nx=d>.001?dx/d:Math.sin(player.rotation.y+Math.PI);
   const nz=d>.001?dz/d:Math.cos(player.rotation.y+Math.PI);
   const ov=MIN_D-d;
   mvp(player,nx*ov*pShare,nz*ov*pShare);
   mvp(m,-nx*ov*nShare,-nz*ov*nShare);
   if(S.hunter){
    if(isGuard){if(!ent.chase)ent.alert=Math.max(ent.alert,1);alertGuard()}
   }else npcBumpShout(ent,isGuard);
  }};
 peds.forEach(p=>{if(p.down==0)bumpOne(p,false,.72,.28)});
 guards.forEach(g=>{if(g.down==0)bumpOne(g,true,.78,.22)});
 // keep pedestrians from overlapping each other too
 const PED_D=.82;
 for(let i=0;i<peds.length;i++){const a=peds[i];if(a.down>0)continue;
  for(let j=i+1;j<peds.length;j++){const b=peds[j];if(b.down>0)continue;
   const dx=a.m.position.x-b.m.position.x,dz=a.m.position.z-b.m.position.z,d=Math.hypot(dx,dz);
   if(d<PED_D&&d>.001){const h=(PED_D-d)*.5,nx=dx/d,nz=dz/d;mvp(a.m,nx*h,nz*h);mvp(b.m,-nx*h,-nz*h)}}}}
export function alertGuard(){if(S.introOn||!AU.ctx||performance.now()-(AU.lastAlert||0)<6000)return;AU.lastAlert=performance.now();sfx('whistle');setTimeout(()=>sfx('bark'),500);const s=pick(SHOUTS);const g=guards.find(q=>q.chase&&q.down==0);shout(s[0],s[1],g?isCharFemale(g.m):false,S.hunter)}
export const guards=[
 guard([[-6,8],[6,8]]),
 guard([[-12,-8],[-12,-50],[12,-50],[12,-8]],true),
 guard([[-70,-54],[70,-54]]),
 guard([[-12,-80],[12,-80],[12,-87],[-12,-87]]),
 guard([[40,-15],[110,-15],[110,-45],[40,-45]],true),guard([[-9,-98],[9,-98]]),guard([[135,-64],[175,-64],[175,-60],[135,-60]])];
// ---------- pedestrians & teachers ----------
export const peds=[];const cols=[0x3d5a80,0xa23e48,0x5b8a72,0xc9a227,0x6d597a,0xe5e5e5,0x2f4858,0xb56576,0x8a5a44,0x4a6fa5];
export function rpt(){let x,z;do{x=(Math.random()-.5)*300;z=-52+Math.random()*52}while(blocked(x,z,2)||inHall(x,z,3));return[x,z]}
for(let i=0;i<28;i++){const isTeacher=i<6;const m=person({shirt:isTeacher?0x2b3a4a:cols[i%cols.length],female:Math.random()<.4,long:isTeacher||Math.random()<.3,bag:!isTeacher&&Math.random()<.65,lanyard:true,glasses:isTeacher||Math.random()<.18,vest:isTeacher});const[x,z]=rpt();m.position.set(x,0,z);peds.push({m,tx:x,tz:z,down:0,role:isTeacher?'teacher':'student'})}

// ---------- incoming students walking in through Main Gate into campus ----------
export const arrivingPeds=[];
for(let i=0;i<10;i++){
 const lane=i%2===0?-4.6:4.6;
 const m=person({shirt:cols[(i+3)%cols.length],female:i%2===1,long:true,bag:true,lanyard:true});
 const sz=15+i*2.2;
 m.position.set(lane+(Math.random()-.5)*1.2,0,sz);
 arrivingPeds.push({m,lane,wp:0,down:0});
}
// ---------- cafe friends: hang out at cafes and ask for treats ("chal kuch khila be") ----------
const FRIEND_LINES=[
 ['Chal kuch khila be! Subah se sirf paani piya hai!','चल कुछ खिला बे! सुबह से सिर्फ पानी पिया है!'],
 ['Oye treat de yaar! Chal kuch khila be!','ओए ट्रीट दे यार! चल कुछ खिला बे!'],
 ['Bhai Maggi ya Samosa mangwa de, bhookh lagi hai!','भाई मैगी या समोसा मंगवा दे, भूख लगी है!'],
 ['Cold coffee pila de bhai, 8 AM lecture ne maar daala!','कोल्ड कॉफी पिला दे भाई, 8 बजे के लेक्चर ने मार डाला!']
];
export const friends=[
 {name:'Rohan',x:-122,z:-10,fem:false,shirt:0xe07a5f},
 {name:'Priya',x:-60,z:-4,fem:true,shirt:0x81b29a},
 {name:'Aman',x:128,z:-6,fem:false,shirt:0x3d405b},
 {name:'Kabir',x:152,z:-30,fem:false,shirt:0xf2cc8f},
 {name:'Sneha',x:-93,z:-6,fem:true,shirt:0xb56576},
 {name:'Vikram',x:-162,z:-98,fem:false,shirt:0x457b9d}
].map(f=>{
 const m=person({shirt:f.shirt,female:f.fem,long:true,bag:true,lanyard:true});
 m.position.set(f.x,0,f.z);m.rotation.y=0;
 return{...f,m,cd:0};
});
export function greetFriend(fr,force=false){
 const now=performance.now();
 if(!force&&now<fr.cd)return;
 fr.cd=now+12000;
 fr.m.rotation.y=Math.atan2(player.position.x-fr.m.position.x,player.position.z-fr.m.position.z);
 fr.m.userData.emote='wave';setTimeout(()=>{fr.m.userData.emote=null},2000);
 const[en,hi]=pick(FRIEND_LINES);
 sfx('pop');
 say(fr.name+': '+en,220);
 shout(en,hi,fr.fem);
}
