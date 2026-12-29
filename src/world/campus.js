// Procedural textures, campus buildings, enterable interiors, roads, foliage, and world collision.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from '../core/scene.js';

// ---------- textures ----------
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]}
function mkTex(c){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
const brickTex=(()=>{const[c,g]=cv(128,128);g.fillStyle='#a4492f';g.fillRect(0,0,128,128);g.strokeStyle='#7d3622';g.lineWidth=2;
 for(let y=0;y<128;y+=8){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke();for(let x=(y/8%2)*8;x<128;x+=16){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+8);g.stroke()}}
 g.fillStyle='#2a1a16';g.fillRect(56,36,12,56);g.fillRect(16,36,6,56);g.fillRect(106,36,6,56);return mkTex(c)})();
const solarTex=(()=>{const[c,g]=cv(128,128);g.fillStyle='#1b3d8f';g.fillRect(0,0,128,128);g.strokeStyle='#8fb0e8';g.lineWidth=2;for(let i=0;i<=128;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i,128);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(128,i);g.stroke()}return mkTex(c)})();
const jaaliTex=(()=>{const[c,g]=cv(64,64);g.fillStyle='#e8dcc4';g.fillRect(0,0,64,64);g.strokeStyle='#8a7a60';g.lineWidth=3;g.strokeRect(6,6,52,52);g.strokeRect(18,18,28,28);return mkTex(c)})();
const glassMat=new THREE.MeshStandardMaterial({color:0x7aa8c8,roughness:.12,metalness:.5});
function tm(tex,rx,ry){const t=tex.clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new THREE.MeshStandardMaterial({map:t,roughness:.9})}
// procedural speckle textures (grass, asphalt, paving, soil) so surfaces are not flat colour
function speck(base,vary,n,tile){const[c,g]=cv(256,256);g.fillStyle='rgb('+base.join(',')+')';g.fillRect(0,0,256,256);
 for(let i=0;i<n;i++){const v=(Math.random()-.5)*vary*2;g.fillStyle='rgba('+base.map(b=>Math.max(0,Math.min(255,b+v)|0)).join(',')+','+(.25+Math.random()*.4)+')';const s=1+Math.random()*3;g.fillRect(Math.random()*256,Math.random()*256,s,s*(Math.random()<.5?1:2.5))}
 if(tile){g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=2;for(let i=0;i<=256;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,256);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(256,i);g.stroke()}}
 const t=mkTex(c);t.anisotropy=4;return t}
const grassTex=speck([62,142,58],34,14000),roadTex=speck([62,62,66],12,9000),paveTex=speck([186,178,162],10,5000,true),soilTex=speck([150,158,92],28,12000);
// ---------- world data ----------
export const boxes=[]; export const mapRects=[];
function flat(x,z,w,d,col,y=.03,tx){let mat;if(tx){const t=tx.clone();t.needsUpdate=true;t.repeat.set(w/9,d/9);mat=new THREE.MeshStandardMaterial({map:t,roughness:1})}else mat=new THREE.MeshStandardMaterial({color:col,roughness:.95});
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);mapRects.push({x,z,w,d,rot:0,col});return m}
function label(t,sc=1){const[c,g]=cv(512,96);g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,0,512,96);g.fillStyle='#fff';g.font='bold 40px Arial';g.textAlign='center';g.fillText(t,256,62);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(16*sc,3*sc,1);s.renderOrder=5;return s}
function bld(name,x,z,w,d,h,o={}){
 const rot=o.rot||0,gp=new THREE.Group();gp.position.set(x,0,z);gp.rotation.y=rot;
 let sideX,sideZ;
 if(o.color!=null){sideX=sideZ=new THREE.MeshStandardMaterial({color:o.color})}else{sideX=tm(brickTex,d/6,h/5);sideZ=tm(brickTex,w/6,h/5)}
 const roof=o.solar?tm(solarTex,w/4,d/4):new THREE.MeshStandardMaterial({color:o.roof||0xb9a58a});
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),[sideX,sideX,roof,roof,sideZ,sideZ]);m.position.y=h/2;m.castShadow=m.receiveShadow=true;gp.add(m);scene.add(gp);
 if(o.label){const l=label(o.label);l.position.set(x,h+4,z);scene.add(l)}
 const solid=o.solid!==false;boxes.push({x,z,w,d,rot,solid});mapRects.push({x,z,w,d,rot,col:o.color!=null?o.color:0xa4492f});return gp}
