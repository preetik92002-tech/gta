// Cafe ordering menus, food/drink buffs, and handheld cup.
import * as THREE from 'three';
import { $ } from '../core/dom.js';
import { S } from '../core/state.js';
import { sfx } from '../audio/audio.js';
import { cafes } from '../world/campus.js';
import { STD } from '../characters/person.js';
import { player } from '../characters/entities.js';
import { say } from './controls.js';

// ---------- cafes: order food and drinks (menu with number keys), buffs, and a cup that you sip from ----------
// Sources: a latlong.net listing places "Cafe 2004 Fast Food" in PSIT, and a student review on shiksha.com names the outlets "Samocha, BRIO, and Nescafe".
// Menus, prices and effects below are game design, not real data.

const FOOD={chai:{chai:1,say:'Cutting Chai! Ek chai-bandage mila — Q dabao, tension bhagao.'},coffee:{hp:5,boost:1500,say:'Cold Coffee! 25 sec tak neend gayab, 4x speed.'},maggi:{hp:25,say:'Maggi! 2 minute bola tha, 20 minute baad mili. HP +25.'},shake:{hp:10,boost:1800,say:'Oreo Shake! Jeb khaali, par 30 sec stamina full.'},sandwich:{hp:30,say:'Grilled Sandwich! Cheese kam, pyaaz zyada. HP +30.'},smocha:{hp:35,boost:600,say:'Smocha Roll! Hostel life ka asli fuel. HP +35 + boost.'},samosa:{hp:15,say:'Samosa! Chutney khatam thi, sirf mirchi mili. HP +15.'},cold:{hp:5,boost:900,say:'Thanda! 15 sec ka jugaad boost.'},nescafe:{hp:3,boost:900,say:'Nescafe! Viva se pehle ki aakhri umeed. 15 sec boost.'},frappe:{hp:5,boost:1500,say:'Frappe! Mehnga hai par photo acchi aayegi. 25 sec boost.'},thali:{hp:50,say:'Hostel Mess Thali! Daal me paani zyada, pyaar kam. HP +50.'},paratha:{hp:25,boost:600,say:'Aloo Paratha! Aloo dhoondhna padega, par HP +25.'},jamun:{hp:10,boost:600,say:'Gulab Jamun! Mess me sirf aaj hi mila hai, loot lo!'}};
export const nearCafe=()=>cafes.find(c=>Math.hypot(player.position.x-c.x,player.position.z-c.z)<(c.r||2.6));
function renderMenu(){const m=$('menu');m.style.display='block';m.innerHTML='<h3>'+S.cafeCur.name+'</h3><div class="mw">Wallet: Rs.'+S.money+'  |  HP '+Math.max(0,S.hp|0)+'</div>'+S.cafeCur.items.map((it,i)=>'<button data-i="'+i+'"><b>'+(i+1)+'</b> '+it.n+'<span>Rs.'+it.p+'</span><em>'+FOOD[it.t].say+'</em></button>').join('')+'<div class="mh">Press 1-'+S.cafeCur.items.length+' to order  |  E or Esc to leave</div>';m.querySelectorAll('button').forEach(b=>b.onclick=()=>order(+b.dataset.i))}
export function openMenu(c){S.menuOpen=true;S.cafeCur=c;try{document.exitPointerLock()}catch(e){}renderMenu()}
export function closeMenu(){S.menuOpen=false;$('menu').style.display='none'}
export function order(i){const it=S.cafeCur&&S.cafeCur.items[i];if(!it)return;if(S.money<it.p){say('Paise kam hain, bhai!',100);return}S.money-=it.p;const f=FOOD[it.t];S.hp=Math.min(100,S.hp+(f.hp||0));if(f.boost)S.boostT=f.boost;if(f.chai&&S.healItems<5)S.healItems++;S.st=100;S.eatT=150;sfx('sip');say(f.say,140);renderMenu()}
export const cup=new THREE.Group();{cup.add(new THREE.Mesh(new THREE.CylinderGeometry(.07,.055,.16,10),new THREE.MeshStandardMaterial({color:0xf4f4f0,roughness:.5})),new THREE.Mesh(new THREE.CylinderGeometry(.062,.062,.02,10),new THREE.MeshStandardMaterial({color:0x6b3a1a})));cup.children[1].position.y=.07;cup.position.set(.22,1.0,.3);cup.visible=false}
export function initCafes(){player.add(cup)}
