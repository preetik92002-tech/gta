// Web Speech API voice selection, Edge/Chrome offline fallback, and gender-matched shouts.
import { S } from '../core/state.js';
import { updateCinMeta } from '../intro/cinematic.js';

// ----- Hinglish voice-over (synced speech-driven intro engine with Edge/Chrome fallbacks) -----


export const FEM_VOICE_RE=/swara|heera|kalpana|neerja|shruti|kavya|ananya|aditi|raveena|priya|female|woman|zira|hazel|susan|aria|jenny|samantha|victoria|karen|moira|tessa|fiona|sonia|libby|natasha|veena|lekha/i;
export const MALE_VOICE_RE=/madhur|hemant|prabhat|ravi|arjun|male|man|david|mark|george|guy|ryan|daniel|alex|fred|richard|andrew|brian|christopher|eric|jacob|william|rishi/i;
export function rankVoice(v,langRe,genRe){
 if(!langRe.test(v.lang))return -1;
 let s=1;
 // Prefer reliable offline/local voices so Edge Online (Natural) failures don't silence the intro
 if(v.localService)s+=12;
 if(S.FAILED_VOICES.has(v.name))s-=50;
 if(/google/i.test(v.name))s+=5;
 if(/microsoft/i.test(v.name))s+=3;
 if(/swara|madhur|neerja|prabhat|heera|kalpana/i.test(v.name))s+=2;
 if(genRe&&genRe.test(v.name))s+=10;
 return s}
export function pickVoice(){if(!('speechSynthesis' in window)){S.VOICELABEL='TIMED (NO TTS)';return}
 const vs=speechSynthesis.getVoices();if(!vs||!vs.length){S.VOICELABEL='LOADING...';return}
 const sortBy=(re,genRe)=>vs.filter(v=>re.test(v.lang)).sort((a,b)=>rankVoice(b,re,genRe)-rankVoice(a,re,genRe));
 S.VOICE_LIST_HI=sortBy(/^hi/i);
 S.VOICE_LIST_EN=sortBy(/^en[-_]IN/i).concat(sortBy(/^en(?![-_]IN)/i));
 if(!S.VOICE_LIST_EN.length)S.VOICE_LIST_EN=vs.slice();
 S.VOICE=S.VOICE_LIST_HI.find(v=>!S.FAILED_VOICES.has(v.name))||null;
 S.VOHI=!!S.VOICE;
 if(!S.VOICE)S.VOICE=S.VOICE_LIST_EN.find(v=>!S.FAILED_VOICES.has(v.name))||vs[0];
 const bestMatch=(re,genRe)=>vs.filter(v=>re.test(v.lang)&&genRe.test(v.name)&&!S.FAILED_VOICES.has(v.name)).sort((a,b)=>rankVoice(b,re,genRe)-rankVoice(a,re,genRe))[0]||null;
 const hiF=bestMatch(/^hi/i,FEM_VOICE_RE),hiM=bestMatch(/^hi/i,MALE_VOICE_RE);
 const enF=bestMatch(/^en[-_]IN/i,FEM_VOICE_RE)||bestMatch(/^en/i,FEM_VOICE_RE);
 const enM=bestMatch(/^en[-_]IN/i,MALE_VOICE_RE)||bestMatch(/^en/i,MALE_VOICE_RE);
 S.VOICE_F=hiF||(S.VOHI?S.VOICE:(enF||S.VOICE));S.VOICE_F_HI=!!(hiF||S.VOHI);
 S.VOICE_M=hiM||(S.VOHI?S.VOICE:(enM||S.VOICE));S.VOICE_M_HI=!!(hiM||S.VOHI);
 S.VOICELABEL=S.VOICE?((S.VOHI?'HI-IN':S.VOICE.lang.toUpperCase())+(S.VOICE.localService?'':' · NET')):'TIMED';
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
  const v = legacy ? S.VOICE : (isFemale ? (S.VOICE_F || S.VOICE) : (S.VOICE_M || S.VOICE));
  const useHi = legacy ? S.VOHI : (isFemale ? S.VOICE_F_HI : S.VOICE_M_HI);
  const distinctGender = isFemale
    ? (!S.VOICE_F || !FEM_VOICE_RE.test(S.VOICE_F.name))
    : (!S.VOICE_M || !MALE_VOICE_RE.test(S.VOICE_M.name));
  setTimeout(() => {
    const u = new SpeechSynthesisUtterance(useHi ? hi : en);
    if (v) { u.voice = v; u.lang = v.lang; }
    else u.lang = useHi ? 'hi-IN' : 'en-IN';
    u.rate = legacy ? 1.15 : (isFemale ? 1.12 : 1.05);
    u.pitch = legacy ? 0.7 : (isFemale ? (distinctGender ? 1.36 : 1.12) : (distinctGender ? 0.7 : 0.86));
    u.volume = 1;
    try {
      if (speechSynthesis.paused) speechSynthesis.resume();
      speechSynthesis.speak(u);
    } catch (e) {}
  }, 35);
}