// ---------- enterable buildings: hollow shells with doors, corridors, classrooms, library, canteen, director's office ----------
export const cafes=[]; export const halls=[]; export const places=[]; export const seatDefs=[]; const elevs=[]; const IM={}; export const inHall=(x,z,m=0)=>halls.some(hh=>Math.abs(x-hh.x)<hh.w/2+m&&Math.abs(z-hh.z)<hh.d/2+m);
export function floorHeightAt(x,z,curY=0){
 let best=0;
 for(const e of elevs){
  if(x>=e.x0&&x<=e.x1&&z>=e.z0&&z<=e.z1){
   if(e.type==='stair'){
    const t=Math.max(0,Math.min(1,(e.z1-z)/Math.max(.1,e.z1-e.z0)));
    const h=e.y0+(e.y1-e.y0)*t;
    if(curY>=h-.9)best=Math.max(best,h);
   }else if(curY>=e.y-1.1){best=Math.max(best,e.y)}
  }
 }
 return best;
}
const tileTex=speck([206,201,188],8,3500,true);
function mkIM(){const M=(c,r=.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
 Object.assign(IM,{plaster:M(0xe9e2cf),floor:new THREE.MeshStandardMaterial({map:tileTex,roughness:.45}),wood:M(0x8a5a32,.7),board:M(0x1f4a35,.8),metal:M(0x5a5f66,.5),dark:M(0x2a2a30),red:M(0xa83232),book:M(0x7a4a2a),
  light:new THREE.MeshBasicMaterial({color:0xfff2cf}),yellow:M(0xd9b44a,.5),paper:M(0xf2eed8),screen:new THREE.MeshBasicMaterial({color:0x6fb6ff})})}
function hbld(kind,x,z,w,d,h,o={}){
 if(!IM.plaster)mkIM();
 const T=.4,H=3.6,zs=z+d/2,Di=o.depthIn||d,zn=zs-Di,xl=x-w/2,xr=x+w/2,F={},gw=3.6;
 const ext=o.color!=null?new THREE.MeshStandardMaterial({color:o.color,roughness:.9}):null;
 const fb=(k,bw,bh,bd,px,py,pz)=>{const g=new THREE.BoxGeometry(bw,bh,bd);g.translate(px,py,pz);(F[k]=F[k]||[]).push(g)};
 const wall=(x0,z0,x1,z1,t,hh=H)=>{const ww=Math.abs(x1-x0),dd=Math.abs(z1-z0),cx=(x0+x1)/2,cz=(z0+z1)/2;if(ww<.01||dd<.01)return;
  const m=new THREE.Mesh(new THREE.BoxGeometry(ww,hh,dd),t=='ext'?(ext||tm(brickTex,Math.max(ww,dd)/6,hh/5)):IM.plaster);
  m.position.set(cx,hh/2,cz);m.castShadow=m.receiveShadow=true;scene.add(m);boxes.push({x:cx,z:cz,w:ww,d:dd,rot:0,solid:true,yTop:t==='in'?hh:0})};
 const sign=(txt,sw,sh,bg,fg,px,py,pz,ry)=>{const[c,g]=cv(512,Math.round(512*sh/sw));g.fillStyle=typeof bg=='number'?'#'+bg.toString(16).padStart(6,'0'):bg;g.fillRect(0,0,c.width,c.height);g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(6,6,c.width-12,c.height-12);g.fillStyle=fg;g.font='bold '+Math.floor(c.height*.5)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,c.width/2,c.height/2+2,c.width-30);const m=new THREE.Mesh(new THREE.PlaneGeometry(sw,sh),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(px,py,pz);m.rotation.y=ry;scene.add(m)};
 const desk=(px,pz)=>{fb('wood',.9,.06,.5,px,.75,pz);fb('metal',.06,.72,.06,px-.4,.37,pz);fb('metal',.06,.72,.06,px+.4,.37,pz);fb('wood',.9,.05,.32,px,.45,pz+.55)};
 // exterior shell, front door facing south (+z)
 wall(xl,zs-T,x-gw/2,zs,'ext');wall(x+gw/2,zs-T,xr,zs,'ext');wall(xl,zn,xr,zn+T,'ext');wall(xl,zn+T,xl+T,zs-T,'ext');wall(xr-T,zn+T,xr,zs-T,'ext');
 {const l=new THREE.Mesh(new THREE.BoxGeometry(gw,H-2.8,T),ext||tm(brickTex,gw/6,.3));l.position.set(x,2.8+(H-2.8)/2,zs-T/2);scene.add(l)}
 if(Di<d){const m=new THREE.Mesh(new THREE.BoxGeometry(w,H,d-Di),ext||tm(brickTex,w/6,H/5));m.position.set(x,H/2,z-d/2+(d-Di)/2);m.castShadow=m.receiveShadow=true;scene.add(m);boxes.push({x,z:z-d/2+(d-Di)/2,w,d:d-Di,rot:0,solid:true})}
 {const sx=ext||tm(brickTex,d/6,(h-H)/5),sz=ext||tm(brickTex,w/6,(h-H)/5),roof=o.solar?tm(solarTex,w/4,d/4):new THREE.MeshStandardMaterial({color:o.roof||0xb9a58a,roughness:.9});
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h-H,d),[sx,sx,roof,IM.plaster,sz,sz]);m.position.set(x,H+(h-H)/2,z);m.castShadow=m.receiveShadow=true;scene.add(m)}
 {const ft=tileTex.clone();ft.needsUpdate=true;ft.repeat.set((w-2*T)/3,(Di-2*T)/3);const f=new THREE.Mesh(new THREE.PlaneGeometry(w-2*T,Di-2*T),new THREE.MeshStandardMaterial({map:ft,roughness:.45}));f.rotation.x=-Math.PI/2;f.position.set(x,.12,zs-Di/2);f.receiveShadow=true;scene.add(f)}
 const ix0=xl+T,ix1=xr-T,izn=zn+T,izs=zs-T;
 {const gm=new THREE.MeshStandardMaterial({color:0x6a8fb0,roughness:.1,metalness:.6,emissive:0x0a1520});for(let px=xl+3.5;px<xr-2;px+=5.5){if(Math.abs(px-x)<gw/2+1.6)continue;for(const[zz,ry]of[[zs+.03,0],[zs-T-.03,Math.PI]]){const g=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.2),gm);g.position.set(px,1.9,zz);g.rotation.y=ry;scene.add(g)}}}
 if(o.sign)sign(o.sign,Math.min(10,w*.4),.9,0x1c4a35,'#ffe9a8',x-gw/2-Math.min(10,w*.4)/2-.8,2.9,zs+.03,0);
 if(h>=7.5){
  const gm2=new THREE.MeshStandardMaterial({color:0x6a8fb0,roughness:.12,metalness:.65,emissive:0x0a1826});
  const bandM=new THREE.MeshStandardMaterial({color:0xd8ccb8,roughness:.85});
  for(let fy=H;fy<h-1.5;fy+=3.6){
   const ledge=new THREE.Mesh(new THREE.BoxGeometry(w+.35,.28,d+.35),bandM);
   ledge.position.set(x,fy,z);ledge.castShadow=ledge.receiveShadow=true;scene.add(ledge);
   for(let px=xl+3.2;px<xr-2.2;px+=5.2){
    const wg=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.5),gm2);
    wg.position.set(px,fy+1.8,zs+.04);scene.add(wg);
   }
  }
 }
 const lights=(zA,zB,step=7)=>{for(let lx=ix0+4;lx<ix1;lx+=step)for(let lz=zA;lz<=zB;lz+=step)fb('light',1.7,.05,.5,lx,H-.04,lz)};
 if(kind=='class'){const Cd=3.6,zp=izs-Cd,n=Math.max(2,Math.floor((w-2*T)/6.2)),rw=(w-2*T)/n,rzn=izn,rzs=zp-T,dg=2.6,types=['class','class','lab','class','class','lab','class','seminar'];
  for(let i=0;i<n;i++){const rx0=ix0+i*rw,rx1=rx0+rw,rc=(rx0+rx1)/2,ty=types[i%types.length],rzc=(rzn+rzs)/2;
   wall(rx0,zp-T,rc-dg/2,zp,'in');wall(rc+dg/2,zp-T,rx1,zp,'in');if(i<n-1)wall(rx1-T/2,rzn,rx1+T/2,zp-T,'in');
   sign(ty=='lab'?'LAB '+(i+1):ty=='seminar'?'SEMINAR HALL':'ROOM '+(101+i),1.5,.34,ty=='lab'?0x1d3f6b:0x1c4a35,'#ffe9a8',rc,2.75,zp+.04,0);
   fb('dark',.1,2.4,.1,rc-dg/2,1.2,zp-T/2);fb('dark',.1,2.4,.1,rc+dg/2,1.2,zp-T/2);
   fb('metal',1.1,.03,.12,rc,H-.35,rzc);fb('metal',.12,.03,1.1,rc,H-.35,rzc);fb('dark',.15,.3,.15,rc,H-.2,rzc);fb('light',1.6,.05,.4,rc,H-.04,rzc-1.4);fb('light',1.6,.05,.4,rc,H-.04,rzc+1.4);
   fb('metal',.3,.3,.3,rx1-.5,H-.6,rzn+.5);fb('dark',.3,.35,.08,rx0+.4,2.3,rzn+.1);   // speaker, wall clock block
   if(ty=='class'){const filled=Math.random()<.55;if(filled)seatDefs.push({x:rc+1.4,z:rzn+1.4,ry:0,clip:'talk',role:'t'});fb('board',rw*.62,1.3,.07,rc,1.75,rzn+.05);fb('paper',rw*.3,.9,.03,rx0+.7,1.7,rzn+.05);fb('wood',1.5,.08,.7,rc,.78,rzn+1.7);fb('wood',1.4,.7,.6,rc,.4,rzn+1.7);fb('dark',.5,.5,.5,rc,.28,rzn+2.5);fb('dark',.35,.3,.3,rc-.8,.82,rzn+1.7);
    fb('metal',.4,.12,.4,rc,H-.5,rzc+.5);fb('paper',.35,.04,.28,rc-.3,.83,rzn+1.6);
    for(let r=0;r<3;r++)for(let c=0;c<2;c++){const px=rc+(c-.5)*2.3,pz=rzn+3.2+r*1.45;desk(px,pz);if(filled&&Math.random()<.7)seatDefs.push({x:px,z:pz+.55,ry:Math.PI,clip:'sit_table_idle',role:'s'})}fb('red',.5,.9,.5,rx1-.45,.45,rzs-.3)}
   if(ty=='lab'){fb('wood',rw-.8,.06,.8,rc,.8,rzn+1.2);fb('wood',rw-.8,.06,.8,rc,.8,rzn+3.2);fb('metal',rw-.8,.78,.7,rc,.39,rzn+1.2);fb('metal',rw-.8,.78,.7,rc,.39,rzn+3.2);
    for(let c=0;c<3;c++){const px=rc+(c-1)*1.7;fb('dark',.5,.35,.05,px,1.05,rzn+1.0);fb('screen',.44,.28,.02,px,1.05,rzn+1.03);fb('dark',.5,.35,.05,px,1.05,rzn+3.0);fb('screen',.44,.28,.02,px,1.05,rzn+3.03);fb('dark',.45,.4,.45,px,.25,rzn+1.9);fb('dark',.45,.4,.45,px,.25,rzn+3.9);if(Math.random()<.35)seatDefs.push({x:px,z:rzn+1.9,ry:Math.PI,clip:'sit_table_idle',role:'s'});if(Math.random()<.35)seatDefs.push({x:px,z:rzn+3.9,ry:Math.PI,clip:'sit_table_idle',role:'s'})}
    fb('dark',.8,2,.8,rx1-.6,1,rzn+.6);fb('screen',.5,.05,.02,rx1-.6,1.6,rzn+1.02);fb('board',rw*.5,1,.07,rc,2.0,rzn+.05)}
   if(ty=='seminar'){fb('paper',rw*.7,1.9,.05,rc,1.9,rzn+.05);fb('wood',rw-1,.25,1.6,rc,.12,rzn+1.2);fb('wood',1,.08,.6,rc+1.4,.8,rzn+1.2);fb('dark',.4,.3,.5,rc,H-.6,rzc-.5);
    for(let r=0;r<3;r++)for(let c=0;c<4;c++){const px=rc+(c-1.5)*1.2,pz=rzn+3.4+r*1.1;fb('dark',.5,.08,.5,px,.5,pz);fb('dark',.5,.5,.08,px,.78,pz+.22);fb('metal',.06,.5,.06,px,.25,pz)}}}
  for(let lx=ix0+3;lx<ix1;lx+=7)fb('light',1.6,.05,.45,lx,H-.04,(zp+izs)/2);
  for(let k=-1;k<=1;k+=2)fb('board',2.6,1.1,.05,x+k*(w/2-6),1.7,izs-.03);
  for(let lx=ix0+2;lx<ix1-2;lx+=11){if(Math.abs(lx-x)<gw/2+1.8)continue;fb('metal',.5,1.8,.6,lx,.9,izs-.4);fb('metal',.5,1.8,.6,lx+.55,.9,izs-.4)}   // lockers along the corridor wall (clear of front entrance)
  fb('screen',.5,1.1,.5,ix0+1,.55,zp+.5);fb('metal',.5,.2,.5,ix0+1,1.2,zp+.5);   // water cooler
  fb('dark',2,.45,.6,ix1-3,.25,zp+.6);fb('dark',2,.45,.6,ix0+5,.25,zp+.6);   // corridor benches
  // Walkable staircase + Floor 2 mezzanine inside Academic Block A & B
  const csx0=ix1-4.8,csx1=ix1-.8,csz0=izs-7.8,csz1=izs-1.2,cfh=3.8;
  for(let st=0;st<12;st++){const f=(st+.5)/12,sy=f*cfh,sz=csz1-(csz1-csz0)*f;fb('metal',3.6,.22,(csz1-csz0)/11,(csx0+csx1)/2,sy-.1,sz)}
  elevs.push({type:'stair',x0:csx0-.4,x1:csx1+.4,z0:csz0-.4,z1:csz1+.4,y0:.12,y1:cfh});
  fb('wood',w-2*T,.24,5.2,x,cfh-.12,izn+2.8);
  fb('metal',w-2*T,.95,.08,x,cfh+.48,izn+5.4);
  for(let dx=ix0+5;dx<ix1-6;dx+=8){fb('wood',2.2,.08,1,dx,cfh+.76,izn+2.2);fb('metal',.08,.72,.08,dx-.9,cfh+.37,izn+2.2);fb('metal',.08,.72,.08,dx+.9,cfh+.37,izn+2.2)}
  sign('FLOOR 2  •  PROJECT LABS & SEMINAR DECK',9,.7,0x1c4a35,'#ffe9a8',x,cfh+2.2,izn+5.35,0);
  elevs.push({type:'slab',x0:ix0,x1:ix1,z0:izn,z1:izn+5.8,y:cfh});
 }
 if(kind=='library'){
  for(let row=0;row<3;row++){const sz=izn+2.2+row*4.8;for(let sx=ix0+6;sx<ix1-4;sx+=12){fb('wood',9,2.3,.5,sx,1.15,sz);for(let lv=0;lv<3;lv++)fb('book',8.6,.42,.44,sx,.5+lv*.7,sz+.04)}}
  for(const side of[-1,1])for(let k=1;k<=3;k++){const tx=x+side*k*7.5,tz=izs-4.2;fb('wood',3,.06,1.2,tx,.76,tz);fb('metal',.08,.72,.08,tx-1.3,.37,tz);fb('metal',.08,.72,.08,tx+1.3,.37,tz);fb('dark',.5,.45,.5,tx-.6,.25,tz+1);fb('dark',.5,.45,.5,tx+.6,.25,tz+1)}
  fb('wood',5,1.1,1,xr-7,.55,izs-2.2);fb('screen',.6,.4,.05,xr-7,1.3,izs-2.4);
  // Walkable staircase + Floor 2 reading mezzanine inside Central Library
  const lsx0=ix0+.8,lsx1=ix0+4.8,lsz0=izs-8,lsz1=izs-1.2,lfh=3.8;
  for(let st=0;st<12;st++){const f=(st+.5)/12,sy=f*lfh,sz=lsz1-(lsz1-lsz0)*f;fb('metal',3.6,.22,(lsz1-lsz0)/11,(lsx0+lsx1)/2,sy-.1,sz)}
  elevs.push({type:'stair',x0:lsx0-.4,x1:lsx1+.4,z0:lsz0-.4,z1:lsz1+.4,y0:.12,y1:lfh});
  fb('wood',w-2*T,.24,5.4,x,lfh-.12,izn+2.9);
  fb('metal',w-2*T,.95,.08,x,lfh+.48,izn+5.6);
  for(let sx=ix0+8;sx<ix1-6;sx+=11){fb('wood',6,1.8,.5,sx,lfh+.9,izn+1.2);fb('book',5.6,.4,.42,sx,lfh+1.3,izn+1.24)}
  sign('FLOOR 2  •  SILENT STUDY & ARCHIVES',9,.7,0x1c4a35,'#ffe9a8',x,lfh+2.2,izn+5.55,0);
  elevs.push({type:'slab',x0:ix0,x1:ix1,z0:izn,z1:izn+6,y:lfh});
  lights(izn+3,izs-1,6)}
 if(kind=='canteen'){
  // Air-conditioned canteen + cafe (PSIT lists an "air conditioned hygienic canteen and cafeteria"); layout here is a game design, not a survey.
  const live=[['TANDOOR & SNACKS',0xb5541c],['SOUTH INDIAN',0x2f7d4f],['CHINESE & ROLLS',0x9c2f2f],['CHAI - SAMOSA - MAGGI',0x7a5a1c]];
  live.forEach((q,i)=>{const cx=ix0+7.5+i*13.2;fb('metal',9,1,1.2,cx,.5,izn+2.6);fb('wood',9.2,.06,1.5,cx,1.03,izn+2.6);fb('screen',9,.45,.04,cx,1.35,izn+3.1);fb('dark',9,1.8,.7,cx,.9,izn+.9);sign(q[0],8,1,q[1],'#fff6d8',cx,2.9,izn+.06,0)});
  // cafe corner (west, front): L counter, coffee machine, menu board, high tables and stools
  const cx0=ix0+1.5,cz0=izs-9;fb('wood',6,1.05,1.2,cx0+3.2,.52,cz0);fb('wood',1.2,1.05,4,cx0+.6,.52,cz0+2.6);fb('dark',.7,.55,.6,cx0+2.4,1.3,cz0);fb('metal',.5,.4,.45,cx0+3.9,1.25,cz0);fb('screen',.9,.9,.05,cx0+3.2,1.9,cz0-.55);
  sign('CAFE  -  COFFEE & COLD DRINKS',6,1,0x3b2418,'#ffd9a0',cx0+3.2,2.8,cz0-.62,0);
  for(let k=0;k<3;k++){const tx=cx0+4+k*3.4,tz=izs-3.2;fb('metal',.9,.05,.9,tx,1.05,tz);fb('metal',.08,1,.08,tx,.5,tz);fb('dark',.4,.05,.4,tx-.8,.7,tz);fb('dark',.4,.05,.4,tx+.8,.7,tz);fb('dark',.08,.7,.08,tx-.8,.35,tz);fb('dark',.08,.7,.08,tx+.8,.35,tz)}
  // billing counter by the door
  fb('wood',3.4,1,.9,x+6,.5,izs-2.6);fb('screen',.5,.35,.05,x+6,1.25,izs-2.8);sign('BILLING',2.4,.6,0x1f3d2c,'#ffffff',x+6,2.3,izs-3.1,Math.PI);
  // dining hall
  for(let c=0;c<5;c++)for(let r=0;r<3;r++){const tx=ix0+19+c*7.4,tz=izn+7.4+r*2.9;fb('wood',3,.06,1,tx,.76,tz);fb('metal',.08,.72,.08,tx-1.3,.37,tz);fb('metal',.08,.72,.08,tx+1.3,.37,tz);fb('wood',3,.06,.4,tx,.46,tz-.85);fb('wood',3,.06,.4,tx,.46,tz+.85);for(const[sz,sry]of[[tz-.85,0],[tz+.85,Math.PI]])for(const so of[-.9,.9])if(Math.random()<.4)seatDefs.push({x:tx+so,z:sz,ry:sry,clip:Math.random()<.5?'sit_table_idle':'drink',role:'s'})}
  // AC cassettes, wall AC units, wash basin and bins
  for(let ax=ix0+8;ax<ix1;ax+=11)for(const az of[izn+6,izs-4]){fb('paper',1.1,.22,1.1,ax,H-.12,az);fb('dark',.9,.02,.9,ax,H-.24,az)}
  for(let k=0;k<3;k++){fb('paper',1.2,.35,.25,ix1-.2,3.0,izn+4+k*4.5)}
  fb('metal',1.4,.9,.5,ix1-1,.45,izs-3);fb('dark',.4,.8,.4,ix1-1,.4,izn+14);fb('dark',.4,.8,.4,ix0+1,.4,izn+5);
  sign('AC CANTEEN  &  CAFE',9,1,0x1c4a35,'#ffe9a8',x,3.0,izs-T-.02,Math.PI);
  lights(izn+3,izs-1,6)}
 if(kind=='cafe'){const th=o.theme||[0x3b2418,'#ffd9a0'],items=o.items||[];
  fb('wood',w*.62,1.05,1.2,x,.52,izn+1.9);fb('wood',w*.62+.2,.06,1.4,x,1.08,izn+1.9);fb('dark',w*.62,2.2,.5,x,1.1,izn+.35);
  fb('metal',.7,.5,.6,x-w*.2,1.35,izn+1.9);fb('metal',.5,.4,.45,x+w*.15,1.3,izn+1.9);fb('screen',.5,.35,.05,x+w*.25,1.3,izn+1.7);
  sign(o.name,w*.5,.9,th[0],th[1],x,3.0,izn+.06,0);
  sign(items.map(i=>i.n+' Rs.'+i.p).join('   |   '),w*.7,.42,0x161616,'#ffffff',x,2.35,izn+.07,0);
  for(const row of[0,1])for(let k=-1;k<=1;k+=2){const tx=x+k*w*.24,tz=izn+5.4+row*2.6;fb('wood',1.2,.05,1.2,tx,.75,tz);fb('metal',.08,.72,.08,tx,.37,tz);for(const[dx,dz]of[[-.9,0],[.9,0],[0,-.9],[0,.9]]){fb('dark',.4,.06,.4,tx+dx,.45,tz+dz);if(Math.random()<.4)seatDefs.push({x:tx+dx,z:tz+dz,ry:dx<0?Math.PI/2:dx>0?-Math.PI/2:dz<0?0:Math.PI,clip:Math.random()<.5?'drink':'sit_table_idle',role:'s'})}}
  fb('paper',1.1,.22,1.1,x,H-.12,izn+5);fb('red',.5,.9,.5,ix1-.6,.45,izs-.5);fb('book',.5,.7,.5,ix0+.6,.35,izs-.5);
  lights(izn+2,izs-1,5);cafes.push({name:o.name,items,x,z:izn+3.4})}
 if(kind=='mess'){
  // hostel mess: serving line with four stations, long dining tables, tray rack and wash basins
  const stn=[['DAL',0xb08a1c],['SABZI',0x2f7d4f],['ROTI & RICE',0x9c5a2f],['SWEETS',0x8a2f6a]],span=(ix1-ix0-12)/3;
  stn.forEach((q,i)=>{const cx=ix0+6+i*span;fb('metal',6,1,1.2,cx,.5,izn+2.4);fb('wood',6.2,.06,1.5,cx,1.03,izn+2.4);fb('screen',5.6,.25,.05,cx,1.25,izn+2.95);
   for(let p=-1;p<=1;p++)fb('dark',.8,.4,.8,cx+p*1.8,1.25,izn+2.3);fb('dark',6,1.9,.6,cx,.95,izn+.7);sign(q[0],5,.8,q[1],'#fff6d8',cx,2.9,izn+.06,0)});
  fb('metal',3,1.1,.8,ix0+2,.55,izn+5.2);for(let k=0;k<6;k++)fb('paper',.9,.05,.6,ix0+2,1.2+k*.06,izn+5.2);
  for(let r=0;r<4;r++)for(let c=0;c<5;c++){const tx=ix0+5+c*7,tz=izn+7+r*2.8;fb('wood',3,.06,.9,tx,.76,tz);fb('metal',.08,.72,.08,tx-1.3,.37,tz);fb('metal',.08,.72,.08,tx+1.3,.37,tz);fb('wood',3,.05,.34,tx,.46,tz-.7);fb('wood',3,.05,.34,tx,.46,tz+.7);for(const[sz,sry]of[[tz-.7,0],[tz+.7,Math.PI]])for(const so of[-.9,.9])if(Math.random()<.14)seatDefs.push({x:tx+so,z:sz,ry:sry,clip:'sit_table_idle',role:'s'})}
  for(let k=0;k<4;k++){fb('metal',1,.9,.5,ix1-1,.45,izn+6+k*2.4);fb('screen',.9,.05,.4,ix1-1,.95,izn+6+k*2.4)}
  for(let ax=ix0+7;ax<ix1;ax+=11)for(const az of[izn+6,izn+12]){fb('metal',1.1,.03,.12,ax,H-.35,az);fb('metal',.12,.03,1.1,ax,H-.35,az);fb('dark',.15,.3,.15,ax,H-.2,az)}
  sign('HOSTEL MESS  -  FOODING 24x7',10,1,0x1c4a35,'#ffe9a8',x,3.0,izs-T-.02,Math.PI);
  lights(izn+3,izs-1,6);cafes.push({name:o.name||'HOSTEL MESS',items:o.items||[],x,z:izn+4.2,r:7})}
 if(kind=='admin'){
  const rd=8,rz=izn+rd,room=(a,b,isDir)=>{wall(a,rz,(a+b)/2-1.3,rz+T,'in');wall((a+b)/2+1.3,rz,b,rz+T,'in');fb('light',1.8,.05,.5,(a+b)/2,H-.04,izn+rd/2)};
  wall(x-6-T,izn,x-6,rz,'in');wall(x+6,izn,x+6+T,rz,'in');room(x-6,x+6,true);
  wall(x-8-T,izn,x-8,rz,'in');room(ix0,x-8);wall(x+8,izn,x+8+T,rz,'in');room(x+8,ix1);
  // director's office
  fb('wood',3.2,.08,1.4,x,.78,izn+3.4);fb('dark',3,.72,1.2,x,.38,izn+3.4);fb('dark',.7,.55,.7,x,.3,izn+2.3);fb('wood',9,2.3,.5,x,1.15,izn+.3);for(let lv=0;lv<3;lv++)fb('book',8.6,.42,.44,x,.5+lv*.7,izn+.34);fb('red',.1,1.3,1.8,x-5.8,1.5,izn+4);
  for(const [a,b] of[[ix0,x-8],[x+8,ix1]])for(let r=0;r<2;r++)for(let c=0;c<3;c++){const px=a+(b-a)*(c+.5)/3,pz=izn+2.2+r*2.6;fb('wood',1.4,.06,.7,px,.75,pz);fb('metal',.06,.72,.06,px-.6,.37,pz);fb('metal',.06,.72,.06,px+.6,.37,pz);fb('dark',.5,.35,.05,px,1.0,pz-.25);fb('screen',.44,.28,.02,px,1.0,pz-.22)}
  fb('wood',6,1.1,1.2,x-10,.55,izs-7);fb('yellow',2,.3,.05,x-10,1.4,izs-7.65);fb('dark',3,.45,.8,x+10,.25,izs-6);fb('dark',3,.45,.8,x+10,.25,izs-8.5);for(const px of[x-14,x+14])fb('red',.6,.9,.6,px,.45,izs-2);
  // Walkable staircase + 2nd Floor mezzanine inside Admin Tower
  const sx0=x+11,sx1=x+15,sz0=izs-9.5,sz1=izs-2.5,fh=3.8;
  for(let st=0;st<12;st++){const f=(st+.5)/12,sy=f*fh,sz=sz1-(sz1-sz0)*f;fb('metal',3.6,.22,(sz1-sz0)/11,(sx0+sx1)/2,sy-.1,sz)}
  elevs.push({type:'stair',x0:sx0-.4,x1:sx1+.4,z0:sz0-.4,z1:sz1+.4,y0:.12,y1:fh});
  fb('wood',w-2*T,.24,6.5,x,fh-.12,izn+3.5);
  fb('metal',w-2*T,.95,.08,x,fh+.48,izn+6.7);
  sign('FLOOR 2  •  EXAM CELL & PLACEMENT OFFICE',9,.7,0x1c4a35,'#ffe9a8',x,fh+2.2,izn+6.65,0);
  elevs.push({type:'slab',x0:ix0,x1:ix1,z0:izn,z1:izn+7.2,y:fh});
  // Second flight of stairs (left side) climbing from Floor 2 (3.8m) to Floor 3 (7.4m)
  const sx2a=x-15,sx2b=x-11,fh3=7.4;
  for(let st=0;st<12;st++){const f=(st+.5)/12,sy=fh+f*(fh3-fh),sz=sz1-(sz1-sz0)*f;fb('metal',3.6,.22,(sz1-sz0)/11,(sx2a+sx2b)/2,sy-.1,sz)}
  elevs.push({type:'stair',x0:sx2a-.4,x1:sx2b+.4,z0:sz0-.4,z1:sz1+.4,y0:fh,y1:fh3});
  fb('wood',w-2*T,.24,6.5,x,fh3-.12,izn+3.5);
  fb('metal',w-2*T,.95,.08,x,fh3+.48,izn+6.7);
  sign('FLOOR 3  •  DEAN & CONFERENCE DECK',9,.7,0x1c4a35,'#ffe9a8',x,fh3+2.2,izn+6.65,0);
  elevs.push({type:'slab',x0:ix0,x1:ix1,z0:izn,z1:izn+7.2,y:fh3});
  lights(rz+3,izs-1,7)}
 for(const k in F){const m=new THREE.Mesh(mergeGeometries(F[k]),IM[k]);if(k!='light'&&k!='screen'){m.castShadow=m.receiveShadow=true}scene.add(m)}
 halls.push({x,z:zs-Di/2,w,d:Di});if(o.label)places.push({name:o.label,x,z});mapRects.push({x,z,w,d,rot:0,col:o.color!=null?o.color:0xa4492f});
 if(o.label){const l=label(o.label);l.position.set(x,h+4,z);scene.add(l)}}
