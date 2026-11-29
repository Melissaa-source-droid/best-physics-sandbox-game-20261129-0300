// Skywright: a tower-builder physics sandbox.
// Shared constants: view size, ground, the sky line the tower must reach,
// the fixed step, and the toolbar's tools with their keys and colours.
export const VIEW = { width: 1280, height: 800 };
export const GROUND_Y = 720;
// The sky line the tower must pass: 280 px up from the ground is 11 metres,
// an eight-crate tower. A taller line would need a tower whose crown this
// engine cannot hold; the goal stays a real build, not a lucky one.
export const SKY_LINE_Y = 280;
export const TOOLBAR_H = 64;
export const STEP = 1 / 60;
export const GRAVITY = 1500;
export const PX_PER_M = 40;
export const MAX_PARTICLES = 650;
export const BEST_KEY = 'skywright-best-score';

// Every tool on the build toolbar, in the order it is drawn, with its key.
export const TOOLS = [
  { id: 'ball', label: 'Ball', key: '1', hint: 'click to drop a ball' },
  { id: 'box', label: 'Crate', key: '2', hint: 'click to drop a crate' },
  { id: 'plank', label: 'Plank', key: '3', hint: 'drag from one end to the other' },
  { id: 'rope', label: 'Rope', key: '4', hint: 'drag to hang a rope' },
  { id: 'spring', label: 'Spring', key: '5', hint: 'drag to stretch a spring' },
  { id: 'grab', label: 'Grab', key: '6', hint: 'drag parts around' },
  { id: 'bomb', label: 'Bomb', key: '7', hint: 'click to blast it apart' },
  { id: 'erase', label: 'Erase', key: '8', hint: 'click a part to remove it' },
  { id: 'wind', label: 'Wind', key: '9', hint: 'toggle a gusty wind' },
  { id: 'quake', label: 'Quake', key: '0', hint: 'shake the ground' },
  { id: 'flip', label: 'Flip gravity', key: 'G', hint: 'gravity pulls up instead' },
  { id: 'pause', label: 'Pause', key: 'Space', hint: 'freeze the world' },
  { id: 'clear', label: 'Clear', key: 'C', hint: 'wipe the whole build' },
];

// Material colours, one per part kind, so the eye reads what a part is.
export const COLORS = {
  ball: '#e4572e',
  ballAlt: '#f2a541',
  box: '#c98f4e',
  boxEdge: '#8a5a28',
  plank: '#a06b2e',
  plankEdge: '#6e4517',
  rope: '#5d4326',
  spring: '#4cc9f0',
  bomb: '#d62828',
  ground: '#5b7a3a',
  groundTop: '#7fae4e',
  skyTop: '#7ec8e3',
  skyBottom: '#fde8c8',
  line: '#ffd166',
};
