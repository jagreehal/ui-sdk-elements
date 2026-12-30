import { PERCUSSION } from "./percussion.ts"
import {
  C4,
  bass,
  bow,
  brass,
  drum,
  effect,
  keys,
  mallet,
  pluck,
  string,
  synth,
  tone,
  voice,
  wind,
  type Definition
} from "./recipes.ts"

const sax = (home: number, low: number, name: string) =>
  wind(
    name,
    home,
    tone({
      wave: [1, 0.8, 0.7, 0.5, 0.42, 0.3, 0.22, 0.16, 0.1, 0.07],
      env: [0.03, 0.2, 0.8, 0.09],
      cutoff: [low * 1.8, low, 0.12],
      vibrato: [5, 16],
      breath: 0.05,
      drive: 1.6
    })
  )

export const INSTRUMENTS = {
  ...PERCUSSION,
  piano: keys(
    "Piano",
    60,
    tone({
      wave: [1, 0.62, 0.34, 0.3, 0.17, 0.12, 0.08, 0.05, 0.03],
      env: [0.003, 1.9, 0, 0.22],
      cutoff: [6500, 1500, 0.7],
      unison: [2, 3]
    })
  ),
  "honky-tonk": keys(
    "Honky-tonk piano",
    60,
    tone({
      wave: [1, 0.7, 0.45, 0.35, 0.25, 0.18, 0.1],
      env: [0.003, 1.2, 0, 0.12],
      cutoff: [6500, 2400, 0.4],
      unison: [2, 22]
    })
  ),
  keys: keys(
    "Electric piano",
    60,
    tone({ wave: "sine", env: [0.004, 1.5, 0.1, 0.2], cutoff: [4500, 3000, 0.5], fm: [1, 1.1], tremolo: [4.6, 0.18] })
  ),
  clavinet: keys(
    "Clavinet",
    60,
    tone({ wave: "square", env: [0.002, 0.5, 0.05, 0.05], cutoff: [5200, 1100, 0.14], q: 4 })
  ),
  harpsichord: keys("Harpsichord", 60, string({ ring: 2.2, bright: 1, release: 0.1 })),
  "church-organ": keys(
    "Church organ",
    60,
    tone({
      wave: [1, 0.8, 0.35, 0.7, 0, 0.3, 0, 0.5, 0, 0, 0, 0.2, 0, 0, 0, 0.25],
      env: [0.05, 0.1, 1, 0.3],
      cutoff: [5200, 5200, 0.1],
      unison: [2, 5],
      breath: 0.015
    })
  ),
  organ: keys(
    "Drawbar organ",
    60,
    tone({
      wave: [1, 0.9, 0.8, 0.35, 0, 0.25, 0, 0.3],
      env: [0.004, 0.08, 0.9, 0.05],
      cutoff: [4200, 3600, 0.06],
      vibrato: [6.4, 9],
      tremolo: [6.4, 0.22],
      drive: 1.5
    })
  ),
  accordion: keys(
    "Accordion",
    60,
    tone({
      wave: [1, 0.5, 0.7, 0.4, 0.5, 0.25, 0.3, 0.15, 0.2],
      env: [0.04, 0.1, 0.95, 0.08],
      cutoff: [4800, 4200, 0.1],
      unison: [3, 14]
    })
  ),
  celesta: keys(
    "Celesta",
    72,
    tone({ wave: "sine", env: [0.002, 1.1, 0, 0.7], cutoff: [9000, 6000, 0.3], fm: [4, 0.6] })
  ),
  "music-box": keys(
    "Music box",
    79,
    tone({ wave: "sine", env: [0.001, 1.4, 0, 1.2], cutoff: [12000, 8000, 0.3], fm: [5.4, 0.35] })
  ),

  vibraphone: mallet(
    "Vibraphone",
    60,
    tone({
      wave: [1, 0, 0, 0.22, 0, 0, 0, 0, 0, 0.05],
      env: [0.002, 2.4, 0, 0.8],
      cutoff: [6000, 3500, 0.4],
      tremolo: [5.2, 0.4]
    })
  ),
  marimba: mallet(
    "Marimba",
    60,
    tone({ wave: [1, 0, 0, 0.3, 0, 0, 0, 0, 0, 0.08], env: [0.002, 0.42, 0, 0.3], cutoff: [5000, 1400, 0.1] })
  ),
  xylophone: mallet(
    "Xylophone",
    72,
    tone({ wave: [1, 0, 0.45, 0, 0, 0.2, 0, 0, 0.1], env: [0.001, 0.22, 0, 0.16], cutoff: [9000, 4000, 0.06] })
  ),
  glockenspiel: mallet(
    "Glockenspiel",
    84,
    tone({ wave: "sine", env: [0.001, 1.3, 0, 1], cutoff: [14000, 9000, 0.3], fm: [2.76, 0.7] })
  ),
  "tubular-bells": mallet(
    "Tubular bells",
    60,
    tone({ wave: "sine", env: [0.002, 3, 0, 2.4], cutoff: [9000, 4500, 1], fm: [3.5, 1.5] })
  ),
  "steel-drum": mallet(
    "Steel drum",
    67,
    tone({ wave: [1, 0.55, 0.2, 0.18, 0.05], env: [0.004, 0.75, 0, 0.35], cutoff: [6500, 2000, 0.2], fm: [2.01, 0.45] })
  ),
  kalimba: mallet(
    "Kalimba",
    67,
    tone({ wave: "sine", env: [0.002, 0.7, 0, 0.5], cutoff: [6000, 2500, 0.12], fm: [6.2, 0.4] })
  ),

  "nylon-guitar": pluck("Nylon guitar", 55, string({ ring: 2, bright: 0.35, release: 0.16, strum: 0.012 })),
  guitar: pluck("Steel guitar", 55, string({ ring: 2.8, bright: 0.75, release: 0.14, strum: 0.014 })),
  "clean-guitar": pluck(
    "Clean electric guitar",
    55,
    string({ ring: 2.4, bright: 0.6, release: 0.08, strum: 0.008, cutoff: 3600, drive: 1.3 })
  ),
  "muted-guitar": pluck("Muted guitar", 55, string({ ring: 0.22, bright: 0.65, release: 0.04, strum: 0.005 })),
  overdrive: pluck(
    "Overdriven guitar",
    55,
    string({ ring: 5, bright: 0.7, release: 0.08, cutoff: 3400, drive: 7, strum: 0.004 })
  ),
  fuzz: pluck("Distorted guitar", 40, string({ ring: 6, bright: 0.85, release: 0.06, cutoff: 4200, drive: 24 })),
  "lead-guitar": pluck(
    "Lead guitar",
    67,
    tone({ wave: "sawtooth", env: [0.006, 0.4, 0.8, 0.12], cutoff: [4200, 3000, 0.3], vibrato: [5.6, 28], drive: 9 })
  ),
  "slide-guitar": pluck(
    "Slide guitar",
    60,
    tone({
      wave: "sawtooth",
      env: [0.01, 0.9, 0.35, 0.2],
      cutoff: [3800, 1800, 0.4],
      vibrato: [5.4, 22],
      drive: 2.5,
      glide: true
    })
  ),
  harp: pluck("Harp", 64, string({ ring: 3, bright: 0.3, release: 1.6, strum: 0.035 })),
  banjo: pluck("Banjo", 62, string({ ring: 0.8, bright: 1, release: 0.12, strum: 0.01 })),
  mandolin: pluck("Mandolin", 69, string({ ring: 0.9, bright: 0.95, release: 0.1, strum: 0.008 })),
  ukulele: pluck("Ukulele", 67, string({ ring: 0.9, bright: 0.4, release: 0.12, strum: 0.012 })),
  koto: pluck("Koto", 64, string({ ring: 1.8, bright: 0.9, release: 0.6 })),
  sitar: pluck("Sitar", 60, string({ ring: 3.4, bright: 1, release: 0.7, drive: 3.5, cutoff: 6500 })),
  oud: pluck("Oud", 55, string({ ring: 1.1, bright: 0.5, release: 0.2 })),

  "upright-bass": bass("Upright bass", 36, string({ ring: 1.6, bright: 0.22, release: 0.1, cutoff: 1500 })),
  bass: bass(
    "Electric bass",
    36,
    tone({ wave: [1, 0.6, 0.3, 0.2, 0.1, 0.05], env: [0.004, 1.1, 0.25, 0.07], cutoff: [1500, 600, 0.16] })
  ),
  "pick-bass": bass(
    "Picked bass",
    36,
    tone({ wave: "sawtooth", env: [0.002, 0.9, 0.35, 0.05], cutoff: [2800, 900, 0.14], drive: 2.4 })
  ),
  "slap-bass": bass(
    "Slap bass",
    36,
    tone({ wave: "sawtooth", env: [0.001, 0.5, 0.15, 0.05], cutoff: [5200, 700, 0.07], q: 3 })
  ),
  "synth-bass": bass(
    "Synth bass",
    36,
    tone({ wave: "sawtooth", env: [0.003, 0.4, 0.5, 0.06], cutoff: [1900, 420, 0.16], q: 3, unison: [2, 10] })
  ),
  "acid-bass": bass(
    "Acid bass",
    36,
    tone({ wave: "sawtooth", env: [0.002, 0.3, 0.4, 0.04], cutoff: [3400, 300, 0.13], q: 14, drive: 2 })
  ),
  "sub-bass": bass(
    "Sub bass",
    31,
    tone({ wave: [1, 0.12, 0.04], env: [0.006, 1.6, 0.6, 0.12], cutoff: [900, 400, 0.1], drive: 1.6 })
  ),
  "reese-bass": bass(
    "Reese bass",
    33,
    tone({ wave: "sawtooth", env: [0.01, 0.2, 0.95, 0.1], cutoff: [900, 700, 0.4], unison: [3, 34], drive: 2 })
  ),

  violin: bow(
    "Violin",
    69,
    tone({
      wave: "sawtooth",
      env: [0.07, 0.15, 0.9, 0.14],
      cutoff: [2600, 4200, 0.2],
      vibrato: [5.8, 20],
      breath: 0.02
    })
  ),
  viola: bow(
    "Viola",
    60,
    tone({
      wave: "sawtooth",
      env: [0.08, 0.15, 0.9, 0.15],
      cutoff: [1900, 2900, 0.2],
      vibrato: [5.4, 17],
      breath: 0.02
    })
  ),
  cello: bow(
    "Cello",
    48,
    tone({
      wave: "sawtooth",
      env: [0.08, 0.2, 0.9, 0.18],
      cutoff: [1300, 2100, 0.25],
      vibrato: [5.1, 16],
      breath: 0.02
    })
  ),
  "double-bass": bow(
    "Bowed double bass",
    36,
    tone({ wave: "sawtooth", env: [0.1, 0.2, 0.9, 0.2], cutoff: [700, 1100, 0.25], vibrato: [4.6, 9], breath: 0.02 })
  ),
  strings: bow(
    "String section",
    60,
    tone({
      wave: "sawtooth",
      env: [0.16, 0.2, 0.92, 0.35],
      cutoff: [1700, 3100, 0.4],
      unison: [4, 20],
      vibrato: [5.2, 7]
    })
  ),
  "tremolo-strings": bow(
    "Tremolo strings",
    60,
    tone({
      wave: "sawtooth",
      env: [0.05, 0.2, 0.92, 0.2],
      cutoff: [2400, 3300, 0.3],
      unison: [3, 18],
      tremolo: [13, 0.6]
    })
  ),
  pizzicato: bow("Pizzicato strings", 60, string({ ring: 0.42, bright: 0.3, release: 0.3 })),
  fiddle: bow(
    "Fiddle",
    69,
    tone({ wave: "sawtooth", env: [0.025, 0.12, 0.85, 0.07], cutoff: [4200, 5200, 0.1], vibrato: [6, 9], breath: 0.03 })
  ),
  erhu: bow(
    "Erhu",
    66,
    tone({
      wave: [1, 0.9, 0.5, 0.6, 0.3, 0.3, 0.15],
      env: [0.06, 0.15, 0.9, 0.14],
      cutoff: [2600, 3300, 0.2],
      vibrato: [6.2, 36],
      glide: true
    })
  ),

  trumpet: brass(
    "Trumpet",
    67,
    tone({ wave: "sawtooth", env: [0.025, 0.12, 0.85, 0.07], cutoff: [1400, 4600, 0.06], vibrato: [5.2, 10] })
  ),
  "muted-trumpet": brass(
    "Muted trumpet",
    67,
    tone({
      wave: "sawtooth",
      env: [0.03, 0.12, 0.8, 0.08],
      cutoff: [5200, 5200, 0.1],
      formants: [
        [1550, 1],
        [2700, 0.6]
      ],
      vibrato: [5.4, 18]
    })
  ),
  trombone: brass(
    "Trombone",
    53,
    tone({ wave: "sawtooth", env: [0.04, 0.12, 0.88, 0.1], cutoff: [700, 2400, 0.08], vibrato: [4.8, 8] })
  ),
  "french-horn": brass(
    "French horn",
    57,
    tone({ wave: "sawtooth", env: [0.07, 0.15, 0.9, 0.18], cutoff: [500, 1300, 0.12] })
  ),
  tuba: brass("Tuba", 41, tone({ wave: "sawtooth", env: [0.05, 0.12, 0.88, 0.1], cutoff: [350, 800, 0.08] })),
  brass: brass(
    "Brass section",
    60,
    tone({ wave: "sawtooth", env: [0.025, 0.14, 0.82, 0.09], cutoff: [1100, 4200, 0.07], unison: [4, 16] })
  ),

  flute: wind(
    "Flute",
    72,
    tone({
      wave: [1, 0.35, 0.12, 0.05],
      env: [0.05, 0.1, 0.92, 0.1],
      cutoff: [5000, 5000, 0.1],
      vibrato: [5.1, 13],
      breath: 0.12
    })
  ),
  piccolo: wind(
    "Piccolo",
    84,
    tone({
      wave: [1, 0.22, 0.06],
      env: [0.03, 0.1, 0.92, 0.07],
      cutoff: [8000, 8000, 0.1],
      vibrato: [5.6, 13],
      breath: 0.1
    })
  ),
  clarinet: wind(
    "Clarinet",
    62,
    tone({
      wave: [1, 0.04, 0.72, 0.05, 0.42, 0.05, 0.22, 0.04, 0.1],
      env: [0.04, 0.1, 0.92, 0.08],
      cutoff: [2600, 3200, 0.1],
      breath: 0.03
    })
  ),
  oboe: wind(
    "Oboe",
    69,
    tone({
      wave: [0.6, 0.8, 1, 0.65, 0.4, 0.3, 0.2, 0.12],
      env: [0.035, 0.1, 0.92, 0.08],
      cutoff: [5200, 4600, 0.1],
      vibrato: [5.4, 13]
    })
  ),
  bassoon: wind(
    "Bassoon",
    48,
    tone({
      wave: [0.6, 0.9, 1, 0.7, 0.5, 0.25, 0.15, 0.1],
      env: [0.04, 0.1, 0.9, 0.08],
      cutoff: [1700, 1700, 0.1],
      vibrato: [4.8, 7]
    })
  ),
  "alto-sax": sax(65, 3200, "Alto sax"),
  "tenor-sax": sax(58, 2500, "Tenor sax"),
  "baritone-sax": sax(48, 1900, "Baritone sax"),
  recorder: wind(
    "Recorder",
    72,
    tone({ wave: [1, 0.06, 0.18, 0.02, 0.05], env: [0.03, 0.05, 0.96, 0.06], cutoff: [6000, 6000, 0.1], breath: 0.07 })
  ),
  "pan-flute": wind(
    "Pan flute",
    72,
    tone({ wave: [1, 0.05, 0.12], env: [0.05, 0.12, 0.85, 0.14], cutoff: [4000, 4000, 0.1], breath: 0.35 })
  ),
  shakuhachi: wind(
    "Shakuhachi",
    67,
    tone({
      wave: [1, 0.3, 0.14],
      env: [0.09, 0.15, 0.85, 0.2],
      cutoff: [3600, 3600, 0.1],
      breath: 0.45,
      vibrato: [4.7, 26],
      glide: true
    })
  ),
  harmonica: wind(
    "Harmonica",
    67,
    tone({
      wave: [0.8, 0.9, 1, 0.4, 0.6, 0.25, 0.3],
      env: [0.03, 0.1, 0.9, 0.07],
      cutoff: [3800, 3800, 0.1],
      unison: [2, 7],
      vibrato: [5.6, 10],
      tremolo: [5.6, 0.2]
    })
  ),
  bagpipes: wind(
    "Bagpipes",
    69,
    tone({
      wave: [0.7, 1, 0.9, 0.8, 0.6, 0.5, 0.4, 0.3],
      env: [0.02, 0.05, 1, 0.03],
      cutoff: [6200, 6200, 0.1],
      unison: [2, 6]
    })
  ),

  soprano: voice(
    "Soprano",
    74,
    tone({
      wave: "sawtooth",
      env: [0.11, 0.2, 0.92, 0.2],
      cutoff: [7000, 7000, 0.1],
      vibrato: [5.7, 52],
      breath: 0.01,
      formants: [
        [850, 1],
        [1200, 0.6],
        [2950, 0.5],
        [3900, 0.2]
      ]
    })
  ),
  mezzo: voice(
    "Mezzo-soprano",
    67,
    tone({
      wave: "sawtooth",
      env: [0.11, 0.2, 0.92, 0.2],
      cutoff: [6000, 6000, 0.1],
      vibrato: [5.5, 48],
      breath: 0.01,
      formants: [
        [750, 1],
        [1150, 0.6],
        [2800, 0.45],
        [3600, 0.18]
      ]
    })
  ),
  tenor: voice(
    "Tenor",
    60,
    tone({
      wave: "sawtooth",
      env: [0.1, 0.2, 0.92, 0.18],
      cutoff: [6000, 6000, 0.1],
      vibrato: [5.5, 44],
      formants: [
        [650, 1],
        [1080, 0.55],
        [2650, 0.55],
        [2900, 0.45]
      ]
    })
  ),
  baritone: voice(
    "Baritone",
    53,
    tone({
      wave: "sawtooth",
      env: [0.1, 0.2, 0.92, 0.18],
      cutoff: [5000, 5000, 0.1],
      vibrato: [5.2, 40],
      formants: [
        [600, 1],
        [1040, 0.5],
        [2250, 0.4],
        [2600, 0.4]
      ]
    })
  ),
  "bass-voice": voice(
    "Bass singer",
    45,
    tone({
      wave: "sawtooth",
      env: [0.1, 0.2, 0.92, 0.2],
      cutoff: [4500, 4500, 0.1],
      vibrato: [5, 34],
      formants: [
        [500, 1],
        [950, 0.5],
        [2200, 0.3],
        [2550, 0.3]
      ]
    })
  ),
  "soul-voice": voice(
    "Soul singer",
    65,
    tone({
      wave: "sawtooth",
      env: [0.05, 0.25, 0.8, 0.14],
      cutoff: [5200, 5200, 0.1],
      vibrato: [5.8, 26],
      breath: 0.05,
      drive: 1.6,
      glide: true,
      formants: [
        [720, 1],
        [1250, 0.7],
        [2700, 0.3]
      ]
    })
  ),
  choir: voice(
    "Choir ah",
    60,
    tone({
      wave: "sawtooth",
      env: [0.2, 0.3, 0.92, 0.5],
      cutoff: [5000, 5000, 0.1],
      unison: [4, 26],
      vibrato: [5.1, 14],
      breath: 0.03,
      formants: [
        [720, 1],
        [1150, 0.55],
        [2750, 0.22]
      ]
    })
  ),
  "choir-oo": voice(
    "Choir oo",
    60,
    tone({
      wave: "sawtooth",
      env: [0.24, 0.3, 0.92, 0.5],
      cutoff: [2500, 2500, 0.1],
      unison: [4, 22],
      vibrato: [5, 12],
      breath: 0.03,
      formants: [
        [330, 1],
        [780, 0.35],
        [2400, 0.06]
      ]
    })
  ),

  pluck: synth(
    "Pluck",
    55,
    tone({ wave: "sine", env: [0.003, 0.38, 0, 0.3], cutoff: [18000, 18000, 0.1], fm: [2, 1.8] })
  ),
  whine: synth(
    "Whine lead",
    74,
    tone({ wave: "sawtooth", env: [0.02, 0.2, 0.85, 0.1], cutoff: [3600, 3600, 0.1], vibrato: [5.6, 14], glide: true })
  ),
  lead: synth(
    "Saw lead",
    67,
    tone({ wave: "sawtooth", env: [0.005, 0.2, 0.8, 0.1], cutoff: [6500, 3800, 0.2], q: 2, unison: [2, 12] })
  ),
  "square-lead": synth(
    "Square lead",
    67,
    tone({ wave: "square", env: [0.004, 0.1, 0.8, 0.06], cutoff: [5200, 3800, 0.1], vibrato: [5.6, 8] })
  ),
  chip: synth("Chiptune", 72, tone({ wave: "square", env: [0.001, 0.12, 0.6, 0.02], cutoff: [16000, 16000, 0.1] })),
  supersaw: synth(
    "Supersaw",
    60,
    tone({ wave: "sawtooth", env: [0.008, 0.3, 0.85, 0.2], cutoff: [9000, 6500, 0.3], unison: [6, 38] })
  ),
  stab: synth(
    "House stab",
    60,
    tone({ wave: "sawtooth", env: [0.002, 0.26, 0, 0.1], cutoff: [4800, 700, 0.14], q: 4, unison: [3, 16] })
  ),
  pad: synth(
    "Warm pad",
    60,
    tone({ wave: "sawtooth", env: [0.5, 0.6, 0.9, 1.1], cutoff: [700, 1700, 1.6], unison: [4, 22] })
  ),
  "glass-pad": synth(
    "Glass pad",
    72,
    tone({
      wave: "sine",
      env: [0.6, 0.8, 0.85, 1.4],
      cutoff: [6000, 5000, 1],
      fm: [3, 0.5],
      unison: [3, 12],
      tremolo: [0.8, 0.3]
    })
  ),
  theremin: synth(
    "Theremin",
    72,
    tone({ wave: [1, 0.16, 0.05], env: [0.1, 0.1, 1, 0.16], cutoff: [5000, 5000, 0.1], vibrato: [6, 42], glide: true })
  ),

  riser: effect("Riser", C4, tone({ wave: "sine", env: [1.6, 0.1, 1, 0.08], cutoff: [300, 9000, 1.6], breath: 3 })),
  wind: effect(
    "Wind and rain",
    C4,
    tone({ wave: "sine", env: [0.8, 0.5, 0.9, 1.2], cutoff: [500, 1400, 1.4], breath: 2.4, tremolo: [0.35, 0.5] })
  ),
  crackle: effect(
    "Vinyl crackle",
    C4,
    drum({ noise: [["highpass", 4200, 1, 0.35, 0.004]], strokes: [0, 0.037, 0.052, 0.098] })
  ),
  scratch: effect(
    "Scratch",
    C4,
    drum({ wave: "sawtooth", tones: [[240, 0.5, 0.12]], bend: 4, noise: [["bandpass", 1600, 2.5, 0.8, 0.11]] })
  ),
  siren: effect(
    "Dub siren",
    72,
    tone({ wave: "square", env: [0.01, 0.1, 0.9, 0.2], cutoff: [2600, 2600, 0.1], vibrato: [3.2, 420] })
  ),
  impact: effect("Impact", C4, drum({ tones: [[38, 1, 1.8]], bend: 4, noise: [["lowpass", 700, 0.7, 0.9, 0.9]] }))
} satisfies Record<string, Definition>

