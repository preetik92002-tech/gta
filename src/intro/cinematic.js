// Speech-synced cinematic intro engine with damped camera glide and reveal slow-down.
import * as THREE from 'three';
import { $ } from '../core/dom.js';
import { S } from '../core/state.js';
import { cam, r } from '../core/scene.js';
import { AU, auInit, sfx, auSetVol } from '../audio/audio.js';
import { FEM_VOICE_RE, MALE_VOICE_RE, pickVoice } from '../audio/voice.js';
import { blocked, inHall } from '../world/campus.js';
import { player, peds } from '../characters/entities.js';
import { playerGlb } from '../characters/loaders.js';
import { setMode } from '../gameplay/gameplay.js';
import { say } from '../ui/controls.js';

// ----- shots (voice cues anchored to spoken words, not hardcoded timers) -----
export const SHOTS=[
 {lead:.55,tail:.85,fx:'braam',e:0,from:[-130,115,170],to:[-35,72,70],lf:[0,0,-70],lt:[0,12,-85],
  card:['IIT BHAUTI','PLACEMENT KA SAPNA, ATTENDANCE KA DARD'],
  sub:"Welcome to IIT BHAUTI, bhai. Yahan sapne ek crore ke hain, attendance bassath percent, aur placement... Bhagwan aur ChatGPT bharose.",
  vo:"वेलकम टू आईआईटी भौती, भाई। यहाँ सपने एक करोड़ के हैं, अटेंडेंस बासठ परसेंट, और प्लेसमेंट... भगवान और चैटजीपीटी भरोसे।"},
 {lead:.45,tail:.75,fx:'boom',e:0,from:[-14,1.8,34],to:[8,3.5,18],lf:[0,5,0],lt:[0,9,-10],
  cues:[{sub:/\bID\b/i,vo:/आईडी/,at:.42,pop:'FACE SCAN: SHAKAL SUSPICIOUS 😭'}],
  sub:"Ye hai main gate. Guard bhaiya ID card maangte hain, aur hum... sirf confidence dikhate hain.",
  vo:"ये है मेन गेट। गार्ड भैया आईडी कार्ड मांगते हैं, और हम... सिर्फ कॉन्फिडेंस दिखाते हैं।"},
 {lead:.4,tail:.8,fx:'whoosh',e:1,from:[0,3,0],to:[0,9,-52],lf:[0,6,-60],lt:[0,10,-100],run:true,
  cues:[
   {sub:/proxy/i,vo:/प्रॉक्सी/,at:.22,pop:'PROXY: FAILED ❌'},
   {sub:/maggi/i,vo:/मैगी/,at:.48,pop:'MEDICAL CERT: ₹200 📄'},
   {sub:/attendance|medical/i,vo:/अटेंडेंस|सर्टिफिकेट/,at:.82,pop:'ATTENDANCE: 62% 📉'}],
  sub:"Subah 8 baje ka lecture, dopahar ko proxy, shaam ko Maggi... aur raat ko ek hi sawaal: bhai, medical certificate kitne ka milega?",
  vo:"सुबह 8 बजे का लेक्चर, दोपहर को प्रॉक्सी, शाम को मैगी... और रात को एक ही सवाल: भाई, मेडिकल सर्टिफिकेट कितने का मिलेगा?"},
 {lead:.42,tail:.78,fx:'stinger',e:2,from:[-40,10,-62],to:[22,16,-78],lf:[0,14,-105],lt:[0,16,-105],
  cues:[
   {sub:/admin/i,vo:/एडमिन/,at:.14,pop:'ADMIN TOWER 🏢'},
   {sub:/director/i,vo:/डायरेक्टर/,at:.36,pop:'DIRECTOR SAHAB: ANGRY 😈'},
   {sub:/file/i,vo:/फाइल/,at:.68,pop:'YELLOW FILE: LOCKED 📁'}],
  sub:"Wo dekho, Admin Tower. Yahan Director sahab baithte hain, jinke gusse se Wi-Fi bhi disconnect ho jaata hai. Yahin rakhi hai wo peeli file!",
  vo:"वो देखो, एडमिन टावर। यहाँ डायरेक्टर साहब बैठते हैं, जिनके गुस्से से वाई-फाई भी डिस्कनेक्ट हो जाता है। यहीं रखी है वो पीली फाइल!"},
 {lead:.42,tail:.75,fx:'scratch',e:2,from:[112,6,-18],to:[138,4,-24],lf:[155,3,-41],lt:[155,3,-41],crowd:[150,-30],
  cues:[
   {sub:/samos/i,vo:/समोसे/,at:.4,pop:'SAMOSA: ₹15 🔥'},
   {sub:/khila/i,vo:/खिला/,at:.78,pop:'DOST: CHAL KUCH KHILA BE 😂'}],
  sub:"Aur wo hai canteen. Yahan samose se zyada garam campus ki gossip hoti hai, aur dost bolte hain: chal kuch khila be!",
  vo:"और वो है कैंटीन। यहाँ समोसे से ज्यादा गर्म कैंपस की गॉसिप होती है, और दोस्त बोलते हैं: चल कुछ खिला बे!"},
 {lead:.45,tail:.85,fx:'boom',e:3,type:'char',
  card:['CHINTU','62% ATTENDANCE  •  0% PLAN'],
  cues:[
   {sub:/chintu|chinki/i,vo:/चिंटू|चिंकी/,at:.18,pop:'MAIN CHARACTER 😎'},
   {sub:/plan/i,vo:/प्लान/,at:.58,sfx:'thump'}],
  sub:"Ye hai Chintu. Bassath percent attendance, zero percent plan, aur jeb me sirf 100 rupaye.",
  vo:"ये है चिंटू। बासठ परसेंट अटेंडेंस, ज़ीरो परसेंट प्लान, और जेब में सिर्फ 100 रुपये।"},
 {lead:.6,tail:1.05,fx:'braam',e:3,type:'title',
  card:['MISSION 01','THE DOCUMENT HEIST'],
  sub:"Chal bhai, semester bachate hain!",
  vo:"चल भाई, सेमेस्टर बचाते हैं!"}];
