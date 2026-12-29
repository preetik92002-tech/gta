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

// ---------- realistic cars, white/gray vans, Indian autos, club cars & yellow buses ----------
function addWheels(g,coords,rad=.42,w=.3){
 const tm=new THREE.MeshStandardMaterial({color:0x141414,roughness:.85}),rm=new THREE.MeshStandardMaterial({color:0xcbd5e1,roughness:.25,metalness:.8});
 coords.forEach(([px,pz])=>{
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,w,16),tm);tire.rotation.z=Math.PI/2;tire.position.set(px,rad,pz);tire.castShadow=true;g.add(tire);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(rad*.58,rad*.58,w+.02,12),rm);rim.rotation.z=Math.PI/2;rim.position.set(px,rad,pz);g.add(rim);
 });
}
function makeRealisticCar(col){
 const g=new THREE.Group();
 const bm=new THREE.MeshStandardMaterial({color:col,roughness:.28,metalness:.35});
 const dm=new THREE.MeshStandardMaterial({color:0x1a1d24,roughness:.6});
 const gm=new THREE.MeshStandardMaterial({color:0x7aa8c8,roughness:.1,metalness:.65});
 const hl=new THREE.MeshBasicMaterial({color:0xfff6d6}),tl=new THREE.MeshBasicMaterial({color:0xff2222});
 // lower body + sculpted hood + trunk
 const base=new THREE.Mesh(new THREE.BoxGeometry(2.05,.55,4.4),bm);base.position.y=.62;g.add(base);
 const bumperF=new THREE.Mesh(new THREE.BoxGeometry(2.08,.24,.22),dm);bumperF.position.set(0,.42,2.22);g.add(bumperF);
 const bumperR=new THREE.Mesh(new THREE.BoxGeometry(2.08,.24,.22),dm);bumperR.position.set(0,.42,-2.22);g.add(bumperR);
 const grille=new THREE.Mesh(new THREE.BoxGeometry(1.1,.22,.08),dm);grille.position.set(0,.62,2.21);g.add(grille);
 // cabin + angled windshield & rear glass
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.76,.56,2.05),bm);cabin.position.set(0,1.15,-.15);g.add(cabin);
 const wf=new THREE.Mesh(new THREE.BoxGeometry(1.66,.52,.1),gm);wf.position.set(0,1.12,.92);wf.rotation.x=-.48;g.add(wf);
 const wr=new THREE.Mesh(new THREE.BoxGeometry(1.66,.5,.1),gm);wr.position.set(0,1.12,-1.22);wr.rotation.x=.5;g.add(wr);
 const ws=new THREE.Mesh(new THREE.BoxGeometry(1.8,.38,1.55),gm);ws.position.set(0,1.16,-.15);g.add(ws);
 // mirrors, headlights, taillights, plate
 [-1.06,1.06].forEach(sx=>{const mr=new THREE.Mesh(new THREE.BoxGeometry(.16,.1,.14),bm);mr.position.set(sx,1.0,.62);g.add(mr)});
 [-.72,.72].forEach(lx=>{
  const h=new THREE.Mesh(new THREE.BoxGeometry(.34,.14,.08),hl);h.position.set(lx,.68,2.21);g.add(h);
  const t=new THREE.Mesh(new THREE.BoxGeometry(.36,.14,.08),tl);t.position.set(lx,.7,-2.21);g.add(t);
 });
 addWheels(g,[[-1.02,1.38],[1.02,1.38],[-1.02,-1.38],[1.02,-1.38]],.41,.28);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});
 return g;
}
function makeVan(col){
 const g=new THREE.Group(),bm=new THREE.MeshStandardMaterial({color:col,roughness:.38,metalness:.18}),dm=new THREE.MeshStandardMaterial({color:0x1e2229,roughness:.6}),gm=new THREE.MeshStandardMaterial({color:0x6e95b5,roughness:.12,metalness:.5});
 const body=new THREE.Mesh(new THREE.BoxGeometry(2.05,1.45,4.45),bm);body.position.y=1.12;g.add(body);
 const nose=new THREE.Mesh(new THREE.BoxGeometry(2.0,.75,.55),bm);nose.position.set(0,.78,2.35);g.add(nose);
 const wf=new THREE.Mesh(new THREE.BoxGeometry(1.82,.62,.08),gm);wf.position.set(0,1.42,2.24);wf.rotation.x=-.28;g.add(wf);
 const ws=new THREE.Mesh(new THREE.BoxGeometry(2.08,.56,2.9),gm);ws.position.set(0,1.45,-.45);g.add(ws);
 const rack=new THREE.Mesh(new THREE.BoxGeometry(1.6,.08,2.8),dm);rack.position.set(0,1.88,-.3);g.add(rack);
 [-.72,.72].forEach(lx=>{
  const h=new THREE.Mesh(new THREE.BoxGeometry(.32,.16,.06),new THREE.MeshBasicMaterial({color:0xfff6d6}));h.position.set(lx,.76,2.63);g.add(h);
  const t=new THREE.Mesh(new THREE.BoxGeometry(.26,.22,.06),new THREE.MeshBasicMaterial({color:0xff2222}));t.position.set(lx,.82,-2.23);g.add(t);
 });
 addWheels(g,[[-1.02,1.48],[1.02,1.48],[-1.02,-1.38],[1.02,-1.38]],.42,.28);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}
