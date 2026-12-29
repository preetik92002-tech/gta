// Shared mutable runtime state for IIT BHAUTI.
// ES module exports are read-only, so cross-module mutable flags live here.

let savedPins = [];
try {
  savedPins = JSON.parse(localStorage.getItem('iitb_pins') || '[]').slice(0, 5);
} catch (e) {
  savedPins = [];
}

export const S = {
  // Preloader flag (15-second warm-up before start screen)
  loading: true,

  // Intro & audio flags
  introOn: true,
  introPhase: 'wait',
  musicOn: true,

  // Speech synthesis voice cache
  FIXED_VOICE: null,
  VOICE: null,
  VOHI: false,
  VOICE_M: null,
  VOICE_F: null,
  VOICE_M_HI: false,
  VOICE_F_HI: false,
  VOICELABEL: 'AUTO',
  VOICE_LIST_HI: [],
  VOICE_LIST_EN: [],
  FAILED_VOICES: new Set(),

  // Player & camera state
  indoor: false,
  autoTime: false,
  viewFPP: false,
  ads: false,
  shoulder: 1,
  vy: 0,
  hp: 100,
  st: 100,
  money: 100,
  doc: false,
  state: 'play',
  yaw: 0,
  pitch: 0.35,
  dist: 10,
  keys: {},
  msgT: 0,
  wanted: 0,
  wantedT: 0,
  gtime: 10,
  bigMap: false,
  playerKind: 'soldier',

  // Collision / shout cooldown
  lastBumpShout: 0,

  // Hunter Assassin (stealth) mode
  hunter: false,
  hunterStart: false,
  kills: 0,

  // Combat, healing & PUBG-style gear
  healItems: 3,
  maxHeal: 5,
  bagLv: 0,
  outfit: 'Default',
  healT: 0,
  immune: 0,
  atkCD: 0,
  punchAnim: 0,
  shakeT: 0,

  // Character emote state
  emote: null,
  emoteT: 0,

  // Cafes & food buffs
  menuOpen: false,
  cafeCur: null,
  boostT: 0,
  eatT: 0,

  // Big map & pins
  pins: savedPins,
  mapOpen: false,
  bmHover: null,

  // 3D avatar loading & UI state
  seatsDone: false,
  lastStars: 0,
  paused: false,
  prePauseVol: 0.22,

  // Frame loop & performance cache counters
  frameN: 0,
  grainFlip: 0,
  miniBgCount: -1
};
