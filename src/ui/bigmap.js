// Full-screen interactive campus map (M) with localStorage-saved waypoint pins.
import * as THREE from 'three';
import { $ } from '../core/dom.js';
import { S } from '../core/state.js';
import { scene } from '../core/scene.js';
import { sfx } from '../audio/audio.js';
import { mapRects, places } from '../world/campus.js';
import { player, car, guards, file, beacon } from '../characters/entities.js';
import { say } from './controls.js';

// ---------- big map (M): live position, place names, click to drop pins; pins are saved between sessions ----------
const BM={x0:-215,x1:215,z0:-150,z1:42};
places.push({name:'Main Gate',x:0,z:6},{name:'Helipad',x:72,z:-30},{name:'Parking',x:-160,z:-55},{name:'Central Avenue',x:0,z:-30});

export const pinMeshes=[],bmc=$('bigmap'),bmx=bmc.getContext('2d');
function pinMesh(p){const g=new THREE.Group(),pil=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,60,8,1,true),new THREE.MeshBasicMaterial({color:0x3fe0ff,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide})),dia=new THREE.Mesh(new THREE.OctahedronGeometry(.9),new THREE.MeshBasicMaterial({color:0x3fe0ff}));
 pil.position.y=30;dia.position.y=3;g.add(pil,dia);g.position.set(p.x,0,p.z);g.userData.dia=dia;scene.add(g);return g}
export function syncPins(){pinMeshes.forEach(m=>scene.remove(m));pinMeshes.length=0;S.pins.forEach(p=>pinMeshes.push(pinMesh(p)));try{localStorage.setItem('iitb_pins',JSON.stringify(S.pins))}catch(e){}}
syncPins();
export function toggleMap(v){S.mapOpen=v===undefined?!S.mapOpen:v;bmc.style.display=S.mapOpen?'block':'none';$('mapHint').style.display=S.mapOpen?'block':'none';
 if(S.mapOpen){try{document.exitPointerLock()}catch(e){}const w=Math.min(innerWidth*.92,1100),h=Math.min(w*(BM.z1-BM.z0)/(BM.x1-BM.x0),innerHeight*.8);bmc.width=Math.round(w);bmc.height=Math.round(h)}}
const b2w=(px,py)=>({x:BM.x0+px/bmc.width*(BM.x1-BM.x0),z:BM.z0+py/bmc.height*(BM.z1-BM.z0)}),w2b=(x,z)=>[(x-BM.x0)/(BM.x1-BM.x0)*bmc.width,(z-BM.z0)/(BM.z1-BM.z0)*bmc.height];
const bmPos=e=>{const r0=bmc.getBoundingClientRect();return b2w((e.clientX-r0.left)*bmc.width/r0.width,(e.clientY-r0.top)*bmc.height/r0.height)};


export function initBigMap() {
  const miniEl = $('mini');
  if (miniEl) {
    miniEl.title = 'Click to open Big Map & mark destination (M)';
    miniEl.addEventListener('click', e => {
      e.stopPropagation();
      if (!S.introOn && !S.paused) toggleMap(true);
    });
  }
  bmc.addEventListener('mousemove',e=>{S.bmHover=bmPos(e)});
  bmc.addEventListener('click',e=>{const w=bmPos(e),near=S.pins.findIndex(p=>Math.hypot(p.x-w.x,p.z-w.z)<7);
   if(near>=0){S.pins.splice(near,1);say('Pin hata diya.',60)}else{if(S.pins.length>=5)S.pins.shift();S.pins.push({x:w.x,z:w.z});sfx('pop');say('Pin laga diya! Neeli roshni door se dikhegi.',90)}syncPins()});
  bmc.addEventListener('contextmenu',e=>{e.preventDefault();S.pins.length=0;syncPins()});
}