export const LOCS=[['01 // THE CAMPUS','IIT BHAUTI  |  KANPUR, UTTAR PRADESH (PARODY)'],['02 // MAIN GATE','ID CARD CHECK: PENDING'],['03 // THE AVENUE','8:45 AM  |  LECTURE STARTS IN 15 MIN'],['04 // ADMIN TOWER',"DIRECTOR'S OFFICE  |  RESTRICTED"],['05 // CANTEEN','SAMOSA SUPPLY: STABLE'],['06 // THE PLAYER','ENROLLED. SORT OF.'],['07 // CHAPTER ONE','THE DOCUMENT HEIST']];
export const cin={shot:-1,phase:'idle',phaseT:0,shotT:0,speakT:0,estSpeak:4,spokenProg:0,smoothProg:0,boundProg:0,usingBoundary:false,speakStarted:false,speakDone:false,camU:0,speedMul:1,focusT:0,snapCam:true,camPos:null,camLook:null,ttsPollT:0,ttsSpeaking:false,riserDone:false,token:0,timers:[],lastNow:0,curTL:null,subTL:null,litIdx:-1,leadDur:.45,tailDur:.75,utt:null,sh:null,cuesDone:[],rate:1,wordIdx:-1};
const lerp3=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
function cinTimer(fn,ms){const tk=cin.token,id=setTimeout(()=>{if(cin.token===tk&&S.introOn)fn()},ms);cin.timers.push(id);return id}
export function clearCinTimers(){cin.timers.forEach(clearTimeout);cin.timers.length=0}
export function cancelSpeech(){cin.utt=null;window.__cinUtt=null;if('speechSynthesis' in window){try{if(speechSynthesis.speaking||speechSynthesis.pending)speechSynthesis.cancel()}catch(e){}}}
function getShot(idx){const base=SHOTS[idx];if(base.type!='char')return base;
 const male=S.playerKind!='michelle',nm=male?'CHINTU':'CHINKI',nmSub=male?'Chintu':'Chinki',nmVo=male?'चिंटू':'चिंकी';
 return{...base,card:[nm,base.card[1]],
  sub:"Ye hai "+nmSub+". Bassath percent attendance, zero percent plan. Aaj uska din badalne wala hai.",
  vo:"ये है "+nmVo+"। बासठ परसेंट अटेंडेंस, ज़ीरो परसेंट प्लान। आज उसका दिन बदलने वाला है।"}}
