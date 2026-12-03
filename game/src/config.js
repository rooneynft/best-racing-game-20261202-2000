// MONSOON BAY GP — tuning, cars, track sections. One clear job: the numbers.
export const GAME_NAME = 'MONSOON BAY GP';
export const TOTAL_LAPS = 3;
export const SEGMENT_LENGTH = 200;
export const RUMBLE_LENGTH = 3;
export const ROAD_WIDTH = 2200;
export const LANES = 3;
export const CAMERA_HEIGHT = 1080;
export const FIELD_OF_VIEW = 100;
export const CAMERA_DEPTH = 1 / Math.tan(((FIELD_OF_VIEW / 2) * Math.PI) / 180);
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
export const DRAW_DISTANCE = 180;
export const FOG_DENSITY = 5;
export const CENTRIFUGAL = 0.32;

export const MAX_SPEED = SEGMENT_LENGTH * 60; // 12000 units/s
export const ACCEL = MAX_SPEED / 4.5;
export const BRAKING = -MAX_SPEED * 0.9;
export const DECEL = -MAX_SPEED / 6;
export const OFFROAD_DECEL = -MAX_SPEED / 1.4;
export const OFFROAD_LIMIT = MAX_SPEED / 4;
export const NITRO_BOOST = MAX_SPEED * 0.22;
export const NITRO_DRAIN = 0.45; // meter per second while boosting
export const NITRO_CHARGE_DRIFT = 0.22; // meter per second while drifting
export const NITRO_CHARGE_LAP = 0.35; // meter on lap line

// Display speed: top speed reads ~340 km/h.
export const KMH_TOP = 340;

export const PLAYER_WIDTH = 0.52; // in road-half-width units
export const CAR_LENGTH = 1.0; // in segments, for collision spacing

// The three cars the player can pick on the title screen.
export const PLAYER_CARS = [
  {
    id: 'kelapa',
    name: 'KELAPA S',
    tag: 'Balanced · all-rounder',
    color: '#19c2b8',
    dark: '#0a7a74',
    accent: '#ffe45e',
    topSpeed: 1.0,
    accel: 1.0,
    grip: 1.0,
    desc: 'Even everywhere. The safe pick for a first win.',
  },
  {
    id: 'badai',
    name: 'BADAI GT',
    tag: 'Top speed · loose rear',
    color: '#ff4d6d',
    dark: '#a3122e',
    accent: '#ffffff',
    topSpeed: 1.06,
    accel: 0.92,
    grip: 0.86,
    desc: 'Fastest on the beach straight, slides in the hairpin.',
  },
  {
    id: 'ombak',
    name: 'OMBAK R',
    tag: 'Grip · rocket launch',
    color: '#ffb020',
    dark: '#a86a00',
    accent: '#12355b',
    topSpeed: 0.95,
    accel: 1.12,
    grip: 1.18,
    desc: 'Grips the corners and launches off the lights.',
  },
];

// The seven AI rivals: distinct colours, names and driving styles.
export const AI_DRIVERS = [
  { name: 'VANCE', color: '#e33e2b', dark: '#7d1508', skill: 0.99, aggression: 0.9 },
  { name: 'CHEN', color: '#7a5cff', dark: '#3d1f9e', skill: 0.97, aggression: 0.7 },
  { name: 'LINDQVIST', color: '#e8e8e8', dark: '#8a8f98', skill: 0.95, aggression: 0.6 },
  { name: 'OKAFOR', color: '#37c978', dark: '#14663a', skill: 0.93, aggression: 0.85 },
  { name: 'MARSH', color: '#ff7ad9', dark: '#a1237f', skill: 0.91, aggression: 0.5 },
  { name: 'DUARTE', color: '#4db8ff', dark: '#145a8a', skill: 0.89, aggression: 0.75 },
  { name: 'KOVAC', color: '#c9a227', dark: '#6e5605', skill: 0.87, aggression: 0.65 },
];

// Track sections: [segments, curve, hillY]. A lap is one pass over all of them.
export const TRACK_SECTIONS = [
  { name: 'Start straight', segments: 60, curve: 0, hill: 0 },
  { name: 'Beach sweeper', segments: 70, curve: 2, hill: 0 },
  { name: 'Palm S — left', segments: 40, curve: -3, hill: 0 },
  { name: 'Palm S — right', segments: 40, curve: 3, hill: 0 },
  { name: 'Hairpin', segments: 50, curve: -5, hill: 0 },
  { name: 'Hill climb', segments: 80, curve: 1, hill: 900 },
  { name: 'Crest dive', segments: 60, curve: -2, hill: -900 },
  { name: 'Coastal sweeper', segments: 90, curve: 3, hill: 0 },
  { name: 'Chicane — left', segments: 30, curve: -4, hill: 0 },
  { name: 'Chicane — right', segments: 30, curve: 4, hill: 0 },
  { name: 'Final straight', segments: 80, curve: 0, hill: 0 },
];

export const COLORS = {
  skyTop: '#232c52',
  skyMid: '#7a4a6b',
  skyHorizon: '#ff9a56',
  sun: '#ffd9a0',
  sea: '#1f7a8c',
  seaDeep: '#155e6e',
  mountain: '#4a3560',
  mountainFar: '#5d4370',
  sandLight: '#d9b380',
  sandDark: '#cda671',
  sandFar: '#c39a68',
  roadLight: '#3b404c',
  roadDark: '#363b46',
  rumbleLight: '#f2ede4',
  rumbleDark: '#c0392b',
  lane: '#e8e3c8',
  fog: '#e88a5f',
  hudInk: '#ffffff',
  hudDim: '#ffd9a0',
};
