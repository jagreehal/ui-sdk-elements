import { C4, drum, hand, kit, type Definition } from "./recipes.ts"

export const PERCUSSION = {
  kick: kit("Kick", C4, { kind: "kit" }),
  snare: kit("Snare", C4, { kind: "kit" }),
  clap: kit("Clap", C4, { kind: "kit" }),
  hat: kit("Hat", C4, { kind: "kit" }),
  "open-hat": kit("Open hat", C4, { kind: "kit" }),
  "sub-kick": kit("Sub kick", C4, drum({ tones: [[48, 1, 0.9]], bend: 3.2 })),
  "rock-kick": kit(
    "Rock kick",
    C4,
    drum({
      tones: [
        [58, 1, 0.26],
        [116, 0.25, 0.09]
      ],
      bend: 2.6,
      noise: [["bandpass", 3200, 0.8, 0.5, 0.02]]
    })
  ),
  "orchestral-bass-drum": kit(
    "Bass drum",
    C4,
    drum({
      tones: [
        [46, 1, 1.1],
        [73, 0.4, 0.6]
      ],
      bend: 1.25,
      noise: [["lowpass", 220, 0.7, 0.5, 0.25]]
    })
  ),
  "rock-snare": kit(
    "Rock snare",
    C4,
    drum({
      tones: [
        [190, 0.7, 0.13],
        [330, 0.35, 0.08]
      ],
      bend: 1.3,
      noise: [
        ["bandpass", 2600, 0.5, 1, 0.24],
        ["highpass", 6000, 0.7, 0.4, 0.14]
      ]
    })
  ),
  "side-stick": kit(
    "Side stick",
    C4,
    drum({
      tones: [
        [1720, 0.6, 0.025],
        [820, 0.5, 0.04]
      ],
      noise: [["bandpass", 2400, 2, 0.6, 0.02]]
    })
  ),
  brush: kit(
    "Brush",
    C4,
    drum({
      noise: [
        ["bandpass", 3800, 0.5, 0.7, 0.2],
        ["highpass", 7000, 0.7, 0.2, 0.1]
      ]
    })
  ),
  ride: kit(
    "Ride",
    C4,
    drum({
      wave: "square",
      tones: [
        [3140, 0.05, 0.9],
        [4217, 0.05, 0.8],
        [5391, 0.04, 0.6]
      ],
      noise: [
        ["bandpass", 8200, 1.2, 0.35, 0.7],
        ["highpass", 9500, 0.7, 0.3, 0.05]
      ]
    })
  ),
  "ride-bell": kit(
    "Ride bell",
    C4,
    drum({
      tones: [
        [1046, 0.4, 0.7],
        [2093, 0.3, 0.5],
        [2830, 0.25, 0.4]
      ],
      noise: [["highpass", 8000, 0.7, 0.2, 0.2]]
    })
  ),
  crash: kit(
    "Crash",
    C4,
    drum({
      wave: "square",
      tones: [
        [2637, 0.04, 1],
        [3951, 0.04, 0.8]
      ],
      noise: [["highpass", 3800, 0.5, 0.8, 1.7]]
    })
  ),
  china: kit(
    "China",
    C4,
    drum({
      wave: "square",
      tones: [
        [683, 0.08, 0.5],
        [1171, 0.08, 0.5]
      ],
      noise: [["bandpass", 3000, 0.4, 0.9, 0.9]]
    })
  ),
  tom: kit(
    "Tom",
    C4,
    drum({
      tones: [
        [132, 1, 0.4],
        [208, 0.3, 0.16]
      ],
      bend: 1.6,
      noise: [["bandpass", 1200, 0.7, 0.25, 0.04]]
    })
  ),
  "808-clap": kit("Snap", C4, drum({ noise: [["bandpass", 1900, 3, 1, 0.06]], tones: [[1500, 0.2, 0.03]] })),

  timpani: hand(
    "Timpani",
    48,
    drum({
      tuned: true,
      tones: [
        [130.8, 1, 1.4],
        [196, 0.45, 0.9],
        [261.6, 0.25, 0.6]
      ],
      bend: 1.06,
      noise: [["lowpass", 500, 0.7, 0.4, 0.06]]
    })
  ),
  conga: hand(
    "Conga",
    C4,
    drum({
      tones: [
        [220, 1, 0.24],
        [392, 0.22, 0.08]
      ],
      bend: 1.12,
      noise: [["bandpass", 1500, 1, 0.22, 0.02]]
    })
  ),
  "conga-low": hand(
    "Conga low",
    C4,
    drum({
      tones: [
        [155, 1, 0.34],
        [285, 0.2, 0.1]
      ],
      bend: 1.12,
      noise: [["bandpass", 1100, 1, 0.2, 0.02]]
    })
  ),
  "conga-slap": hand(
    "Conga slap",
    C4,
    drum({
      tones: [
        [320, 0.5, 0.06],
        [880, 0.3, 0.03]
      ],
      noise: [["bandpass", 2300, 1.4, 1, 0.05]]
    })
  ),
  bongo: hand(
    "Bongo",
    C4,
    drum({
      tones: [
        [420, 1, 0.12],
        [760, 0.3, 0.05]
      ],
      bend: 1.1,
      noise: [["bandpass", 2500, 1.2, 0.25, 0.015]]
    })
  ),
  "bongo-low": hand(
    "Bongo low",
    C4,
    drum({
      tones: [
        [300, 1, 0.16],
        [560, 0.25, 0.06]
      ],
      bend: 1.1,
      noise: [["bandpass", 1900, 1.2, 0.22, 0.015]]
    })
  ),
  timbale: hand(
    "Timbale",
    C4,
    drum({
      tones: [
        [410, 0.8, 0.3],
        [655, 0.5, 0.22],
        [1010, 0.3, 0.14]
      ],
      bend: 1.05,
      noise: [["highpass", 3000, 0.7, 0.35, 0.04]]
    })
  ),
  cascara: hand(
    "Cascara",
    C4,
    drum({
      tones: [
        [2150, 0.5, 0.035],
        [3320, 0.35, 0.025]
      ],
      noise: [["bandpass", 4200, 2, 0.4, 0.02]]
    })
  ),
  clave: hand(
    "Clave",
    C4,
    drum({
      tones: [
        [2490, 1, 0.06],
        [4980, 0.15, 0.02]
      ]
    })
  ),
  cowbell: hand(
    "Cowbell",
    C4,
    drum({
      wave: "square",
      tones: [
        [562, 0.4, 0.2],
        [845, 0.4, 0.16]
      ],
      noise: [["bandpass", 2600, 2, 0.15, 0.02]]
    })
  ),
  agogo: hand(
    "Agogo",
    C4,
    drum({
      tones: [
        [920, 0.7, 0.28],
        [2390, 0.35, 0.16],
        [3710, 0.15, 0.08]
      ]
    })
  ),
  guiro: hand(
    "Guiro",
    C4,
    drum({ noise: [["bandpass", 3600, 3, 0.8, 0.014]], strokes: [0, 0.016, 0.031, 0.045, 0.058, 0.07, 0.081, 0.091] })
  ),
  maracas: hand("Maracas", C4, drum({ noise: [["highpass", 6200, 0.8, 0.7, 0.035]] })),
  shaker: hand("Shaker", C4, drum({ noise: [["bandpass", 6800, 1, 0.45, 0.07]], strokes: [0, 0.022] })),
  tambourine: hand(
    "Tambourine",
    C4,
    drum({
      tones: [
        [6200, 0.12, 0.12],
        [8100, 0.1, 0.1]
      ],
      noise: [["highpass", 7600, 1, 0.6, 0.15]],
      strokes: [0, 0.013]
    })
  ),
  triangle: hand(
    "Triangle",
    C4,
    drum({
      tones: [
        [4180, 0.5, 1.4],
        [6560, 0.3, 1],
        [9120, 0.2, 0.7]
      ]
    })
  ),
  woodblock: hand(
    "Woodblock",
    C4,
    drum({
      tones: [
        [1080, 1, 0.05],
        [1960, 0.4, 0.03]
      ]
    })
  ),
  castanets: hand(
    "Castanets",
    C4,
    drum({
      tones: [
        [1900, 0.7, 0.02],
        [2900, 0.4, 0.015]
      ],
      noise: [["bandpass", 3400, 2, 0.4, 0.012]],
      strokes: [0, 0.028]
    })
  ),
  cajon: hand(
    "Cajon",
    C4,
    drum({
      tones: [
        [92, 1, 0.2],
        [185, 0.3, 0.08]
      ],
      bend: 1.4,
      noise: [["bandpass", 1700, 0.6, 0.3, 0.04]]
    })
  ),
  "cajon-slap": hand(
    "Cajon slap",
    C4,
    drum({ tones: [[340, 0.3, 0.05]], noise: [["bandpass", 3100, 0.7, 0.9, 0.09]] })
  ),
  djembe: hand(
    "Djembe",
    C4,
    drum({
      tones: [
        [84, 1, 0.34],
        [250, 0.3, 0.1]
      ],
      bend: 1.25,
      noise: [["bandpass", 1900, 0.9, 0.25, 0.025]]
    })
  ),
  "djembe-slap": hand(
    "Djembe slap",
    C4,
    drum({
      tones: [
        [460, 0.6, 0.1],
        [930, 0.3, 0.06]
      ],
      noise: [["bandpass", 2800, 1.2, 0.7, 0.05]]
    })
  ),
  surdo: hand(
    "Surdo",
    C4,
    drum({
      tones: [
        [68, 1, 0.6],
        [104, 0.3, 0.25]
      ],
      bend: 1.2
    })
  ),
  cuica: hand(
    "Cuica",
    C4,
    drum({
      tones: [
        [560, 0.7, 0.16],
        [1120, 0.3, 0.12]
      ],
      bend: 0.6
    })
  ),
  tabla: hand(
    "Tabla",
    C4,
    drum({
      tones: [
        [294, 1, 0.5],
        [588, 0.5, 0.35],
        [882, 0.3, 0.2]
      ],
      bend: 1.02,
      noise: [["bandpass", 2600, 1, 0.3, 0.012]]
    })
  ),
  "tabla-low": hand(
    "Tabla low",
    C4,
    drum({
      tones: [
        [82, 1, 0.5],
        [164, 0.2, 0.2]
      ],
      bend: 0.72
    })
  ),
  taiko: hand(
    "Taiko",
    C4,
    drum({
      tones: [
        [62, 1, 0.8],
        [98, 0.5, 0.4]
      ],
      bend: 1.5,
      noise: [["lowpass", 900, 0.7, 0.6, 0.06]]
    })
  ),
  gong: hand(
    "Gong",
    C4,
    drum({
      tones: [
        [98, 0.7, 3.4],
        [147, 0.5, 3],
        [233, 0.4, 2.4],
        [391, 0.3, 1.8],
        [622, 0.2, 1.2]
      ],
      bend: 0.97,
      noise: [["bandpass", 1300, 0.4, 0.25, 1.6]]
    })
  ),
  "sleigh-bells": hand(
    "Sleigh bells",
    C4,
    drum({
      tones: [
        [5300, 0.2, 0.12],
        [6900, 0.2, 0.1]
      ],
      noise: [["bandpass", 7600, 2, 0.4, 0.08]],
      strokes: [0, 0.03, 0.055]
    })
  ),
  stomp: hand("Stomp", C4, drum({ tones: [[70, 1, 0.16]], bend: 1.5, noise: [["lowpass", 420, 0.8, 0.9, 0.12]] }))
} satisfies Record<string, Definition>