export type InstrumentId = keyof typeof INSTRUMENTS
export const isInstrument = (text: string): text is InstrumentId => Object.hasOwn(INSTRUMENTS, text)

const slug = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
const BY_NAME = new Map(
  Object.keys(INSTRUMENTS)
    .filter(isInstrument)
    .map((id) => [slug(INSTRUMENTS[id].name), id])
)
/** An instrument by its id or the name the picker shows, like `keys` or `electric-piano`. */
export const findInstrument = (text: string) => (isInstrument(text) ? text : BY_NAME.get(slug(text)))

/** Instruments that share a word with one that doesn't exist, to suggest instead. */
export function similarInstruments(text: string) {
  const words = slug(text).split("-")
  return Object.keys(INSTRUMENTS)
    .filter(isInstrument)
    .filter((id) => {
      const { name, group } = INSTRUMENTS[id]
      const own = `${id}-${slug(name)}-${slug(group)}`.split("-")
      return words.some((word) => own.some((other) => other === word || other === `${word}s` || `${other}s` === word))
    })
    .slice(0, 8)
}

export type InstrumentGroup = { label: string; items: { value: InstrumentId; label: string }[] }

/** The instruments by family, for the picker and for agents. */
export const INSTRUMENT_GROUPS: InstrumentGroup[] = []
for (const id of Object.keys(INSTRUMENTS)) {
  if (!isInstrument(id)) continue
  const { name, group: label } = INSTRUMENTS[id]
  let family = INSTRUMENT_GROUPS.find((entry) => entry.label === label)
  if (!family) INSTRUMENT_GROUPS.push((family = { label, items: [] }))
  family.items.push({ value: id, label: name })
}

/** Whether the note editor offers this instrument's pitches; most percussion plays the one it has. */
export const isPitched = (id: InstrumentId) => {
  const { recipe }: Definition = INSTRUMENTS[id]
  return recipe.kind === "drum" ? Boolean(recipe.tuned) : recipe.kind !== "kit"
}