export const inLight=new THREE.PointLight(0xfff0d0,0,14,2);scene.add(inLight);

export function camClip(tx,tz,px,pz){for(let i=1;i<=14;i++){const t=i/14;if(blocked(tx+(px-tx)*t,tz+(pz-tz)*t,.3))return Math.max(.12,(i-1)/14)}return 1}

// ground + outside field
{const gt=soilTex.clone();gt.needsUpdate=true;gt.repeat.set(90,90);const gr=new THREE.Mesh(new THREE.PlaneGeometry(900,900),new THREE.MeshStandardMaterial({map:gt,roughness:1}));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;scene.add(gr)}
// lawns & paving (from aerial layout)
flat(-90,-28,136,46,0x3fa43f,.03,grassTex);flat(103,-28,154,46,0x3fa43f,.03,grassTex);flat(0,-85,32,22,0x4cc04c,.04,grassTex);
flat(-12.5,-28,6,56,0x3c3c3c,.05,roadTex);flat(12.5,-28,6,56,0x3c3c3c,.05,roadTex);flat(0,-28,19,46,0x2f8a3a,.06,grassTex);
flat(0,-54,190,8,0xb8b0a0,.05,paveTex);flat(0,-80,14,34,0xb8b0a0,.05,paveTex);
flat(0,18.5,500,21,0x383a3e,.05,roadTex);flat(0,5,60,8,0x484848,.05,roadTex);flat(0,-5,34,10,0x3c3c3c,.05,roadTex);
flat(-160,-55,50,30,0x555555,.05,roadTex);
// Two-way Kanpur Highway center median divider (z = 21.5) + 4-lane dashed markings
{const med=new THREE.Mesh(new THREE.BoxGeometry(500,.42,.7),new THREE.MeshStandardMaterial({color:0xd4d4d8,roughness:.8}));med.position.set(0,.21,21.5);med.receiveShadow=true;scene.add(med);
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(500,.06,.74),new THREE.MeshStandardMaterial({color:0xfacc15,roughness:.6}));stripe.position.set(0,.42,21.5);scene.add(stripe)}
for(let z=-2;z>-56;z-=6){flat(-12.5,z,.25,3,0xffffff,.07);flat(12.5,z,.25,3,0xffffff,.07)}
for(let x=-240;x<240;x+=9){flat(x,17.2,3.5,.22,0xffffff,.07);flat(x,25.5,3.5,.22,0xffffff,.07)}
flat(-15.6,-28,.3,56,0xe8e8e8,.07);flat(-9.4,-28,.3,56,0xe8e8e8,.07);flat(9.4,-28,.3,56,0xe8e8e8,.07);flat(15.6,-28,.3,56,0xe8e8e8,.07);
// helipad
{const[c,g]=cv(256,128);g.fillStyle='#e8e8e8';g.fillRect(0,0,256,128);g.fillStyle='#888';g.font='bold 100px Arial';g.textAlign='center';g.fillText('H',128,100);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(15,7),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c)}));m.rotation.x=-Math.PI/2;m.position.set(72,.07,-30);scene.add(m);mapRects.push({x:72,z:-30,w:15,d:7,rot:0,col:0xeeeeee})}
// buildings
bld('',-17,-68,20,16,8,{color:0xc9a77c});bld('',17,-68,20,16,8,{color:0xc9a77c});
{const m=new THREE.Mesh(new THREE.BoxGeometry(14,1.2,16),new THREE.MeshStandardMaterial({color:0xc9a77c}));m.position.set(0,7.4,-68);scene.add(m)}
const pl=label('Central Pavilion');pl.position.set(0,13,-68);scene.add(pl);
hbld('class',-61,-69,52,20,12,{solar:true,depthIn:12,label:'Academic Block A',sign:'ACADEMIC BLOCK A'});hbld('class',62,-69,51,20,12,{solar:true,depthIn:12,label:'Academic Block B',sign:'ACADEMIC BLOCK B'});
bld('',-52,-90,62,17,12,{rot:.53,solar:true,label:'Left Wing'});bld('',52,-90,62,17,12,{rot:-.53,solar:true,label:'Right Wing'});
// Admin tower (brick body, glass band, jaali crown)
hbld('admin',0,-105,35,24,18,{label:"Admin Tower (Director's Office)",sign:'ADMIN BLOCK'});
{const gb=new THREE.Mesh(new THREE.BoxGeometry(37,3.5,26),glassMat);gb.position.set(0,19.75,-105);scene.add(gb);
 const jt=new THREE.Mesh(new THREE.BoxGeometry(35,4.5,24),tm(jaaliTex,8,1));jt.position.set(0,23.75,-105);scene.add(jt);
 const[c,g]=cv(512,128);g.fillStyle='#7a2f1e';g.fillRect(0,0,512,128);g.fillStyle='#fff';g.font='bold 80px Arial';g.textAlign='center';g.fillText('IIT BHAUTI',256,95);
 const sg=new THREE.Mesh(new THREE.PlaneGeometry(14,3.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));sg.position.set(0,23.75,-92.9);scene.add(sg)}