// punctuation-weighted speech timeline so subtitles, camera & cues stay synced even without word boundaries
function buildTL(text,isHi,rate){
 const words=text.trim().split(/\s+/).filter(Boolean),starts=[],ends=[],chars=[];let acc=0,pos=0;
 const baseUnit=isHi?.064:.057;
 const wts=words.map(w=>{
  const i=text.indexOf(w,pos);chars.push(i>=0?i:pos);pos=(i>=0?i:pos)+w.length;
  const clean=w.replace(/[^\p{L}\p{M}\p{N}]/gu,'');let wt=Math.max(1.8,clean.length)*baseUnit+0.06;
  if(/\.\.\.|…/.test(w))wt+=.38;
  else if(/[.!?।]/.test(w))wt+=.26;
  else if(/[,;:]/.test(w))wt+=.15;
  return wt});
 const total=wts.reduce((a,b)=>a+b,0)||1;
 wts.forEach(wt=>{starts.push(acc/total);acc+=wt;ends.push(acc/total)});
 return{words,chars,starts,ends,text,estDur:Math.max(1.8,(total/Math.max(.65,rate||1))+.2)}}
function cueFrac(tl,cue){
 const isHi=cin.utt?/^hi/i.test(cin.utt.lang):S.VOHI;
 const re=isHi?cue.vo:cue.sub;
 if(re){const i=tl.words.findIndex(w=>re.test(w));if(i>=0)return tl.starts[i]}
 return cue.at??.5}
function syncSub(prog,exactWordIdx){
 const el=$('sub'),spans=el.querySelectorAll('.w');if(!spans.length)return;
 const isHi=cin.utt?/^hi/i.test(cin.utt.lang):S.VOHI;
 let cur=-1;
 if(exactWordIdx>=0&&!isHi){cur=Math.min(spans.length-1,exactWordIdx)}
 else{const starts=cin.subTL.starts;for(let i=0;i<starts.length;i++){if(prog>=starts[i]-.015)cur=i;else break}}
 if(cur===cin.litIdx)return;cin.litIdx=cur;
 for(let i=0;i<spans.length;i++){const sp=spans[i];sp.classList.toggle('lit',i<cur);sp.classList.toggle('cur',i===cur)}}
function flash(){const f=$('flash');f.style.transition='none';f.style.opacity=.65;requestAnimationFrame(()=>{f.style.transition='opacity .45s';f.style.opacity=0})}
function wipe(){const w=$('wipe');w.classList.remove('go');void w.offsetWidth;w.classList.add('go');const s=$('speed');s.classList.remove('go');void s.offsetWidth;s.classList.add('go')}
function pop(txt){sfx('pop');const d=document.createElement('div');d.className='pop';d.textContent=txt;d.style.left=(6+Math.random()*50)+'vw';d.style.top=(18+Math.random()*42)+'vh';$('popWrap').appendChild(d);setTimeout(()=>d.remove(),2700)}
function placeNear(p,cx,cz,rx,rz){let x,z,n=0;do{x=cx+(Math.random()-.5)*2*rx;z=cz+(Math.random()-.5)*2*rz;n++}while((blocked(x,z,2)||inHall(x,z,3))&&n<30);p.m.position.set(x,0,z);p.tx=x;p.tz=z}
export function updateCinMeta(){const m=$('cinMeta');if(!m)return;m.textContent='SHOT '+String(cin.shot+1).padStart(2,'0')+'/'+String(SHOTS.length).padStart(2,'0')+'  •  VOICE: '+S.VOICELABEL}
function triggerCues(p,flush){
 const sh=cin.sh;if(!sh||!sh.cues)return;
 sh.cues.forEach((c,j)=>{if(cin.cuesDone[j])return;const at=cueFrac(cin.curTL,c);
  if(flush||p>=at){cin.cuesDone[j]=true;if(c.pop){pop(c.pop);cin.focusT=Math.max(cin.focusT,1.25)}if(c.sfx)sfx(c.sfx)}})}
