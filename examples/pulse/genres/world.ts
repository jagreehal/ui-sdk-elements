import type { Pieces } from "./types.ts"

export const WORLD = {
  afrobeat: {
    name: "Afrobeat",
    score: `tempo 110
swing 6
hall 1.1
song AABC
track Kick: rock-kick level=78
track Snare: snare level=60
track Hat: hat
track Shaker: shaker level=58 pan=35
track Bell: agogo level=46 pan=-35
track Djembe: djembe level=64 pan=-20
track Djembe slap: djembe-slap level=54 pan=-20
track Bass: bass level=82
track Guitar: muted-guitar level=62 pan=30
track Keys: organ level=44 pan=-15
track Horns: brass level=56 reverb=18
track Sax: baritone-sax level=48
[A]
Kick: X..x..x.X..x..x.
Snare: ....o..x....o..x
Hat: x.xxx.xxx.xxx.xx
Shaker: XxxxXxxxXxxxXxxx
Bell: x..x..x...x.x...
Djembe: X..x..X...x.X...
Djembe slap: ..x..x...x.x..xx
Bass: G1:2 . G1 Bb1:2 C2 . D2 . C2 Bb1 . G1 F1 F#1
Guitar: G4 . Bb4 D5 . C5 Bb4 . G4 . Bb4 D5 . F5 D5 C5
[B]
Kick: X..x..x.X..x..x.
Snare: ....o..x....o..x
Hat: x.xxx.xxx.xxx.xx
Shaker: XxxxXxxxXxxxXxxx
Bell: x..x..x...x.x...
Djembe: X..x..X...x.X...
Bass: G1:2 . G1 Bb1:2 C2 . D2 . C2 Bb1 . G1 F1 F#1
Guitar: G4 . Bb4 D5 . C5 Bb4 . G4 . Bb4 D5 . F5 D5 C5
Keys: .:2 @Gm7 . @Gm7 .:3 .:2 @Gm7 . @Gm7 .:3
Horns: G4+Bb4+D5!:3 .:3 F4+A4+C5!:2 G4+Bb4+D5!:8
[C]
Kick: X..x..x.X..x..x.
Snare: ....o..x....x.xx
Hat: x.xxx.xxx.xxx...
Shaker: XxxxXxxxXxxxXxxx
Djembe: X..x..X...x.Xxxx
Bass: C2:2 . C2 Eb2:2 F2 . G2 . F2 Eb2 . D2 C2 A1
Guitar: G4 . C5 Eb5 . D5 C5 . G4 . C5 Eb5 . F5 D5 C5
Horns: Eb4+G4+C5!:2 . Eb4+G4+C5! . F4+A4+D5!:3 G4+Bb4+D5!:8
Sax: C3:3 . Eb3:2 F3 . G3 . F3 Eb3 . D3 C3:2`
  },
  flamenco: {
    name: "Flamenco",
    score: `# Twelve beats, with the bulería accents on 12, 3, 6, 8 and 10.
tempo 176
meter 12/8
hall 1.6
song ABAC
track Palmas: 808-clap level=60 pan=-30
track Cajon: cajon level=72
track Cajon slap: cajon-slap level=52
track Castanets: castanets level=44 pan=35
track Guitar: nylon-guitar level=74 reverb=20
track Guitar two: nylon-guitar level=56 pan=25 reverb=20
track Voice: soul-voice level=52 reverb=40
[A]
Palmas: X.o.o.X.o.o.X.o.X.o.X.o.
Cajon: X.....x.....X...x...x...
Cajon slap: ..o.x...o.x...x...x...x.
Guitar: E3+B3+E4+G#4!:6 F3+A3+C4+E4!:6 E3+B3+E4+G#4:4 F3+A3+C4+E4!:4 E3+B3+E4+G#4!:4
[B]
Palmas: X.o.o.X.o.o.X.o.X.o.X.o.
Cajon: X.....x.....X...x...x...
Castanets: ..xxx...xxx...x...x...xx
Guitar: E4 F4 G#4 A4 B4 C5 D5 C5 B4 A4 G#4 A4 B4 A4 G#4 F4 E4 F4 G#4 F4 E4:4
Guitar two: @E:12 @F:4 @E:8
[C]
Palmas: X.o.o.X.o.o.X.o.X.o.X.o.
Cajon: X.....x.....X...x...x.xx
Cajon slap: ..o.x...o.x...x...x.....
Guitar two: A3+C4+E4+A4!:6 G3+B3+D4+G4!:6 F3+A3+C4+F4!:4 F3+A3+C4+F4:4 E3+B3+E4+G#4!:4
Voice: E5:4 ~F5:2 E5 D5 C5 D5:3 C5:2 ~B4:2 A4:2 ~G#4:6`
  },
  raga: {
    name: "Hindustani raga",
    score: `tempo 84
hall 2
song AABCAD
track Tanpura: sitar level=40 decay=180 pan=-25 reverb=30
track Drone: harmonica level=22 reverb=40
track Sitar: sitar level=70 reverb=22
track Tabla: tabla level=66 pan=20
track Tabla low: tabla-low level=74 pan=20
track Flute: shakuhachi level=44 reverb=40 pan=-20
[A]
Tanpura: G3:4 C4:4 C4:4 C3:4
Drone: C3+G3:16
Tabla: X.x.x.x.X.x.x.xx
Tabla low: x.......x.....x.
Sitar: E4:4 ~F#4:2 G4:4 ~A4:2 ~G4:4
[B]
Tanpura: G3:4 C4:4 C4:4 C3:4
Drone: C3+G3:16
Tabla: X.xxx.x.X.xxx.xx
Tabla low: x..x....x..x..x.
Sitar: B4 A4 G4 F#4 G4 A4 B4 C5 ~D5:4 C5 B4 A4 G4
[C]
Tanpura: G3:4 C4:4 C4:4 C3:4
Drone: C3+G3:16
Tabla: X.x.x.x.X.x.x.x.
Tabla low: x.......x.......
Flute: G5:6 ~F#5:2 ~E5:4 ~D5:2 ~C5:2
Sitar: .:8 E4 F#4 G4 E4 F#4 G4 A4 F#4
[D]
Tanpura: G3:4 C4:4 C4:4 C3:4
Drone: C3+G3:16
Tabla: XxxxXxxxXxxxXxxx
Tabla low: x...x...x...x...
Sitar: E4 F#4 G4 E4 F#4 G4 E4 F#4 G4 . . . ~C5!:4`
  },
  arabic: {
    name: "Middle Eastern",
    score: `tempo 98
hall 1.6
song ABAC
track Darbuka: djembe level=74
track Darbuka slap: djembe-slap level=58
track Riq: tambourine level=50 pan=30
track Oud: oud level=76 pan=-20
track Violins: strings level=46 pan=20 reverb=30
track Ney: shakuhachi level=48 reverb=35
track Bass: upright-bass level=66
[A]
Darbuka: X.......X.......
Darbuka slap: ..x...x..o..x.oo
Riq: x.xxx.xxx.xxx.xx
Oud: D4:2 Eb4 F#4 G4:2 F#4 Eb4 D4:2 C4 Eb4 D4:4
Bass: D2:8 D2:4 A1:4
[B]
Darbuka: X.......X.......
Darbuka slap: ..x...x..o..x.oo
Riq: x.xxx.xxx.xxx.xx
Oud: G4 A4 Bb4 A4 G4 F#4 G4 A4 F#4 Eb4 F#4 Eb4 D4:4
Violins: G5:6 A5:2 F#5:8
Bass: G1:8 D2:8
[C]
Darbuka: X.......X...X...
Darbuka slap: ..x...x..o.x..xx
Riq: x.xxx.xxx.xxx.xx
Ney: D5:4 ~Eb5:2 ~F#5:4 ~Eb5:2 ~D5:4
Violins: C5:4 Eb5:4 D5:8
Bass: C2:8 D2:8`
  },
  japanese: {
    name: "Japanese",
    score: `tempo 66
hall 3
song ABAC
track Koto: koto level=74 reverb=30 pan=-20
track Koto two: koto level=54 reverb=35 pan=30
track Shakuhachi: shakuhachi level=58 reverb=45
track Taiko: taiko level=56 reverb=35
track Wood: woodblock level=36 reverb=35
[A]
Koto: E4:2 F4:2 A4:2 B4:2 C5:4 B4 A4 F4:2
Koto two: E3:8 A3:8
Taiko: X.........o.....
[B]
Koto: A4:2 B4:2 E5:4 C5:2 B4:2 A4:4
Koto two: .:2 A3+E4:6 F3+C4:8
Shakuhachi: E5:8 ~F5:2 ~E5:6
Wood: ............x...
[C]
Koto: F4 E4 C4:2 B3:4 E4:8
Koto two: E3 B3 E4 F4 E4 B3 E3:8
Shakuhachi: C5:4 ~B4:4 ~A4:2 ~E4:6
Taiko: X.....o.o.oxX...`
  }
} satisfies Pieces