bld('',-83,-124,64,16,14,{solar:true,label:'Rear Block A'});bld('',59,-124,60,16,14,{solar:true,label:'Rear Block B'});
hbld('library',131,-67,55,20,8,{label:'Library',sign:'CENTRAL LIBRARY'});
hbld('canteen',155,-41,60,16,6,{color:0xd9d6cc,label:'Canteen',sign:'AC CANTEEN & CAFE'});
hbld('cafe',-125,-18,16,11,4.6,{depthIn:11,name:'CAFE 2004',sign:'CAFE 2004',theme:[0x3b2418,'#ffd9a0'],roof:0x6a5846,label:'Cafe 2004',items:[{n:'Chai',p:20,t:'chai'},{n:'Cold Coffee',p:50,t:'coffee'},{n:'Maggi',p:40,t:'maggi'}]});
hbld('cafe',-62,-12,16,11,4.6,{depthIn:11,name:'URBAN BRIO',sign:'URBAN BRIO',theme:[0x0f3d3a,'#aef2e8'],roof:0x3d4f4d,label:'Urban Brio',items:[{n:'Cold Coffee',p:60,t:'coffee'},{n:'Shake',p:70,t:'shake'},{n:'Sandwich',p:50,t:'sandwich'}]});
hbld('cafe',130,-14,16,11,4.6,{depthIn:11,name:'SMOCHA',sign:'SMOCHA',theme:[0x8a2b12,'#ffe3b0'],roof:0x6d3a26,label:'Smocha',items:[{n:'Smocha Roll',p:60,t:'smocha'},{n:'Samosa',p:15,t:'samosa'},{n:'Cold Drink',p:25,t:'cold'}]});
hbld('cafe',-95,-14,12,10,4.4,{depthIn:10,name:'NESCAFE',sign:'NESCAFE',theme:[0xc8102e,'#ffffff'],roof:0x5a2a2a,label:'Nescafe',items:[{n:'Hot Coffee',p:25,t:'nescafe'},{n:'Frappe',p:45,t:'frappe'},{n:'Maggi',p:40,t:'maggi'}]});
hbld('cafe',162,-12,12,10,4.4,{depthIn:10,name:'NESCAFE',sign:'NESCAFE',theme:[0xc8102e,'#ffffff'],roof:0x5a2a2a,label:'Nescafe',items:[{n:'Hot Coffee',p:25,t:'nescafe'},{n:'Frappe',p:45,t:'frappe'},{n:'Sandwich',p:50,t:'sandwich'}]});
hbld('mess',-165,-110,40,18,7,{depthIn:18,name:'HOSTEL MESS',sign:'HOSTEL MESS',roof:0x6d5a46,label:'Hostel Mess',items:[{n:'Veg Thali',p:60,t:'thali'},{n:'Aloo Paratha',p:30,t:'paratha'},{n:'Gulab Jamun',p:20,t:'jamun'}]});
bld('',-175,-25,20,12,5,{color:0x9a9a92});bld('',-185,-85,22,12,5,{color:0x9a9a92});
// gate
// Main gate, after the supplied aerial photo: brick IN and OUT booths, a yellow sign board between them, green fence, lamp posts, boom barriers
bld('',-10.5,6,5,5,4.2,{label:'IN'});bld('',10.5,6,5,5,4.2,{label:'OUT'});
bld('',-101.5,3,177,.8,1.6,{color:0xcfcfc8});bld('',101.5,3,177,.8,1.6,{color:0xcfcfc8});
{const[c,g]=cv(128,64);g.strokeStyle='#1f6b2e';g.lineWidth=3;for(let i=2;i<=128;i+=8){g.beginPath();g.moveTo(i,0);g.lineTo(i,64);g.stroke()}for(const yy of[3,32,61]){g.beginPath();g.moveTo(0,yy);g.lineTo(128,yy);g.stroke()}
 for(const[cx,len]of[[-101.5,177],[101.5,177]]){const ft=mkTex(c).clone();ft.needsUpdate=true;ft.repeat.set(len/4,1);const m=new THREE.Mesh(new THREE.PlaneGeometry(len,1.5),new THREE.MeshBasicMaterial({map:ft,alphaTest:.5,side:THREE.DoubleSide}));m.position.set(cx,2.4,3);scene.add(m)}
 for(let px=-190;px<=190;px+=22){if(Math.abs(px)<14)continue;const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,5,6),new THREE.MeshStandardMaterial({color:0x444a50,roughness:.6}));pole.position.set(px,2.5,5);pole.castShadow=true;scene.add(pole);const hd=new THREE.Mesh(new THREE.BoxGeometry(.9,.12,.3),new THREE.MeshBasicMaterial({color:0xfff2cf}));hd.position.set(px,5.05,5);scene.add(hd)}}
{const[c,g]=cv(512,200);g.fillStyle='#f3c01c';g.fillRect(0,0,512,200);g.strokeStyle='#1a1a1a';g.lineWidth=8;g.strokeRect(8,8,496,184);g.fillStyle='#1a1a1a';g.font='bold 64px Arial';g.textAlign='center';g.fillText('IIT BHAUTI',256,92);g.font='bold 34px Arial';g.fillText('WELCOME  |  PARODY CAMPUS',256,150);
 const sb=new THREE.Mesh(new THREE.BoxGeometry(5,2,.25),[new THREE.MeshStandardMaterial({color:0x222}),new THREE.MeshStandardMaterial({color:0x222}),new THREE.MeshStandardMaterial({color:0x222}),new THREE.MeshStandardMaterial({color:0x222}),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)})]);sb.position.set(0,1.9,6);sb.castShadow=true;scene.add(sb);
 for(const lx of[-1.8,1.8]){const lg=new THREE.Mesh(new THREE.BoxGeometry(.2,1,.2),new THREE.MeshStandardMaterial({color:0x333333}));lg.position.set(lx,.5,6);scene.add(lg)}
 for(const bx of[-4.2,4.2]){const arm=new THREE.Mesh(new THREE.BoxGeometry(5.5,.12,.12),new THREE.MeshStandardMaterial({color:0xcc2222}));arm.position.set(bx,1.1,9);scene.add(arm)}}