function unlockSpeech(){
 if(!('speechSynthesis' in window))return;
 try{
  if(speechSynthesis.paused)speechSynthesis.resume();
  speechSynthesis.getVoices();
 }catch(e){}}
function speakAttempt(sh,myToken,attempt){
 if(!('speechSynthesis' in window)||cin.token!==myToken||cin.phase!=='speak')return;
 pickVoice();
 const hiList=Array.isArray(S.VOICE_LIST_HI)?S.VOICE_LIST_HI:[];
 const enList=Array.isArray(S.VOICE_LIST_EN)?S.VOICE_LIST_EN:[];
 const candidates=[...hiList,...enList].filter(v=>v&&!S.FAILED_VOICES.has(v.name));
 const chosen=S.FIXED_VOICE||candidates[0]||S.VOICE||null;
 const isHi=chosen?/^hi/i.test(chosen.lang):S.VOHI;
 const spoken=isHi?sh.vo:sh.sub;
 const u=new SpeechSynthesisUtterance(spoken);
 if(chosen){u.voice=chosen;u.lang=chosen.lang}else u.lang='hi-IN';
 u.rate=1.0;u.pitch=1.0;u.volume=1;
 cin.utt=u;window.__cinUtt=u;
 cin.curTL=buildTL(spoken,isHi,u.rate);cin.estSpeak=Math.max(cin.estSpeak,cin.curTL.estDur);
 S.VOICELABEL=(chosen?chosen.lang.toUpperCase()+(chosen.localService?'':' · NET'):'DEFAULT');
 updateCinMeta();
 let settled=false;
 const fallback=reason=>{
  if(settled||cin.token!==myToken||cin.phase!=='speak')return;
  settled=true;
  if(chosen&&reason!=='interrupted'&&reason!=='canceled'){S.FAILED_VOICES.add(chosen.name);S.FIXED_VOICE=null;pickVoice()}
  if(attempt<3&&reason!=='interrupted'&&reason!=='canceled'){
   S.VOICELABEL='RETRY '+(attempt+2);updateCinMeta();
   cinTimer(()=>speakAttempt(sh,myToken,attempt+1),60);
  }else{
   cin.speakStarted=false;cin.ttsSpeaking=false;
   S.VOICELABEL='NO VOICE';updateCinMeta();
  }};
 u.onstart=()=>{
  if(cin.token!==myToken)return;
  settled=true;cin.speakStarted=true;cin.ttsSpeaking=true;auSetVol(.18,.25)};
 u.onboundary=ev=>{
  if(cin.token!==myToken||ev.name==='sentence')return;
  const ci=ev.charIndex||0,tl=cin.curTL;
  let wi=0;for(let i=0;i<tl.chars.length;i++){if(ci>=tl.chars[i])wi=i;else break}
  cin.usingBoundary=true;cin.wordIdx=wi;
  const frac=tl.starts[wi]||0;
  cin.boundProg=Math.max(cin.boundProg,frac);
  if(cin.speakT>.55&&frac>.14&&frac<.92){
   const pred=Math.max(2.0,Math.min(18,cin.speakT/frac));
   cin.estSpeak=cin.estSpeak*.88+pred*.12}};
 u.onend=()=>{
  if(cin.token!==myToken)return;
  settled=true;cin.speakDone=true;cin.ttsSpeaking=false;cin.spokenProg=1;cin.boundProg=1;window.__cinUtt=null};
 u.onerror=ev=>fallback(ev&&ev.error||'error');
 // If any voice hangs without starting, fall back to the next candidate automatically
 cinTimer(()=>{
  if(!settled&&!cin.speakStarted&&cin.token===myToken&&cin.phase==='speak'&&attempt<3){
   try{speechSynthesis.cancel()}catch(e){}
   fallback('timeout');
  }},1200);
 try{
  if(speechSynthesis.paused)speechSynthesis.resume();
  speechSynthesis.speak(u);
 }catch(e){fallback('throw')}}