function makeAuto(){
 const g=new THREE.Group(),gm=new THREE.MeshStandardMaterial({color:0x15803d,roughness:.4}),ym=new THREE.MeshStandardMaterial({color:0xfacc15,roughness:.35}),bm=new THREE.MeshStandardMaterial({color:0x18181b,roughness:.75}),gl=new THREE.MeshStandardMaterial({color:0x93c5fd,roughness:.1,metalness:.4});
 const base=new THREE.Mesh(new THREE.BoxGeometry(1.38,.45,2.4),gm);base.position.y=.52;g.add(base);
 const nose=new THREE.Mesh(new THREE.CylinderGeometry(.32,.56,.85,8),ym);nose.position.set(0,.85,1.15);g.add(nose);
 const hood=new THREE.Mesh(new THREE.BoxGeometry(1.36,.78,1.85),bm);hood.position.set(0,1.35,-.25);g.add(hood);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(1.4,.12,2.1),ym);roof.position.set(0,1.76,-.15);g.add(roof);
 const wf=new THREE.Mesh(new THREE.BoxGeometry(1.1,.5,.06),gl);wf.position.set(0,1.4,1.02);wf.rotation.x=-.25;g.add(wf);
 const hl=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.08,10),new THREE.MeshBasicMaterial({color:0xfff6d6}));hl.rotation.x=Math.PI/2;hl.position.set(0,.82,1.56);g.add(hl);
 addWheels(g,[[0,1.2],[-.72,-.85],[.72,-.85]],.32,.2);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}

export const car=makeRealisticCar(0xdc2626);
car.position.set(12,0,12);car.userData={name:'Red Sports Car',white:false,home:[12,12,Math.PI]};scene.add(car);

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
export const clubCars=[makeClubCar(-12.5,-18,Math.PI),makeClubCar(12.5,-32,0),makeClubCar(95,-54,Math.PI/2),makeClubCar(-135,-54,0)];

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
const parkedVan=makeVan(0xf4f6f8);parkedVan.position.set(24,0,12);parkedVan.rotation.y=Math.PI;parkedVan.userData={name:'White Van',white:true,home:[24,12,Math.PI]};scene.add(parkedVan);
const parkedAuto=makeAuto();parkedAuto.position.set(-16,0,11);parkedAuto.rotation.y=Math.PI/2;parkedAuto.userData={name:'Indian Auto',auto:true,home:[-16,11,Math.PI/2]};scene.add(parkedAuto);
export const vehicles=[car,...clubCars,...buses,parkedVan,parkedAuto];