// Openable Black Iron Main Gate (two pivoting leaves between IN/OUT booths at z=7.5)
export const gateState={open:true,ang:Math.PI/2.2};
const gateBox={x:0,z:7.5,w:15.5,d:.6,rot:0,solid:false};boxes.push(gateBox);
const gateL=new THREE.Group(),gateR=new THREE.Group();
gateL.position.set(-7.8,0,7.5);gateR.position.set(7.8,0,7.5);
{
 const bm=new THREE.MeshStandardMaterial({color:0x141619,roughness:.45,metalness:.65});
 const gm=new THREE.MeshStandardMaterial({color:0xd4af37,roughness:.35,metalness:.7});
 const buildLeaf=(grp,dir)=>{
  const len=5.3;
  const top=new THREE.Mesh(new THREE.BoxGeometry(len,.14,.12),bm);top.position.set(dir*len/2,2.2,0);grp.add(top);
  const bot=new THREE.Mesh(new THREE.BoxGeometry(len,.14,.12),bm);bot.position.set(dir*len/2,.35,0);grp.add(bot);
  const mid=new THREE.Mesh(new THREE.BoxGeometry(len,.1,.1),gm);mid.position.set(dir*len/2,1.25,0);grp.add(mid);
  for(let i=0;i<=8;i++){
   const bar=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,2.35,6),bm);
   bar.position.set(dir*(i/8*len),1.3,0);bar.castShadow=true;grp.add(bar);
   const tip=new THREE.Mesh(new THREE.ConeGeometry(.055,.18,6),gm);
   tip.position.set(dir*(i/8*len),2.55,0);grp.add(tip);
  }
 };
 buildLeaf(gateL,1);buildLeaf(gateR,-1);
 scene.add(gateL,gateR);
}
export function toggleGate(){gateState.open=!gateState.open;gateBox.solid=!gateState.open;return gateState.open}
export function stepGate(k){
 const tgt=gateState.open?Math.PI/2.2:0;
 gateState.ang+=(tgt-gateState.ang)*Math.min(1,.12*k);
 gateL.rotation.y=-gateState.ang;gateR.rotation.y=gateState.ang;
}
// Metro-style Face Recognition Turnstile Gates on both entrance lanes (z = 1.5)
export const faceGates=[-12.5,12.5].map(gx=>{
 const grp=new THREE.Group();grp.position.set(gx,0,1.5);
 const steel=new THREE.MeshStandardMaterial({color:0x94a3b8,roughness:.3,metalness:.75});
 const dark=new THREE.MeshStandardMaterial({color:0x1e293b,roughness:.5});
 const ledM=new THREE.MeshBasicMaterial({color:0x38bdf8});
 const flapM=new THREE.MeshStandardMaterial({color:0xef4444,transparent:true,opacity:.65,roughness:.1});
 [-1.25,1.25].forEach(ox=>{
  const pod=new THREE.Mesh(new THREE.BoxGeometry(.38,1.05,1.7),steel);pod.position.set(ox,.52,0);pod.castShadow=true;grp.add(pod);
  const top=new THREE.Mesh(new THREE.BoxGeometry(.4,0.08,1.74),dark);top.position.set(ox,1.08,0);grp.add(top);
 });
 // Face scanner kiosk on right pedestal
 const post=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.55,8),dark);post.position.set(1.25,1.35,.4);grp.add(post);
 const camBox=new THREE.Mesh(new THREE.BoxGeometry(.36,.44,.08),dark);camBox.position.set(1.25,1.62,.42);camBox.rotation.x=-.2;grp.add(camBox);
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(.28,.34),ledM);screen.position.set(1.25,1.62,.47);screen.rotation.x=-.2;grp.add(screen);
 const flapL=new THREE.Mesh(new THREE.BoxGeometry(.95,.85,.05),flapM);flapL.position.set(-.55,.55,0);grp.add(flapL);
 const flapR=new THREE.Mesh(new THREE.BoxGeometry(.95,.85,.05),flapM);flapR.position.set(.55,.55,0);grp.add(flapR);
 scene.add(grp);
 return{x:gx,z:1.5,grp,flapL,flapR,ledM,openT:0,scannedCD:0};
});
export function stepFaceGates(k,px,pz,wanted,students=[]){
 faceGates.forEach(fg=>{
  const d=Math.hypot(px-fg.x,pz-fg.z);
  const stuNear=students.some(ap=>Math.hypot(ap.m.position.x-fg.x,ap.m.position.z-fg.z)<2.6);
  if(d<3.2&&fg.scannedCD<=0){
   fg.openT=140;fg.scannedCD=220;
   fg.ledM.color.setHex(wanted>0?0xef4444:0x22c55e);
   fg.onScan&&fg.onScan(wanted>0);
  }else if(stuNear&&fg.openT<30){
   fg.openT=75;fg.ledM.color.setHex(0x22c55e);
  }
  if(fg.scannedCD>0)fg.scannedCD-=k;
  if(fg.openT>0){fg.openT-=k;if(fg.openT<=0)fg.ledM.color.setHex(0x38bdf8)}
  const open=fg.openT>0?1:0;
  fg.flapL.position.x+=((open?-1.05:-.55)-fg.flapL.position.x)*.18*k;
  fg.flapR.position.x+=((open?1.05:.55)-fg.flapR.position.x)*.18*k;
 });
}
// parked cars (decor)
[[-175,-62],[-168,-62],[-161,-62],[-154,-62],[-147,-62],[-175,-50],[-168,-50],[-161,-50],[-154,-50]].forEach((p,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(2,1.2,4),new THREE.MeshStandardMaterial({color:[0xffffff,0x2255aa,0xcc2222,0x222222][i%4]}));m.position.set(p[0],.7,p[1]);scene.add(m)});
// trees: procedural and realistic. Bark texture, curved tapering trunks, real branches, leaf-card canopies (alpha textured, per-cluster colour),
// palm fronds that arch and droop, correct leaf-shaped shadows, trunk collision, and a gentle wind sway. Each tree is merged into 2 meshes (fast).
const barkTex=(()=>{const[c,g]=cv(128,256);g.fillStyle='#5b4332';g.fillRect(0,0,128,256);
 for(let i=0;i<300;i++){g.fillStyle=Math.random()<.5?'rgba(22,13,7,.5)':'rgba(150,120,90,.28)';g.fillRect(Math.random()*128,Math.random()*256,1+Math.random()*3,20+Math.random()*110)}
 for(let i=0;i<14;i++){g.strokeStyle='rgba(15,9,5,.55)';g.lineWidth=1.5;g.beginPath();let x=Math.random()*128,y=Math.random()*256;g.moveTo(x,y);for(let k=0;k<6;k++){x+=Math.random()*6-3;y+=14+Math.random()*10;g.lineTo(x,y)}g.stroke()}
 const t=mkTex(c);t.repeat.set(3,2);t.anisotropy=4;return t})();