function startSpeak(sh,myToken){
 if(!('speechSynthesis' in window)){cin.speakStarted=false;S.VOICELABEL='NO TTS';updateCinMeta();return}
 const busy=speechSynthesis.speaking||speechSynthesis.pending;
 if(busy){cancelSpeech();cinTimer(()=>speakAttempt(sh,myToken,0),45)}
 else speakAttempt(sh,myToken,0)}
function enterShot(idx){
 if(idx>=SHOTS.length){endIntro();return}
 cin.token++;clearCinTimers();cancelSpeech();
 const sh=getShot(idx);cin.shot=idx;cin.sh=sh;cin.phase='lead';cin.phaseT=0;cin.shotT=0;cin.speakT=0;
 cin.rate=S.VOHI?.97:1.01;
 cin.subTL=buildTL(sh.sub,false,1.01);
 cin.curTL=buildTL(S.VOHI?sh.vo:sh.sub,S.VOHI,cin.rate);
 cin.leadDur=sh.lead??.45;cin.tailDur=sh.tail??.75;cin.estSpeak=cin.curTL.estDur;
 cin.spokenProg=0;cin.smoothProg=0;cin.boundProg=0;cin.usingBoundary=false;cin.speakStarted=false;cin.speakDone=false;cin.ttsSpeaking=false;cin.ttsPollT=0;cin.wordIdx=-1;cin.litIdx=-1;cin.camU=0;cin.speedMul=1;cin.focusT=sh.card?1.35:0;cin.snapCam=true;cin.riserDone=false;cin.cuesDone=[];
 AU.energy=sh.e;auSetVol(.34,.18);if(sh.fx)sfx(sh.fx);
 if(idx>0){wipe();cinTimer(flash,120);sfx('glitch')}
 $('sub').innerHTML=cin.subTL.words.map(w=>'<span class="w">'+w+'&nbsp;</span>').join('');
 const lt=$('lt');lt.classList.remove('on');
 cinTimer(()=>{$('ltT').innerHTML='<b></b>'+LOCS[idx][0];$('ltS').textContent=LOCS[idx][1];lt.classList.add('on')},280);
 const ag=$('agent');ag.querySelectorAll('b[data-w]').forEach(b=>{b.style.width=sh.type=='char'?b.dataset.w+'%':'0'});ag.classList.toggle('on',sh.type=='char');
 const cd=$('card');
 if(sh.card){const ct=$('cardT');letters(ct,sh.card[0],0);$('cardS').textContent=sh.card[1];cd.classList.remove('play');void cd.offsetWidth;cd.classList.add('play');cd.style.opacity=1}
 else cd.style.opacity=0;
 if(sh.type=='title'){document.body.classList.add('shake');cinTimer(()=>document.body.classList.remove('shake'),500)}
 if(sh.run)peds.slice(0,14).forEach(p=>{const side=Math.random()<.5?-1:1;placeNear(p,side*14,-28,8,24)});
 if(sh.crowd)peds.slice(14,24).forEach(p=>placeNear(p,sh.crowd[0],sh.crowd[1],14,8));
 player.userData.force=sh.type=='char'?'wave':null;if(sh.type=='title')player.rotation.y=Math.PI;
 updateCinMeta()}