// ---------- moving two-way Kanpur highway traffic: realistic cars, white/gray vans, Indian autos & yellow buses ----------
const T_COLS=[0xffffff,0x2563eb,0xdc2626,0x94a3b8,0x1e293b,0x16a34a];
export const highwayTraffic=[];
for(let i=0;i<16;i++){
 const dir=i%2===0?1:-1;
 const lane=dir===1?(i%4===0?24.4:26.8):(i%4===1?16.8:19.2);
 const x=-235+i*30;
 const kind=i%5;
 let m,isBus=false;
 if(kind===0){m=makeBus(x,lane,dir===1?Math.PI/2:-Math.PI/2);isBus=true}
 else if(kind===1){m=makeVan(i%2===0?0xf4f6f8:0x94a3b8);scene.add(m)}
 else if(kind===2){m=makeAuto();scene.add(m)}
 else{m=makeRealisticCar(T_COLS[i%T_COLS.length]);scene.add(m)}
 m.position.set(x,0,lane);m.rotation.y=dir===1?Math.PI/2:-Math.PI/2;
 highwayTraffic.push({m,dir,sp:isBus?.22+Math.random()*.06:kind===2?.25+Math.random()*.06:.32+Math.random()*.12,isBus,z:lane});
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
export const SHOUTS=[
 ['Ruko! Pakdo usse!','रुको! पकड़ो उसे!'],
 ['Oye! Attendance dikha!','ओए! अटेंडेंस दिखा!'],
 ['Stop right there, student!','रुको वहीं, स्टूडेंट!'],
 ['Assignment copy karta hai?!','असाइनमेंट कॉपी करता है?!'],
 ['ID card dikha warna fine!','आईडी कार्ड दिखा वरना फाइन!'],
 ['Director sahab ko call karun kya?!','डायरेक्टर साहब को कॉल करूं क्या?!'],
 ['Bhaag mat! Hostel me bhi pakad lunga!','भाग मत! हॉस्टल में भी पकड़ लूंगा!']
];
const GUARD_LINES=[
 ['Beta aapki class kahan hai?','बेटा, आपकी क्लास कहाँ है?'],
 ['Attendance kitni hai tumhari?!','अटेंडेंस कितनी है तुम्हारी?!'],
 ['ID card dikha! Gate pass kahan hai?','आईडी कार्ड दिखा! गेट पास कहाँ है?'],
 ['Oye hero, gale me ID card kahan latka hai?!','ओए हीरो, गले में आईडी कार्ड कहाँ लटका है?!'],
 ['Baal katwa ke aao, college hai ye Bollywood nahi!','बाल कटवा के आओ, कॉलेज है ये बॉलीवुड नहीं!'],
 ['Hostel me jaake padhai kar, yahan kyun ghoom raha hai?!','हॉस्टल में जाके पढ़ाई कर, यहाँ क्यों घूम रहा है?!'],
 ['Camera dekh raha hai, seedhe chalo!','कैमरा देख रहा है, सीधे चलो!'],
 ['Bunk maar ke kahan ja rahe ho, hero?!','बंक मार के कहाँ जा रहे हो, हीरो?!'],
 ['Gate pe selfie lena mana hai, aage badho!','गेट पे सेल्फी लेना मना है, आगे बढ़ो!'],
 ['Parking me gaadi seedhi lagao, VIP ho kya?!','पार्किंग में गाड़ी सीधी लगाओ, वीआईपी हो क्या?!'],
 ['Chai peene aaye ho ya padhne?!','चाय पीने आए हो या पढ़ने?!'],
 ['Security check! Bag me samosa to nahi chhupa rakha?','सिक्योरिटी चेक! बैग में समोसा तो नहीं छुपा रखा?'],
 ['Entry register me sign kiya kya?!','एंट्री रजिस्टर में साइन किया क्या?!']
];
const PATROL_SHOUTS=[
 ['Attention students! Bina ID card ke ghoomna mana hai!','अटेंशन स्टूडेंट्स! बिना आईडी कार्ड के घूमना मना है!'],
 ['Oye! 62 percent attendance wale, class me jaao warna fine!','ओए! बासठ परसेंट अटेंडेंस वाले, क्लास में जाओ वरना फाइन!'],
 ['Canteen me samosa baad me khana, pehle lecture attend karo!','कैंटीन में समोसा बाद में खाना, पहले लेक्चर अटेंड करो!'],
 ['Guard Patrol on duty! Director sahab sab dekh rahe hain!','गार्ड पेट्रोल ऑन ड्यूटी! डायरेक्टर साहब सब देख रहे हैं!'],
 ['Chutti nahi hui abhi, wapas academic block me jaao!','छुट्टी नहीं हुई अभी, वापस एकेडमिक ब्लॉक में जाओ!']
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
 guard([[-7,4.5],[7,4.5],[7,10.2],[-7,10.2]]),
 guard([[-12,-8],[-12,-50],[12,-50],[12,-8]],true),
 guard([[-70,-52],[70,-52],[70,-58],[-70,-58]]),
 guard([[-12,-80],[12,-80],[12,-87],[-12,-87]]),
 guard([[40,-15],[110,-15],[110,-45],[40,-45]],true),
 guard([[-10,-95],[10,-95],[10,-101],[-10,-101]]),
 guard([[135,-64],[175,-64],[175,-60],[135,-60]])];

// ---------- Guard Security Patrol Vehicle with flashing siren + megaphone voice-over ----------
export const guardPatrol=(()=>{
 const g=new THREE.Group();
 const bm=new THREE.MeshStandardMaterial({color:0x1e3a8a,roughness:.35,metalness:.25});
 const wm=new THREE.MeshStandardMaterial({color:0xf8fafc,roughness:.35});
 const gm=new THREE.MeshStandardMaterial({color:0x7aa8c8,roughness:.12,metalness:.6});
 const base=new THREE.Mesh(new THREE.BoxGeometry(2.15,.65,4.4),bm);base.position.y=.65;g.add(base);
 const cab=new THREE.Mesh(new THREE.BoxGeometry(1.9,.65,2.2),wm);cab.position.set(0,1.25,-.1);g.add(cab);
 const win=new THREE.Mesh(new THREE.BoxGeometry(1.94,.42,1.9),gm);win.position.set(0,1.26,-.1);g.add(win);
 const ledR=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.24),new THREE.MeshBasicMaterial({color:0xff2222}));ledR.position.set(-.32,1.65,-.1);g.add(ledR);
 const ledB=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.24),new THREE.MeshBasicMaterial({color:0x2288ff}));ledB.position.set(.32,1.65,-.1);g.add(ledB);
 addWheels(g,[[-1.08,1.38],[1.08,1.38],[-1.08,-1.38],[1.08,-1.38]],.42,.28);
 const drv=person({shirt:0x1f55c4,cap:0x1f55c4,mustache:true});drv.position.set(-.35,.32,.1);g.add(drv);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});
 const pts=[[-12.5,-8],[-12.5,-54],[46,-54],[46,-16],[12.5,-16],[12.5,-8]];
 g.position.set(pts[0][0],0,pts[0][1]);scene.add(g);
 return{m:g,pts,i:1,ledR,ledB,shoutCD:0};
})();
export function stepGuardPatrol(k){
 const gp=guardPatrol,p=gp.m.position,t=gp.pts[gp.i];
 const dx=t[0]-p.x,dz=t[1]-p.z,dd=Math.hypot(dx,dz);
 if(dd<1.4){gp.i=(gp.i+1)%gp.pts.length}
 else{const an=Math.atan2(dx,dz);p.x+=Math.sin(an)*.11*k;p.z+=Math.cos(an)*.11*k;gp.m.rotation.y=an}
 const fl=Math.floor(performance.now()/220)%2===0;
 gp.ledR.material.color.setHex(fl?0xff2222:0x330808);
 gp.ledB.material.color.setHex(fl?0x081833:0x2288ff);
 const now=performance.now();
 if(!S.introOn&&S.state==='play'&&d2(p,player.position)<16&&now>gp.shoutCD){
  gp.shoutCD=now+11000;
  const[en,hi]=pick(PATROL_SHOUTS);
  sfx('whistle');say('Guard Patrol Jeep: '+en,220);shout(en,hi,false);
 }
}
// ---------- pedestrians & teachers (10 unique: 5 male + 5 female, first 4 are teachers) ----------
export const peds=[];const cols=[0x3d5a80,0xa23e48,0x5b8a72,0xc9a227,0x6d597a,0xe5e5e5,0x2f4858,0xb56576,0x8a5a44,0x4a6fa5];
export function rpt(){let x,z;do{x=(Math.random()-.5)*260;z=-52+Math.random()*52}while(blocked(x,z,2)||inHall(x,z,3));return[x,z]}
for(let i=0;i<10;i++){const isTeacher=i<4;const m=person({shirt:isTeacher?0x2b3a4a:cols[i%cols.length],female:i%2===1,long:isTeacher||Math.random()<.3,bag:!isTeacher&&Math.random()<.65,lanyard:true,glasses:isTeacher||Math.random()<.18,vest:isTeacher});const[x,z]=rpt();m.position.set(x,0,z);peds.push({m,tx:x,tz:z,down:0,role:isTeacher?'teacher':'student'})}

// ---------- incoming students: 4 unique students (2 male + 2 female) who scan face at Metro turnstile ----------
export const arrivingPeds=[];
for(let i=0;i<4;i++){
 const side=i%2===0?-1:1,lane=side*12.5;
 const m=person({shirt:cols[(i+3)%cols.length],female:i%2===1,long:true,bag:true,lanyard:true});
 m.position.set(side*(3.2+i*1.1),0,11.5+i*2.4);
 arrivingPeds.push({m,side,lane,wp:0,scanT:0,down:0});
}
// ---------- cafe friends: 4 unique friends (2 male + 2 female) at cafes ----------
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
 {name:'Sneha',x:-93,z:-6,fem:true,shirt:0xb56576}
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