const palmBarkTex=(()=>{const[c,g]=cv(64,128);g.fillStyle='#8c7757';g.fillRect(0,0,64,128);
 for(let y=0;y<128;y+=9){g.fillStyle='rgba(40,28,14,.55)';g.fillRect(0,y,64,2.5);g.fillStyle='rgba(190,165,120,.3)';g.fillRect(0,y+3,64,2)}
 for(let i=0;i<60;i++){g.fillStyle='rgba(60,45,25,.25)';g.fillRect(Math.random()*64,Math.random()*128,1,10+Math.random()*20)}
 const t=mkTex(c);t.repeat.set(2,3);return t})();
const leafTex=(()=>{const[c,g]=cv(256,256);
 for(let i=0;i<115;i++){const a=Math.random()*6.28,r=Math.sqrt(Math.random())*112,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r;g.save();g.translate(x,y);g.rotate(Math.random()*6.28);
  g.fillStyle='hsl('+(88+Math.random()*34)+','+(42+Math.random()*28)+'%,'+(17+Math.random()*24)+'%)';const L=9+Math.random()*9,W=4+Math.random()*3.5;
  g.beginPath();g.ellipse(0,0,L,W,0,0,6.283);g.fill();g.strokeStyle='rgba(190,230,140,.45)';g.lineWidth=.9;g.beginPath();g.moveTo(-L,0);g.lineTo(L,0);g.stroke();g.restore()}
 const t=mkTex(c);t.anisotropy=4;return t})();
