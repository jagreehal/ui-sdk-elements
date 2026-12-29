import type { Pieces } from "./types.ts"

export const LATIN = {
  salsa: {
    name: "Salsa",
    score: `# 2-3 son clave across each bar (steps are eighths of a two-bar phrase), with a montuno and an anticipated bass.
tempo 98
hall 1.3
song ABACDD
track Clave: clave level=60 pan=10
track Cascara: cascara level=54 pan=35
track Bell: cowbell level=50 pan=20
track Conga: conga level=64 pan=-30
track Conga slap: conga-slap level=56 pan=-30
track Conga low: conga-low level=68 pan=-20
track Timbale: timbale level=58 pan=35
track Guiro: guiro level=46 pan=-45
track Maracas: maracas level=44 pan=45
track Bass: upright-bass level=88
track Piano: piano level=62 pan=-10
track Trumpets: trumpet level=52 reverb=22 pan=15
track Trombones: trombone level=54 reverb=22 pan=-15
track Singer: tenor level=52 reverb=25
[A]
Clave: ..x.x...x..x..x.
Cascara: x.xx.x.xx.x.xx.x
Conga: o.....xxo.....xx
Conga slap: ..x.......x.....
Conga low: ...x.......x....
Guiro: x..xx..xx..xx..x
Maracas: x.x.x.x.x.x.x.x.
Bass: .:3 A2:3 D3:2 .:3 A2:3 G2:2
Piano: D4+D5 . F4 A4 . D4+D5 F4 A4 . D4+D5 . F4 . G4+G5 Bb4 D5
[B]
Clave: ..x.x...x..x..x.
Cascara: x.xx.x.xx.x.xx.x
Conga: o.....xxo.....xx
Conga slap: ..x.......x.....
Conga low: ...x.......x....
Guiro: x..xx..xx..xx..x
Maracas: x.x.x.x.x.x.x.x.
Bass: .:3 D3:3 A2:2 .:3 E2:3 D2:2
Piano: G4+G5 . Bb4 D5 . G4+G5 Bb4 D5 . A4+A5 . C#5 . A4+A5 C#5 E5
Singer: .:4 F4:2 G4:2 A4:5 G4 F4:2
[C]
Clave: ..x.x...x..x..x.
Cascara: x.xx.x.xx.x.xx.x
Conga: o.....xxo.....xx
Conga slap: ..x.......x.....
Conga low: ...x.......x....
Timbale: ........X..xX.xx
Maracas: x.x.x.x.x.x.x.x.
Bass: .:3 D3:3 A2:2 .:3 E2:3 D2:2
Piano: G4+G5 . Bb4 D5 . G4+G5 Bb4 D5 . A4+A5 . C#5 . A4+A5 C#5 E5
Singer: D5:3 C5 Bb4:2 A4:6 .:4
[D]
Clave: ..x.x...x..x..x.
Bell: X.x.X.xxX.x.X.xx
Conga: o.....xxo.....xx
Conga slap: ..x.......x.....
Conga low: ...x.......x....
Timbale: X...........x.x.
Guiro: x..xx..xx..xx..x
Maracas: x.x.x.x.x.x.x.x.
Bass: .:3 A2:3 D3:2 .:3 E2:3 A2:2
Piano: D4+D5 . F4 A4 . D4+D5 F4 A4 . C#4+C#5 . E4 . A4+A5 G4 E4
Trumpets: A5! . A5!:2 . F5! . G5! A5!:3 . G5! . E5!:2
Trombones: F4! . F4!:2 . D4! . D4! E4!:3 . E4! . C#4!:2`
  },
  bossa: {
    name: "Bossa nova",
    score: `tempo 68
hall 1.6
song ABCD
track Kick: kick level=56 decay=70
track Rim: side-stick level=56
track Shaker: shaker level=54
track Bass: upright-bass level=74
track Guitar: nylon-guitar level=70 pan=-15
track Flute: flute level=52 reverb=30 pan=20
track Strings: strings level=36 reverb=45
[A]
Kick: x..xx..xx..xx..x
Rim: x..x..x...x..x..
Shaker: xoxoxoxoxoxoxoxo
Bass: D2:3 A2 A2:3 D2 D2:3 A2 A2:3 A2
Guitar: @Dm9:3 @Dm9:3 @Dm9:4 @Dm9:3 @Dm9:3
Flute: E5:6 F5:2 A5:3 G5:5
[B]
Kick: x..xx..xx..xx..x
Rim: x..x..x...x..x..
Shaker: xoxoxoxoxoxoxoxo
Bass: G1:3 D2 D2:3 G1 G1:3 D2 D2:3 D2
Guitar: @G13:3 @G13:3 @G13:4 @G7b9:3 @G7b9:3
Flute: E5:10 ~D5:3 B4:3
[C]
Kick: x..xx..xx..xx..x
Rim: x..x..x...x..x..
Shaker: xoxoxoxoxoxoxoxo
Bass: C2:3 G2 G2:3 C2 C2:3 G2 G2:3 G2
Guitar: @Cmaj9:3 @Cmaj9:3 @Cmaj9:4 @C6:3 @C6:3
Flute: G5:4 E5:2 D5:10
Strings: E5+G5:16
[D]
Kick: x..xx..xx..xx..x
Rim: x..x..x...x..x..
Shaker: xoxoxoxoxoxoxoxo
Bass: Eb2:3 Bb2 Bb2:3 Eb2 A1:3 E2 E2:3 C#2
Guitar: @Ebdim7:3 @Ebdim7:3 @Ebdim7:4 @A7b9:3 @A7b9:3
Flute: C5:4 Eb5:4 ~C#5:8
Strings: Eb5+Gb5:8 C#5+G5:8`
  },
  samba: {
    name: "Samba",
    score: `tempo 104
hall 1.2
song AABA
track Surdo: surdo level=84
track Snare: snare level=46
track Shaker: shaker level=58 pan=25
track Tambourine: tambourine level=52 pan=-25
track Agogo: agogo level=52 pan=40
track Cuica: cuica level=46 pan=-40
track Whistle: piccolo level=30 reverb=20
track Bass: bass level=70
track Guitar: ukulele level=62 pan=-15
track Voices: choir level=44 reverb=25
[A]
Surdo: o...X...o...X..x
Snare: X..xx.xxX.x.xx.x
Shaker: XxxXXxxXXxxXXxxX
Tambourine: x.xxx.xxx.xxx.xx
Agogo: C4 . C4 . F3 F3 . C4 . C4 . F3 . F3 . .
Cuica: C4 . . G4 . E4 . . C4 . G4 . . E4 . .
Bass: F2:3 C3 C3:3 F2 F2:3 C3 C3:3 C3
Guitar: @F6 . @F6 . @F6 @F6 . @F6 . @F6 . @F6 @F6 . @F6 .
[B]
Surdo: o...X...o...X.xx
Snare: X..xx.xxX.x.xxxx
Shaker: XxxXXxxXXxxXXxxX
Tambourine: x.xxx.xxx.xxx.xx
Whistle: C7! . C7! . C7! C7! . . C7!:4
Bass: G2:3 D3 D3:3 G2 C2:3 G2 G2:3 G2
Guitar: @Gm7 . @Gm7 . @Gm7 @Gm7 . @Gm7 . @C9 . @C9 @C9 . @C9 .
Voices: D5:4 F5:2 G5:4 E5:6`
  },
  reggaeton: {
    name: "Reggaeton",
    score: `tempo 94
hall 1.3
kit crisp
song ABAB
track Kick: sub-kick level=78 decay=45 reverb=0
track Snare: snare level=74
track Hat: hat
track Shaker: shaker level=46
track Bass: sub-bass level=84 reverb=0
track Pluck: marimba level=58 echo=30 reverb=25
track Pad: pad level=36 reverb=50
track Vox: soul-voice level=48 echo=30 reverb=35
[A]
Kick: X...X...X...X...
Snare: ...x..x....x..x.
Hat: ..x...x...x...x.
Bass: A1:3 .:3 A1:2 F1:3 .:3 F1:2
Pluck: A4 . E5 A4 . C5 E5 . F4 . C5 F4 . A4 C5 .
Pad: @Am:8 @F:8
[B]
Kick: X...X...X...X...
Snare: ...x..x....x..xx
Hat: ..x...x...x...x.
Shaker: x.xxx.xxx.xxx.xx
Bass: C2:3 .:3 C2:2 G1:3 .:3 G1:2
Pluck: G4 . E5 G4 . C5 E5 . G4 . D5 G4 . B4 D5 .
Pad: @C:8 @G:8
Vox: E5:3 E5:3 D5:2 C5:3 ~B4:5`
  },
  cumbia: {
    name: "Cumbia",
    score: `tempo 92
hall 1.2
song ABAB
track Kick: rock-kick level=74
track Guiro: guiro level=62 pan=30
track Conga: conga level=56 pan=-30
track Conga low: conga-low level=60 pan=-25
track Cowbell: cowbell level=40
track Bass: bass level=82
track Accordion: accordion level=58 reverb=18
track Guitar: clean-guitar level=46 pan=-25 decay=50
[A]
Kick: x...x...x...x...
Guiro: x.xxx.xxx.xxx.xx
Conga: ..x...x...x...x.
Conga low: ...x...x...x...x
Bass: A1:4 E2:2 A2:2 A1:4 E2:2 A2:2
Accordion: A4:2 C5 E5:2 D5 C5:2 B4:2 C5 A4:5
Guitar: .:2 @Am:2 .:2 @Am:2 .:2 @Am:2 .:2 @Am:2
[B]
Kick: x...x...x...x...
Guiro: x.xxx.xxx.xxx.xx
Conga: ..x...x...x...xx
Conga low: ...x...x...x....
Cowbell: x...x...x...x...
Bass: E2:4 B2:2 E2:2 A1:4 E2:2 A2:2
Accordion: G#4:2 B4 D5:2 C5 B4:2 A4:2 E5 C5:3 A4:2
Guitar: .:2 @E7:2 .:2 @E7:2 .:2 @Am:2 .:2 @Am:2`
  },
  tango: {
    name: "Tango",
    score: `tempo 118
hall 1.8
song ABCD
track Bandoneon: accordion level=64 reverb=22
track Violin: violin level=58 reverb=30 pan=-25
track Piano: piano level=60 pan=20
track Bass: double-bass level=70
[A]
Bandoneon: A4!:3 B4 C5:4 B4 A4 G#4 A4 E5!:4
Piano: A2+E3+A3!:4 C4+E4!:4 A2+E3+A3!:4 C4+E4!:2 C4+E4!:2
Bass: A2!:4 A2:4 A2!:4 E2:2 G#2:2
[B]
Bandoneon: F5!:3 E5 D5:4 C5 B4 A4 B4 D5!:4
Violin: .:8 D6:4 ~B5:4
Piano: D3+A3!:4 D4+F4!:4 E3+B3!:4 D4+G#4!:2 D4+G#4!:2
Bass: D3!:4 A2:4 E2!:4 E2:4
[C]
Violin: C6:6 ~B5:2 A5:4 ~E5:4
Bandoneon: @Am! . @Am . @Am! . @Am . @F! . @F . @F! . @F .
Piano: A2+E3:4 A3+C4:4 F2+C3:4 A3+C4:4
Bass: A2:4 E2:4 F2:4 C2:4
[D]
Violin: G#5:4 B5:4 A5!:6
Bandoneon: E5 D5 C5 B4 G#4!:4 A4!:2 .:2 E5! . A5!:2
Piano: E3+B3:4 D4+G#4:4 A2+E3+A3+C4!:2 .:2 E3! . A2!:2
Bass: E2:8 A2!:2 .:2 E2 . A1!:2`
  }
} satisfies Pieces
