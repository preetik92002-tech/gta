// Synthesized Web Audio music, ambience, reverb, and SFX (no external audio files).
import { S } from '../core/state.js';

// ----- synthesized music + sfx (WebAudio, all original, no samples) -----
export const AU={ctx:null,m:null,nb:null,step:0,next:0,timer:null,energy:0,BPM:104};
export function auInit(){if(AU.ctx)return;try{const c=AU.ctx=new(window.AudioContext||window.webkitAudioContext)();AU.m=c.createGain();AU.m.gain.value=.5;
 const comp=c.createDynamicsCompressor();AU.m.connect(comp);comp.connect(c.destination);
 AU.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=AU.nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 // generated hall reverb: everything goes to a bus that feeds dry + a convolver
 AU.bus=c.createGain();AU.bus.connect(AU.m);AU.padG=c.createGain();AU.padG.connect(AU.bus);const cv2=c.createConvolver(),len=c.sampleRate*2.6,ir=c.createBuffer(2,len,c.sampleRate);
 for(let ch=0;ch<2;ch++){const dd=ir.getChannelData(ch);for(let i=0;i<len;i++)dd[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}
 cv2.buffer=ir;const wet=c.createGain();wet.gain.value=.28;AU.bus.connect(cv2);cv2.connect(wet);wet.connect(AU.m);
 ambience();AU.next=c.currentTime+.1;AU.timer=setInterval(auSched,25)}catch(e){AU.ctx=null}}
// crowd murmur + wind loops, random bird chirps and distant horns, so the campus never sounds empty
function ambience(){const c=AU.ctx;
 [[500,.05],[180,.07]].forEach(([fq,vol])=>{const s=c.createBufferSource();s.buffer=AU.nb;s.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=fq;f.Q.value=.6;const g=c.createGain();g.gain.value=vol;
  const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=.17+fq/4000;lg.gain.value=vol*.5;lfo.connect(lg);lg.connect(g.gain);lfo.start();s.connect(f);f.connect(g);g.connect(AU.m);s.start()});
 AU.amb=setInterval(()=>{if(!AU.ctx)return;const t=c.currentTime+.05;
  if(Math.random()<.7){const n=2+Math.floor(Math.random()*3),base=2400+Math.random()*1800;for(let i=0;i<n;i++)tone('sine',base,t+i*.11,.005,.07,.05,0,base*1.5)}
  if(Math.random()<.12){tone('square',320,t,.02,.35,.03,900);tone('square',400,t+.02,.02,.35,.025,900)}},2200)}
function auSched(){const c=AU.ctx;while(AU.next<c.currentTime+.15){auStep(AU.step,AU.next);AU.next+=60/AU.BPM/4;AU.step++}}
function env(g,t,a,d,pk){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(pk,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function tone(type,f,t,a,d,pk,lp,f2,pan){const c=AU.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+a+d);
 let out=o;if(lp){const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=lp;o.connect(fl);out=fl}out.connect(g);if(pan!==undefined&&c.createStereoPanner){const pn=c.createStereoPanner();pn.pan.value=pan;g.connect(pn);pn.connect(AU.bus)}else g.connect(AU.bus);env(g,t,a,d,pk);o.start(t);o.stop(t+a+d+.05)}
function noise(t,d,pk,type,fr,fr2){const c=AU.ctx,s=c.createBufferSource();s.buffer=AU.nb;const f=c.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(fr,t);if(fr2)f.frequency.exponentialRampToValueAtTime(fr2,t+d);const g=c.createGain();s.connect(f);f.connect(g);g.connect(AU.bus);env(g,t,fr2?d*.9:.002,fr2?d*.1:d,pk);s.start(t);s.stop(t+d+.1)}
const SC=[0,1,4,5,7,8,11,12],ROOT=261.63; // Bhairav scale
const LEAD=[0,-1,2,-1,4,-1,3,2,1,-1,0,-1,2,-1,1,-1,0,-1,2,-1,4,-1,5,4,3,-1,2,-1,1,-1,0,-1],BASS=[65.41,65.41,69.3,65.41];
const CH=[[130.81,164.81,196],[138.59,174.61,207.65],[130.81,164.81,196],[98,123.47,146.83]];
function pad(t,bi){const c=AU.ctx,dur=60/AU.BPM*4.4,ch=CH[bi%4];ch.concat([ch[0]*2]).forEach((f,j)=>{const o=c.createOscillator(),g=c.createGain(),fl=c.createBiquadFilter();o.type='sawtooth';o.frequency.value=f*(1+(j-1.5)*.003);
 fl.type='lowpass';fl.frequency.setValueAtTime(400,t);fl.frequency.linearRampToValueAtTime(400+AU.energy*450,t+dur*.6);o.connect(fl);fl.connect(g);g.connect(AU.padG);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05,t+.8);g.gain.linearRampToValueAtTime(.0001,t+dur);o.start(t);o.stop(t+dur+.1)})}
function duck(t){if(!AU.padG)return;const g=AU.padG.gain;g.cancelScheduledValues(t);g.setValueAtTime(.25,t);g.linearRampToValueAtTime(1,t+.28)}
function tab(t,f,pk){tone('sine',f,t,.002,.16,pk,0,f*.6);noise(t,.05,pk*.4,'bandpass',f*6)}
function auStep(s,t){const e=AU.energy,i=s%16,bar=Math.floor(s/16);
 if(i==0)pad(t,bar);
 if(e>=1){if(i==0||i==6||i==10){tone('sine',130,t,.002,.22,.9,0,42);duck(t)}if(i==4||i==12){noise(t,.15,.5,'bandpass',1800);tone('triangle',220,t,.002,.1,.3)}if(i%4==0)tone('sawtooth',BASS[bar%4],t,.01,.4,.35,300)}
 if(e>=2){if(i%2==0)noise(t,.04,.18,'highpass',7000);if(i==3||i==11)tone('sine',180,t,.002,.15,.5,0,70);if(i==2||i==7||i==13)tab(t,320,.35);if(i==9||i==15)tab(t,520,.25)}
 if(e>=3){if(i==0)tone('sine',55,t,.005,.9,.9,0,38);if(i%2==1)noise(t,.03,.1,'highpass',9000);if(i%4==2)tone('square',ROOT*Math.pow(2,SC[(bar*2)%8]/12)/2,t,.005,.08,.07,1500);
  if(i%2==1){const a=SC[(i*3+bar)%8];tone('triangle',ROOT*2*Math.pow(2,a/12),t,.002,.12,.12,3000,undefined,Math.sin(s*.7)*.7)}}
 const n=LEAD[s%32];if(n>=0&&(e>=1||i==0)){const fr=ROOT*Math.pow(2,SC[n]/12)*(e>=2?1:.5);tone('triangle',fr,t,.003,.35,.28,2400,undefined,Math.sin(s)*.5);tone('sawtooth',fr*2,t,.002,.12,.05,3000)}}
export function sfx(k){if(!AU.ctx)return;const t=AU.ctx.currentTime+.01;
 if(k=='boom'){tone('sine',150,t,.002,1.4,1.4,0,28);noise(t,.7,.6,'lowpass',500);tone('sawtooth',55,t,.005,.9,.25,200)}
 if(k=='whoosh')noise(t,1.2,.5,'bandpass',300,3500);
 if(k=='riser'){noise(t,1.3,.45,'bandpass',200,7000);tone('sawtooth',110,t,1.2,.1,.12,1200,880)}
 if(k=='glitch')for(let i=0;i<7;i++)tone('square',200+Math.random()*1800,t+i*.035,.002,.03,.08,3000);
 if(k=='thump'){tone('sine',60,t,.002,.25,.8,0,40);tone('sine',60,t+.2,.002,.25,.6,0,40)}
 if(k=='scratch'){noise(t,.35,.6,'bandpass',3000);tone('sawtooth',900,t,.01,.3,.15,0,120)}
 if(k=='stinger')[0,.18,.36].forEach((d,j)=>tone('square',[392,392,523][j],t+d,.005,.25,.18,1800));
 if(k=='whistle'){[0,.38].forEach(d=>tone('sine',2700,t+d,.004,.3,.2,0,3100));noise(t,.7,.08,'highpass',5000)}
 if(k=='bark')[0,.22].forEach(d=>{tone('sawtooth',380,t+d,.003,.12,.35,1400,160);noise(t+d,.08,.2,'bandpass',900)});
 if(k=='braam'){[55,55.4,82.4].forEach(f=>tone('sawtooth',f,t,.05,2.2,.28,260,f*.99));tone('sine',40,t,.005,1.8,.9,0,28);noise(t,1.2,.4,'lowpass',900,150)}
 if(k=='sip')for(let i=0;i<3;i++)noise(t+i*.2,.15,.22,'bandpass',900+i*300,400+i*100);
 if(k=='bump'){tone('sine',120,t,.003,.14,.42,0,48);noise(t,.08,.18,'lowpass',420)}
 if(k=='pop')tone('sine',880,t,.003,.12,.25,0,1400)}
export function auSetVol(v,sec){if(!AU.ctx)return;const g=AU.m.gain,t=AU.ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+sec)}
addEventListener('keydown',e=>{if(e.code=='KeyN'&&AU.ctx&&!S.introOn){S.musicOn=!S.musicOn;auSetVol(S.musicOn?.15:0,.3)}});