const frondTex=(()=>{const[c,g]=cv(256,64);g.strokeStyle='#3d5a22';g.lineWidth=3;g.beginPath();g.moveTo(0,32);g.lineTo(256,32);g.stroke();
 for(let x=6;x<250;x+=5){const len=27*(1-x/300)+3,s=x/255;for(const d of[-1,1]){g.strokeStyle='hsl('+(100+Math.random()*18)+',55%,'+(22+Math.random()*14)+'%)';g.lineWidth=2.6;g.beginPath();g.moveTo(x,32);g.lineTo(x+12,32+d*len*.92);g.stroke()}}
 return mkTex(c)})();
const barkMat=new THREE.MeshStandardMaterial({map:barkTex,roughness:1}),palmMat=new THREE.MeshStandardMaterial({map:palmBarkTex,roughness:.95});
const leafMats=[0xffffff,0xe6f5c8,0xc9e3a0].map(c=>new THREE.MeshStandardMaterial({map:leafTex,color:c,vertexColors:true,alphaTest:.45,side:THREE.DoubleSide,roughness:.88}));
const frondMat=new THREE.MeshStandardMaterial({map:frondTex,alphaTest:.4,side:THREE.DoubleSide,roughness:.8});
const leafDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:leafTex,alphaTest:.45,side:THREE.DoubleSide});
const frondDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:frondTex,alphaTest:.4,side:THREE.DoubleSide});
export const sway=[],rnd=(a,b)=>a+Math.random()*(b-a),_tm=new THREE.Matrix4(),_tq=new THREE.Quaternion(),_te=new THREE.Euler(),_tu=new THREE.Vector3(0,1,0),_ts=new THREE.Vector3(1,1,1);
function limb(list,a,b,r0,r1,seg=8){const dir=new THREE.Vector3().subVectors(b,a),len=dir.length();dir.normalize();_tq.setFromUnitVectors(_tu,dir);
 const g=new THREE.CylinderGeometry(r1,r0,len,seg,1);_tm.compose(a.clone().add(b).multiplyScalar(.5),_tq,_ts);g.applyMatrix4(_tm);list.push(g)}