export function cinFrame(){
 if(S.introPhase=='wait'){const a=performance.now()/1000*.04;if(Math.abs(cam.fov-50)>.05){cam.fov=50;cam.updateProjectionMatrix()}cam.position.set(Math.sin(a)*120,38+Math.sin(a*2)*5,-60+Math.cos(a)*140);cam.lookAt(0,6,-75);return}
 const now=performance.now();const dt=cin.lastNow?Math.min((now-cin.lastNow)/1000,.04):1/60;cin.lastNow=now;
 if(cin.shot<0)enterShot(0);
 if(!S.introOn)return;
 const sh=cin.sh;cin.phaseT+=dt;cin.shotT+=dt;
 if(cin.phase==='lead'){
  if(cin.phaseT>=cin.leadDur){cin.phase='speak';cin.phaseT=0;cin.speakT=0;startSpeak(sh,cin.token)}
 }else if(cin.phase==='speak'){
  cin.speakT+=dt;
  const estProg=Math.min(.99,cin.speakT/Math.max(1.2,cin.estSpeak));
  if(cin.usingBoundary){
   cin.spokenProg=Math.max(cin.spokenProg,cin.boundProg*.75+estProg*.25);
  }else{
   cin.spokenProg=Math.max(cin.spokenProg,estProg);
  }
  // poll speechSynthesis status at ~6 Hz instead of every frame to avoid Chromium IPC stalls
  cin.ttsPollT-=dt;
  if(cin.ttsPollT<=0){cin.ttsPollT=.16;const hasTTS='speechSynthesis' in window;
   if(hasTTS){cin.ttsSpeaking=speechSynthesis.speaking||speechSynthesis.pending;if(speechSynthesis.paused){try{speechSynthesis.resume()}catch(e){}}}
   else cin.ttsSpeaking=false}
  const timedOut=cin.speakDone
   ||(!cin.speakStarted&&cin.speakT>=cin.estSpeak+.2)
   ||(cin.speakStarted&&!cin.ttsSpeaking&&cin.speakT>Math.max(1.2,cin.estSpeak*.65))
   ||(cin.speakT>cin.estSpeak*2.2+3.5);
  if(timedOut){
   cin.spokenProg=1;syncSub(1,cin.subTL.words.length-1);triggerCues(1,true);
   // gracefully extend tail if camera still needs room to glide to a smooth stop
   const rem=Math.max(0,1-cin.camU);
   cin.tailDur=Math.max(cin.tailDur,Math.min(2.1,.7+rem*2.4));
   cin.phase='tail';cin.phaseT=0;auSetVol(.36,.35);
   if(sh.card)cinTimer(()=>{$('card').style.opacity=0},Math.max(200,(cin.tailDur-.48)*1000));
  }else{
   syncSub(cin.spokenProg,cin.usingBoundary?cin.wordIdx:-1);
   triggerCues(cin.spokenProg,false);
  }
 }else if(cin.phase==='tail'){
  if(!cin.riserDone&&cin.shot<SHOTS.length-1&&cin.tailDur-cin.phaseT<=Math.min(.75,cin.tailDur*.95)){cin.riserDone=true;sfx('riser')}
  if(cin.phaseT>=cin.tailDur){enterShot(cin.shot+1);return}
 }
 // smooth focus slow-down when a popup/card appears so visuals feel deliberate & silky
 if(cin.focusT>0)cin.focusT=Math.max(0,cin.focusT-dt);
 const targetMul=cin.focusT>0?.45:1;
 cin.speedMul+=(targetMul-cin.speedMul)*(1-Math.exp(-4.5*dt));
 // filter spoken progress so camera never jumps on word-boundary ticks
 const progLerp=1-Math.exp(-3.0*dt);
 cin.smoothProg+=(cin.spokenProg-cin.smoothProg)*progLerp;
 const totEst=Math.max(1.5,cin.leadDur+cin.estSpeak+cin.tailDur);
 const lw=cin.leadDur/totEst,sw=cin.estSpeak/totEst,tw=cin.tailDur/totEst;
 const targetU=cin.phase==='lead'?Math.min(1,cin.phaseT/Math.max(.01,cin.leadDur))*lw
  :cin.phase==='speak'?lw+cin.smoothProg*sw
  :lw+sw+Math.min(1,cin.phaseT/Math.max(.01,cin.tailDur))*tw;
 // velocity-damped monotonic camera progress (slows down smoothly during reveals, never snaps!)
 const uGap=Math.max(0,targetU-cin.camU);
 const camRate=(cin.phase==='tail'?4.2:2.6)*cin.speedMul;
 cin.camU=Math.min(1,cin.camU+uGap*(1-Math.exp(-camRate*dt)));
 const u=cin.camU,e=u*u*(3-2*u),t=now/1000;let p,l,fov=58+(1-u)*6;
 if(sh.type=='char'){const an=.15+u*.9;p=[Math.sin(an)*5.2,1.45+u*.25,12+Math.cos(an)*5.2];l=[0,1.4,12];fov=36+u*6;player.rotation.y=0;const li=player.userData.limbs;if(li&&li.armR){li.armR.rotation.x=-2.6+Math.sin(t*7.5)*.2;if(li.elbR)li.elbR.rotation.x=-.5-Math.sin(t*7.5)*.3}}
 else if(sh.type=='title'){p=lerp3([0,2,18],[0,2.8,14.5],e);l=[0,6,-60];fov=70-u*12}
 else{p=lerp3(sh.from,sh.to,e);l=lerp3(sh.lf,sh.lt,e)}
 const shk=sh.type=='title'&&cin.shotT<.55?(.55-cin.shotT)*.38:0;
 const px=p[0]+Math.sin(t*.7)*.1+(Math.random()-.5)*shk,py=p[1]+Math.cos(t*.55)*.07+(Math.random()-.5)*shk,pz=p[2];
 if(!cin.camPos){cin.camPos=new THREE.Vector3(px,py,pz);cin.camLook=new THREE.Vector3(l[0],l[1],l[2])}
 if(cin.snapCam){cin.camPos.set(px,py,pz);cin.camLook.set(l[0],l[1],l[2]);cam.fov=fov;cam.updateProjectionMatrix();cin.snapCam=false}
 else{const damp=1-Math.exp(-6.5*dt);
  cin.camPos.x+=(px-cin.camPos.x)*damp;cin.camPos.y+=(py-cin.camPos.y)*damp;cin.camPos.z+=(pz-cin.camPos.z)*damp;
  cin.camLook.x+=(l[0]-cin.camLook.x)*damp;cin.camLook.y+=(l[1]-cin.camLook.y)*damp;cin.camLook.z+=(l[2]-cin.camLook.z)*damp;
  const nf=cam.fov+(fov-cam.fov)*damp;if(Math.abs(nf-cam.fov)>.015){cam.fov=nf;cam.updateProjectionMatrix()}}
 cam.position.copy(cin.camPos);cam.lookAt(cin.camLook);
 const pb=$('cinProgBar');if(pb)pb.style.transform='scaleX('+Math.min(1,Math.max(0,(cin.shot+u)/SHOTS.length)).toFixed(4)+')'}