export function drawBigMap(){const g=bmx,W=bmc.width,H=bmc.height,sx=W/(BM.x1-BM.x0);g.fillStyle='#a9b06a';g.fillRect(0,0,W,H);
 g.strokeStyle='rgba(0,0,0,.13)';g.lineWidth=1;for(let x=-200;x<=200;x+=50){const[a]=w2b(x,0);g.beginPath();g.moveTo(a,0);g.lineTo(a,H);g.stroke()}for(let z=-150;z<=40;z+=50){const[,b]=w2b(0,z);g.beginPath();g.moveTo(0,b);g.lineTo(W,b);g.stroke()}
 mapRects.forEach(q=>{g.save();const[a,b]=w2b(q.x,q.z);g.translate(a,b);g.rotate(-q.rot);g.fillStyle='#'+q.col.toString(16).padStart(6,'0');g.fillRect(-q.w*sx/2,-q.d*sx/2,q.w*sx,q.d*sx);g.restore()});
 g.font='bold 12px Arial';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#000';g.fillStyle='#fff';places.forEach(p=>{const[a,b]=w2b(p.x,p.z);g.strokeText(p.name,a,b+4);g.fillText(p.name,a,b+4)});
 const[pa,pb]=w2b(player.position.x,player.position.z);
 let nearP=null,nd=1e9;S.pins.forEach(p=>{const d=Math.hypot(p.x-player.position.x,p.z-player.position.z);if(d<nd){nd=d;nearP=p}});
 if(nearP){const[qa,qb]=w2b(nearP.x,nearP.z);g.setLineDash([8,6]);g.strokeStyle='#0a6b86';g.lineWidth=3;g.beginPath();g.moveTo(pa,pb);g.lineTo(qa,qb);g.stroke();g.setLineDash([])}
 S.pins.forEach((p,i)=>{const[a,b]=w2b(p.x,p.z),d=Math.round(Math.hypot(p.x-player.position.x,p.z-player.position.z));g.fillStyle='#3fe0ff';g.strokeStyle='#05303c';g.lineWidth=3;g.beginPath();g.moveTo(a,b-14);g.lineTo(a+10,b);g.lineTo(a,b+14);g.lineTo(a-10,b);g.closePath();g.fill();g.stroke();
  g.fillStyle='#05303c';g.font='bold 12px Arial';g.fillText(i+1,a,b+4);g.strokeStyle='#000';g.lineWidth=3;g.fillStyle='#bff6ff';g.strokeText(d+' m',a,b-18);g.fillText(d+' m',a,b-18)});
 const t=performance.now()/1000,pr=10+(t*14%16);g.strokeStyle='rgba(255,255,255,'+(1-pr/26)+')';g.lineWidth=2;g.beginPath();g.arc(pa,pb,pr,0,6.3);g.stroke();
 g.save();g.translate(pa,pb);g.rotate(Math.atan2(Math.cos(player.rotation.y),Math.sin(player.rotation.y)));g.fillStyle='#e8392b';g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.moveTo(12,0);g.lineTo(-8,-8);g.lineTo(-5,0);g.lineTo(-8,8);g.closePath();g.fill();g.stroke();g.restore();
 if(S.bmHover){let best=null,bd=14;places.forEach(p=>{const d=Math.hypot(p.x-S.bmHover.x,p.z-S.bmHover.z);if(d<bd){bd=d;best=p}});const[ha,hb]=w2b(S.bmHover.x,S.bmHover.z);g.fillStyle='rgba(6,24,15,.85)';g.fillRect(ha+10,hb-26,150,22);g.fillStyle='#ffe9a8';g.font='12px Arial';g.textAlign='left';g.fillText((best?best.name+'  ':'')+Math.round(Math.hypot(S.bmHover.x-player.position.x,S.bmHover.z-player.position.z))+' m',ha+16,hb-11)}
 g.textAlign='left';g.fillStyle='rgba(6,24,15,.88)';g.fillRect(0,0,320,30);g.fillStyle='#e8bf55';g.font='bold 16px Impact,Arial';g.fillText('IIT BHAUTI  -  CAMPUS MAP (parody layout)',10,21);
 g.fillStyle='#0b1a14';g.font='bold 18px Impact,Arial';g.textAlign='center';g.fillText('N',W-24,24);g.beginPath();g.moveTo(W-24,28);g.lineTo(W-30,40);g.lineTo(W-18,40);g.closePath();g.fill()}