function cluster(list,c,size,tint){for(let i=0;i<5;i++){const g=new THREE.PlaneGeometry(size,size);_te.set(rnd(-.9,.9),rnd(0,3.14),rnd(-.5,.5));_tq.setFromEuler(_te);_tm.compose(c,_tq,_ts);g.applyMatrix4(_tm);
 const col=new Float32Array(12),b=tint*rnd(.72,1.12);for(let k=0;k<4;k++){col[k*3]=b*rnd(.88,1);col[k*3+1]=b;col[k*3+2]=b*rnd(.78,.95)}g.setAttribute('color',new THREE.BufferAttribute(col,3));list.push(g)}}
function finish(x,z,bark,leaf,bmat,lmat,ldepth,solid){const g=new THREE.Group();
 if(bark.length){const bm=new THREE.Mesh(mergeGeometries(bark),bmat);bm.castShadow=bm.receiveShadow=true;g.add(bm)}
 const lm=new THREE.Mesh(mergeGeometries(leaf),lmat);lm.castShadow=true;lm.customDepthMaterial=ldepth;g.add(lm);
 g.position.set(x,0,z);g.rotation.y=rnd(0,6.28);scene.add(g);if(solid)boxes.push({x,z,w:.9,d:.9,rot:0,solid:true});sway.push({m:lm,ph:rnd(0,6.28),a:rnd(.008,.017)})}
function tree(x,z,kind='broad'){const nar=kind=='narrow',H=nar?rnd(7.5,10.5):rnd(4.6,7),R0=nar?.27:rnd(.34,.5),bark=[],leaf=[],V=(a,b,c)=>new THREE.Vector3(a,b,c);
 const lx=rnd(-.5,.5),lz=rnd(-.5,.5),pts=[0,.3,.62,1].map(f=>V(lx*f*f*2+Math.sin(f*4+x)*.12,H*f,lz*f*f*2+Math.cos(f*3+z)*.12));
 for(let i=0;i<3;i++)limb(bark,pts[i],pts[i+1],R0*(1-i*.25),R0*(1-(i+1)*.25));
 {const g=new THREE.CylinderGeometry(R0*1.05,R0*1.7,.7,9,1);g.translate(0,.35,0);bark.push(g)}
 for(let i=0;i<4;i++){const a=i/4*6.28+rnd(0,1.5),r=new THREE.CylinderGeometry(.04,R0*.5,1.1,5,1);_te.set(Math.sin(a)*.7,0,-Math.cos(a)*.7);_tq.setFromEuler(_te);_tm.compose(V(Math.cos(a)*R0*1.1,.35,Math.sin(a)*R0*1.1),_tq,_ts);r.applyMatrix4(_tm);bark.push(r)} // root buttresses
 const crown=[],top=pts[3],nb=nar?4:(4+((Math.random()*3)|0));
 for(let i=0;i<nb;i++){const f=rnd(.45,.9),base=pts[1].clone().lerp(pts[3],(f-.3)/.7),az=rnd(0,6.28),out=nar?rnd(.8,1.6):rnd(2.2,3.6),up=rnd(.8,1.9),end=base.clone().add(V(Math.cos(az)*out,up,Math.sin(az)*out));
  limb(bark,base,end,R0*.34,R0*.12,6);if(!nar&&Math.random()<.6){const m2=base.clone().lerp(end,.6),e2=m2.clone().add(V(rnd(-1.4,1.4),rnd(.5,1.2),rnd(-1.4,1.4)));limb(bark,m2,e2,R0*.14,R0*.06,5);crown.push(e2)}crown.push(end)}
 crown.push(top.clone().add(V(0,nar?1.8:1.2,0)));
 if(nar)[.5,.65,.8].forEach(f=>crown.push(V(top.x*f,H*f+.6,top.z*f)));
 crown.forEach(c=>{const s=nar?rnd(2.6,3.4):rnd(3.6,5);cluster(leaf,c,s,1);cluster(leaf,c.clone().add(V(rnd(-.8,.8),rnd(-.4,1),rnd(-.8,.8))),s*.78,.88)});
 finish(x,z,bark,leaf,barkMat,leafMats[(Math.random()*3)|0],leafDepth,true)}
function palm(x,z){const H=rnd(6.5,9),bend=rnd(.4,1.3),az=rnd(0,6.28),bark=[],leaf=[],V=(a,b,c)=>new THREE.Vector3(a,b,c);
 const P=f=>V(Math.cos(az)*bend*f*f*H*.12,H*f,Math.sin(az)*bend*f*f*H*.12);
 for(let i=0;i<9;i++)limb(bark,P(i/9),P((i+1)/9),.34-.14*i/9,.34-.14*(i+1)/9,9);
 {const g=new THREE.CylinderGeometry(.3,.5,.5,9,1);g.translate(0,.25,0);bark.push(g)}
 const top=P(1);
 for(let i=0;i<4;i++){const s=new THREE.SphereGeometry(.14,7,6);s.translate(top.x+rnd(-.2,.2),top.y-.2,top.z+rnd(-.2,.2));bark.push(s)}
 const n=12;for(let i=0;i<n;i++){const g=new THREE.PlaneGeometry(3.6,1.0,10,1);g.rotateX(-Math.PI/2);g.translate(1.8,0,0);const p=g.attributes.position,A=rnd(.35,.8),B=rnd(.1,.2);
  for(let k=0;k<p.count;k++){const px=p.getX(k);p.setY(k,A*px-B*px*px);p.setZ(k,p.getZ(k)*(1+px*.05))}g.computeVertexNormals();
  _te.set(0,i/n*6.28+rnd(-.2,.2),rnd(-.1,.15));_tq.setFromEuler(_te);_tm.compose(top,_tq,_ts);g.applyMatrix4(_tm);leaf.push(g)}
 finish(x,z,bark,leaf,palmMat,frondMat,frondDepth,true)}
function bush(x,z){const leaf=[],n=3+((Math.random()*2)|0);for(let i=0;i<n;i++)cluster(leaf,new THREE.Vector3(rnd(-1.4,1.4),rnd(.55,1.0),rnd(-.35,.35)),rnd(1.8,2.6),.85);finish(x,z,[],leaf,barkMat,leafMats[(Math.random()*3)|0],leafDepth,false)}
for(let z=-6;z>-52;z-=7){tree(-19,z,'broad');tree(19,z,'broad');tree(-6,z-3,'narrow');tree(6,z-3,'narrow')}
for(let x=-150;x<=150;x+=8){if(Math.abs(x)<36)continue;bush(x,-3.5)}
for(let x=-20;x<=20;x+=8){if(Math.abs(x)<7)continue;tree(x,-80,Math.random()<.5?'narrow':'broad')}
for(let i=0;i<70;i++){const x=(Math.random()-.5)*560,z=-250+Math.random()*255;if(Math.abs(x)<210&&z>-140&&z<10)continue;if(Math.abs(x)<12&&z>-10)continue;tree(x,z,Math.random()<.35?'narrow':'broad')}
for(let i=0;i<10;i++){tree(-190+Math.random()*30,-20+Math.random()*25-30,Math.random()<.35?'narrow':'broad')}
// ---------- collision ----------
export const d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function blocked(x,z,m,curY=0){for(const b of boxes){if(!b.solid)continue;if(b.yTop&&curY>=b.yTop-.3)continue;const dx=x-b.x,dz=z-b.z,c=Math.cos(b.rot),s=Math.sin(b.rot);const lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<b.w/2+m&&Math.abs(lz)<b.d/2+m)return true}return false}
export const LIM=280;
