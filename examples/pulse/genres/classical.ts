import type { Pieces } from "./types.ts"

export const CLASSICAL = {
  classical: {
    name: "Classical string quartet",
    score: `tempo 116
hall 2
song ABACDEAF
track Violin: violin level=66 pan=-35 reverb=25
track Violin two: violin level=54 pan=-12 reverb=25
track Viola: viola level=56 pan=12 reverb=25
track Cello: cello level=66 pan=35 reverb=25
[A]
Violin: D5!:4 G5:2 F#5:2 G5:4 A5:4
Violin two: B4:2 D5:2 B4:2 D5:2 B4:2 D5:2 C5:2 D5:2
Viola: G4:8 G4:4 F#4:4
Cello: G2:4 .:4 G2:4 D3:4
[B]
Violin: B5:6 A5 G5 F#5:4 E5:4
Violin two: G4:2 D5:2 G4:2 D5:2 A4:2 D5:2 G4:2 C5:2
Viola: D4:8 D4:4 E4:4
Cello: G3:4 .:4 D3:4 C3:4
[C]
Violin: D5:2 E5 F#5 G5:2 E5:2 D5:4 C5:2 B4:2
Violin two: B4:4 C5:4 B4:4 F#4:4
Viola: G4:4 G4:4 G4:4 A4:4
Cello: B2:4 C3:4 D3:4 D3:4
[D]
Violin: A4?:2 B4?:2 C5:2 D5:2 E5:4 A5:4
Violin two: E4:2 A4:2 E4:2 A4:2 E4:2 A4:2 E4:2 A4:2
Viola: C4:8 C4:8
Cello: A2:8 C3:8
[E]
Violin: F#5:2 G5:2 A5:2 C6:2 B5:2 A5:2 F#5:4
Violin two: D4:2 A4:2 D4:2 A4:2 D4:2 C5:2 D4:2 C5:2
Viola: F#4:8 F#4:8
Cello: D3:8 D2:8
[F]
Violin: B5!:4 D5:2 G5:2 F#5:4 G5!:8
Violin two: D5:4 B4:4 C5:4 B4:8
Viola: G4:8 A4:4 G4:8
Cello: G3:4 B2:4 D3:4 G2:8`
  },
  baroque: {
    name: "Baroque",
    score: `tempo 88
hall 2.2
song ABCDABCE
track Harpsichord: harpsichord level=56 pan=-15
track Recorder: recorder level=56 pan=25 reverb=25
track Violin: violin level=52 pan=-30 reverb=25
track Cello: cello level=62 reverb=20
[A]
Harpsichord: D4 A4 F4 A4 D4 A4 F4 A4 E4 A4 G4 A4 C#4 A4 E4 A4
Recorder: D5:2 E5:2 F5:2 D5:2 A5:3 G5 F5 E5 D5 C#5
Cello: D3:4 F3:4 A3:4 A2:4
[B]
Harpsichord: D4 A4 F4 A4 D4 Bb4 G4 Bb4 E4 C5 G4 C5 F4 C5 A4 C5
Recorder: D5:2 F5:2 Bb5:2 G5:2 E5:2 C5:2 F5:4
Violin: .:4 D5 E5 F5 D5 G5:2 E5:2 A5 G5 F5 E5
Cello: D3:4 G3:4 C3:4 F3:4
[C]
Harpsichord: Bb3 F4 D4 F4 G3 Bb4 E4 Bb4 A3 E4 C#4 E4 A3 G4 E4 G4
Recorder: D5 C5 Bb4 D5 E5 F5 G5 E5 C#5 D5 E5 C#5 A4:4
Violin: F5:4 G5:4 E5:4 E5:4
Cello: Bb2:4 G2:4 A2:4 A2:4
[D]
Harpsichord: D4 A4 F4 A4 G4 Bb4 D5 Bb4 A3 E4 A4 E4 A3 C#4 E4 G4
Recorder: F5:2 E5 D5 G5:2 F5 E5 A5:4 G5 F5 E5 C#5
Violin: A4:4 Bb4:4 C#5:8
Cello: D3:4 Bb2:4 A2:8
[E]
Harpsichord: F4 A4 D5 A4 E4 G4 C#5 G4 D3+A3+D4+F4:8
Recorder: F5:2 E5 D5 E5:3 D5 D5:8
Violin: A4:4 G4:4 F4:8
Cello: A2:8 D2:8`
  },
  waltz: {
    name: "Romantic waltz",
    score: `tempo 168
meter 3/4
hall 2.6
song ABCDABEF
track Piano: piano level=60
track Bass: double-bass level=56
track Violins: strings level=58 reverb=40 pan=-20
track Horn: french-horn level=52 reverb=35 pan=20
track Harp: harp level=48 reverb=35 pan=30
track Flute: flute level=42 reverb=35
track Triangle: triangle level=36
[A]
Piano: .:4 C4+E4+A4:4 C4+E4+A4:4
Bass: A2:8
Violins: E5:8 A5:4
Triangle: x...........
[B]
Piano: .:4 B3+E4+G#4:4 B3+E4+G#4:4
Bass: E2:8
Violins: G#5:8 B5:4
[C]
Piano: .:4 A3+D4+F4:4 A3+D4+F4:4
Bass: D3:8
Violins: A5:6 G#5:2 A5:4
Horn: F4:12
Triangle: x...........
[D]
Piano: .:4 G#3+D4+E4:4 G#3+D4+E4:4
Bass: E2:8
Violins: B4:12
Harp: E4:2 G#4:2 B4:2 D5:2 E5:2 G#5:2
Horn: E4:12
[E]
Piano: .:4 A3+D4+F4:4 G#3+D4+E4:4
Bass: D3:4 .:4 E2:4
Violins: F5:4 D5:4 B4:4
Flute: A6:4 F6:4 E6:4
[F]
Piano: A3+C4+E4+A4:12
Bass: A2:12
Violins: A4+C5:12
Harp: A3:2 C4:2 E4:2 A4:2 C5:2 E5:2
Flute: A5:12
Triangle: x...........`
  },
  opera: {
    name: "Opera aria",
    score: `tempo 63
meter 12/8
hall 3.4
song ABCDEF
track Soprano: soprano level=72 reverb=35
track Tenor: tenor level=60 reverb=35 pan=-15
track Chorus: choir level=46 reverb=50
track Strings: pizzicato level=60 reverb=25
track Violins: tremolo-strings level=44 reverb=40 pan=-20
track Cellos: cello level=58 reverb=30 pan=25
track Oboe: oboe level=46 reverb=35 pan=15
track Brass: french-horn level=48 reverb=35
track Timpani: timpani level=58 reverb=30
[A]
Strings: F3:2 A3+C4:2 A3+C4:2 F3:2 A3+C4:2 A3+C4:2 F3:2 A3+C4:2 A3+C4:2 F3:2 A3+C4:2 A3+C4:2
Cellos: F2:24
Oboe: C5:6 F5:4 G5:2 A5:9 G5 F5 E5
[B]
Strings: F3:2 A3+C4:2 A3+C4:2 F3:2 A3+C4:2 A3+C4:2 Bb2:2 D4+F4:2 D4+F4:2 C3:2 Bb3+E4:2 Bb3+E4:2
Cellos: F2:12 Bb2:6 C3:6
Soprano: C5:8 ~D5:2 C5:2 F5:6 ~E5:4 D5:2
[C]
Strings: A2:2 C4+E4:2 C4+E4:2 A2:2 C4+E4:2 C4+E4:2 D3:2 A3+F4:2 A3+F4:2 D3:2 A3+F4:2 A3+F4:2
Cellos: A2:12 D3:12
Soprano: C5:6 ~A5:10 G5:2 F5:4 E5:2
Tenor: .:12 A3:4 D4:2 F4:6
[D]
Strings: G2:2 Bb3+D4:2 Bb3+D4:2 G2:2 Bb3+D4:2 Bb3+D4:2 C3:2 Bb3+E4:2 Bb3+E4:2 C3:2 Bb3+E4:2 Bb3+E4:2
Violins: Bb4+D5:12 Bb4+E5:12
Cellos: G2:12 C3:12
Soprano: D5:6 ~Bb5:8 A5:2 G5:8
Tenor: G4:6 F4:6 E4:12
[E]
Violins: A4+C5+F5:12 Bb4+D5+F5:12
Cellos: F2:12 Bb2:12
Brass: F3+A3+C4:12 F3+Bb3+D4:12
Chorus: A4+C5+F5:12 Bb4+D5+F5:12
Soprano: C6!:14 ~Bb5:4 A5:4 G5:2
Tenor: F4:12 G4:6 F4:6
Timpani: F2!:6 F2?:2 F2?:2 F2:2 Bb2!:12
[F]
Violins: Bb4+C5+E5:12 A4+C5+F5:14
Cellos: C2:12 F2:14
Brass: E3+Bb3+C4:12 F3+A3+C4:14
Chorus: G4+Bb4+E5:12 A4+C5+F5:14
Soprano: G5:4 A5:2 ~G5:6 F5!:14
Tenor: Bb3:6 C4:6 A3:14
Timpani: C2:2 C2:2 C2:2 C2:2 C2:2 C2:2 F2!:12`
  },
  cinematic: {
    name: "Film score",
    score: `tempo 96
hall 4
song ABCDCD
track Taiko: taiko level=74 reverb=35
track Drum: orchestral-bass-drum level=66 reverb=35
track Gong: gong level=44 reverb=40
track Ostinato: strings level=58 decay=40 pan=-20
track Basses: double-bass level=66 pan=25
track Horns: french-horn level=68 reverb=40
track Trombones: trombone level=54 reverb=35 pan=20
track Choir: choir level=54 reverb=55
track Violins: strings level=54 reverb=45
track Impact: impact level=56 reverb=30
[A]
Ostinato: D4! D4 A4 D4 F4! D4 A4 D4 D4! D4 A4 D4 G4! F4 E4 F4
Basses: D2:16
Drum: X...............
[B]
Ostinato: D4! D4 Bb4 D4 F4! D4 Bb4 D4 C4! C4 G4 C4 E4! C4 G4 C4
Basses: Bb1:8 C2:8
Taiko: X.....x...x.X.xx
Horns: D4:6 F4:2 E4:8
[C]
Ostinato: D4! D4 A4 D4 F4! D4 A4 D4 D4! D4 A4 D4 G4! F4 E4 F4
Basses: D2:8 F2:8
Taiko: X..x..X.X..x..xx
Drum: X.......X.......
Horns: D4:4 A4:8 G4:2 F4:2
Trombones: D3+A3:8 F3+C4:8
Choir: D4+F4+A4:8 F4+A4+C5:8
Violins: D6:12 C6:4
Impact: X...............
[D]
Ostinato: D4! D4 Bb4 D4 F4! D4 Bb4 D4 C4! C4 A4 C4 E4! C#4 A4 C#4
Basses: Bb1:8 A1:8
Taiko: X..x..X.X.x.xxxx
Drum: X.......X...X...
Gong: ............o...
Horns: F4:4 D5:4 C#5:8
Trombones: Bb2+F3:8 A2+E3:8
Choir: D4+F4+Bb4:8 C#4+E4+A4:8
Violins: Bb5:8 A5:4 C#6:4`
  }
} satisfies Pieces
