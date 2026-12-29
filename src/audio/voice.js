// Web Speech API voice selection, Edge/Chrome offline fallback, and gender-matched shouts.
import { S } from '../core/state.js';
import { updateCinMeta } from '../intro/cinematic.js';

// ----- Hinglish voice-over (synced speech-driven intro engine with Edge/Chrome fallbacks) -----


export const FEM_VOICE_RE=/swara|heera|kalpana|neerja|shruti|kavya|ananya|aditi|raveena|priya|female|woman|zira|hazel|susan|aria|jenny|samantha|victoria|karen|moira|tessa|fiona|sonia|libby|natasha|veena|lekha/i;
export const MALE_VOICE_RE=/madhur|hemant|prabhat|ravi|arjun|male|man|david|mark|george|guy|ryan|daniel|alex|fred|richard|andrew|brian|christopher|eric|jacob|william|rishi/i;
export function rankVoice(v,langRe,genRe){
 if(!langRe.test(v.lang))return -1;
 let s=1;
 // Strongly prefer natural/neural Hindi (hi-IN) & Indian English (en-IN) voices over robotic legacy SAPI voices
 if(/^hi[-_]IN/i.test(v.lang))s+=40;
 else if(/^hi/i.test(v.lang))s+=30;
 else if(/^en[-_]IN/i.test(v.lang))s+=20;
 if(/natural|neural|google हिन्दी/i.test(v.name))s+=35;
 if(/madhur/i.test(v.name))s+=18;
 else if(/swara|prabhat|neerja/i.test(v.name))s+=14;
 if(/hemant|kalpana|ravi|heera/i.test(v.name))s-=12;
 if(S.FAILED_VOICES.has(v.name))s-=100;
 if(/google/i.test(v.name))s+=6;
 if(genRe&&genRe.test(v.name))s+=4;
 return s}
export function pickVoice(){if(!('speechSynthesis' in window)){S.VOICELABEL='TIMED (NO TTS)';return}
 const vs=speechSynthesis.getVoices();if(!vs||!vs.length){S.VOICELABEL='LOADING...';return}
 // Keep ONE fixed voice across the entire game once selected (unless it explicitly fails)
 if(S.FIXED_VOICE&&!S.FAILED_VOICES.has(S.FIXED_VOICE.name)){
  S.VOICE=S.VOICE_M=S.VOICE_F=S.FIXED_VOICE;
  S.VOHI=S.VOICE_M_HI=S.VOICE_F_HI=/^hi/i.test(S.FIXED_VOICE.lang);
  S.VOICELABEL=(S.VOHI?'HI-IN':'EN-IN')+' · LOCKED';
  return;
 }
 const sortBy=(re,genRe)=>vs.filter(v=>re.test(v.lang)).sort((a,b)=>rankVoice(b,re,genRe)-rankVoice(a,re,genRe));
 S.VOICE_LIST_HI=sortBy(/^hi/i);
 S.VOICE_LIST_EN=sortBy(/^en[-_]IN/i).concat(sortBy(/^en(?![-_]IN)/i));
 if(!S.VOICE_LIST_EN.length)S.VOICE_LIST_EN=vs.slice();
 const chosen=S.VOICE_LIST_HI.find(v=>!S.FAILED_VOICES.has(v.name))||S.VOICE_LIST_EN.find(v=>!S.FAILED_VOICES.has(v.name))||vs[0]||null;
 S.FIXED_VOICE=chosen;
 S.VOICE=S.VOICE_M=S.VOICE_F=chosen;
 S.VOHI=S.VOICE_M_HI=S.VOICE_F_HI=!!(chosen&&/^hi/i.test(chosen.lang));
 S.VOICELABEL=chosen?((S.VOHI?'HI-IN':chosen.lang.toUpperCase())+(chosen.localService?'':' · NET')):'TIMED';
 if(typeof updateCinMeta==='function'&&S.introOn&&S.introPhase==='play')updateCinMeta()}


export function initVoice() {
  if ('speechSynthesis' in window) {
    pickVoice();
    try { speechSynthesis.addEventListener('voiceschanged', pickVoice); }
    catch (e) { speechSynthesis.onvoiceschanged = pickVoice; }
  }
}

export function isCharFemale(m) {
  return !!(m && m.userData && (m.userData.female || /female/i.test(m.userData.rbName || '')));
}

export function shout(en, hi, isFemale = false, legacy = false) {
  if (!('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); } catch (e) {}
  if (!S.FIXED_VOICE) pickVoice();
  const v = S.FIXED_VOICE || S.VOICE;
  const useHi = !!(v && /^hi/i.test(v.lang)) || S.VOHI;
  setTimeout(() => {
    const u = new SpeechSynthesisUtterance(useHi ? hi : en);
    if (v) { u.voice = v; u.lang = v.lang; }
    else u.lang = 'hi-IN';
    // Natural, consistent Hindi tone without jarring pitch/voice switches
    u.rate = 0.98;
    u.pitch = isFemale ? 1.06 : 0.96;
    u.volume = 1;
    try {
      if (speechSynthesis.paused) speechSynthesis.resume();
      speechSynthesis.speak(u);
    } catch (e) {}
  }, 35);
}