document.addEventListener('visibilitychange',()=>{if(S.introOn)cin.lastNow=performance.now()});
export function startCin(skip){
 if(S.introPhase!='wait')return;
 auInit();
 if(AU.ctx&&AU.ctx.state==='suspended'){try{AU.ctx.resume()}catch(e){}}
 auSetVol(.34,.15);
 pickVoice();
 unlockSpeech();
 r.shadowMap.autoUpdate=true;r.shadowMap.needsUpdate=true;
 S.introPhase='play';
 if(skip===true){endIntro();return}
 $('start').style.display='none';document.body.classList.remove('pre');document.body.classList.add('cin');
 cin.lastNow=performance.now();enterShot(0)}
export function introKey(){if(S.introPhase=='wait')startCin(false);else if(S.introPhase=='play')endIntro()}

export function endIntro(){if(!S.introOn)return;S.introOn=false;S.introPhase='done';cin.token++;clearCinTimers();cancelSpeech();r.shadowMap.autoUpdate=true;r.shadowMap.needsUpdate=true;
 AU.energy=1;auSetVol(.22,2);['start','sub','card','flash','popWrap','lt','agent','wipe','cinProg','cinMeta'].forEach(id=>{const el=$(id);if(el)el.style.display='none'});document.body.classList.remove('cin','pre','shake');
 cam.fov=60;cam.updateProjectionMatrix();player.userData.force=null;player.rotation.y=0;{const li=player.userData.limbs;li.armR.rotation.x=0;li.elbR.rotation.x=0}S.yaw=0;S.pitch=.35;
 say('Mission 01: Gate se andar jao, Admin Tower ke andar Director ke office se peeli file uthao, aur Canteen ke andar hari beam me do. Guards se bachna!',800);if(S.hunterStart)setMode(true)}

export function initIntroUI() {
  const letters=(el,txt,d0)=>{el.innerHTML=[...txt].map((ch,i)=>'<span class="ch" style="animation-delay:'+(d0+i*.07)+'s,'+(d0+i*.2)+'s">'+ch+'</span>').join('')};
  letters($('h1a'),'IIT',.1);letters($('h1b'),'BHAUTI',.35);
  $('pSel').onclick=()=>{S.playerKind=S.playerKind=='soldier'?'michelle':'soldier';const male=S.playerKind=='soldier',photo=$('licensePhoto');$('pSel').textContent=male?'CHARACTER: CHINTU':'CHARACTER: CHINKI';$('agent').querySelector('h2').textContent=male?'CHINTU':'CHINKI';photo.classList.toggle('female',!male);photo.querySelector('svg').setAttribute('aria-label',(male?'Male':'Female')+' student avatar');photo.querySelectorAll('.avatar-hair').forEach(h=>h.setAttribute('d',male?'M16 28C16 13 24 8 34 9c9 1 14 8 13 18-4-6-9-9-17-9-6 0-10 4-14 10z':'M15 30C14 15 22 7 32 7c12 0 17 10 15 23l-5-13c-8 4-15 5-27 13z'));playerGlb()};
  // six-axis ability hexagon on the license card
  {const S=[['ATTENDANCE',.62],['JUGAAD',.94],['SAMOSA',.99],['SLEEP',.08],['PLAN',.03],['LUCK',.12]],pt=(i,r)=>{const a=-Math.PI/2+i*Math.PI/3;return[100+Math.cos(a)*r,100+Math.sin(a)*r]};let s='';
   [1,.66,.33].forEach(f=>{s+='<polygon class="hx" points="'+S.map((_,i)=>pt(i,70*f).join(',')).join(' ')+'"/>'});
   S.forEach((q,i)=>{const[a,b]=pt(i,70),[tx,ty]=pt(i,86);s+='<line class="hl" x1="100" y1="100" x2="'+a+'" y2="'+b+'"/><text class="ht" x="'+tx+'" y="'+ty+'" text-anchor="middle" dominant-baseline="middle">'+q[0]+'</text>'});
   s+='<polygon id="hxv" points="'+S.map((q,i)=>pt(i,70*q[1]).join(',')).join(' ')+'"/>';$('hex').innerHTML=s}
  $('mSel').onclick=()=>{S.hunterStart=!S.hunterStart;$('mSel').textContent=S.hunterStart?'MODE: HUNTER ASSASSIN (STEALTH)':'MODE: OPEN WORLD'};
  $('startBtn').onclick=()=>startCin(false);$('skipStart').onclick=()=>startCin(true);$('skipBtn').onclick=()=>endIntro();
}
