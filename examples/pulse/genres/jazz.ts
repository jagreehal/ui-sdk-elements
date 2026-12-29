import type { Pieces } from "./types.ts"

export const JAZZ = {
  jazz: {
    name: "Jazz swing",
    score: `# Each step is a swung eighth, so a bar here is two bars at 152.
tempo 76
swing 33
hall 1.5
song ABAC
track Ride: ride level=76
track Hat: hat level=60
track Brush: brush level=50
track Kick: kick level=46 decay=60
track Bass: upright-bass level=84
track Piano: piano level=54 pan=-20 reverb=18
track Sax: tenor-sax level=56 reverb=28 pan=10
track Trumpet: muted-trumpet level=44 reverb=35
[A]
Ride: x.xxx.xxx.xxx.xx
Hat: ..x...x...x...x.
Brush: .....o.....o..o.
Kick: x.......x.......
Bass: D2:2 F2:2 A2:2 C3:2 G2:2 B2:2 D3:2 Db3:2
Piano: .:3 @Dm9 .:3 @Dm9:2 .:2 @G13 .:3 @G13
Sax: A4:2 C5 D5 F5:3 E5 D5:2 B4 A4 G#4 B4:2
[B]
Ride: x.xxx.xxx.xxx.xx
Hat: ..x...x...x...x.
Brush: ..o....o.o....o.
Bass: C3:2 G2:2 E2:2 G2:2 A2:2 E2:2 C#2:2 Eb2:2
Piano: . @Cmaj9 .:5 @Cmaj9 .:3 @A7#9 .:2 @A7b9
Sax: E5:3 D5 C5 B4 G4:2 .:2 A4 C#5 E5 G5 Bb5:2
[C]
Ride: x.xxx.xxx.xxx.x.
Hat: ..x...x...x...x.
Kick: x.....x...x....x
Bass: C3:2 B2:2 Bb2:2 A2:2 Ab2:2 G2:2 Gb2:2 E2:2
Piano: @C6!:3 .:5 @Abmaj7:4 @G7b9:4
Trumpet: G5:4 E5:2 ~Eb5:2 C5:4 D5:2 F5:2`
  },
  "latin-jazz": {
    name: "Latin jazz",
    score: `tempo 104
hall 1.4
song ABAB
track Kick: kick level=50
track Side stick: side-stick level=56
track Ride: ride-bell level=48
track Conga: conga level=60 pan=-30
track Conga low: conga-low level=62 pan=-25
track Bass: upright-bass level=84
track Piano: piano level=56
track Vibes: vibraphone level=54 reverb=30 pan=30
track Flute: flute level=48 reverb=30
[A]
Side stick: x..x..x...x..x..
Ride: x.x.xx.x.x.xx.x.
Conga: ..x...xx..x...xx
Conga low: .......x.......x
Kick: x..x...xx..x...x
Bass: C2:3 G2 . G2:2 C2 F2:3 C3 . C3:2 F2
Piano: @Cm9:2 . @Cm9:3 .:2 @F13:2 . @F13:3 .:2
Vibes: .:2 G5 Eb5 .:2 D5:2 C5:4 A4:4
[B]
Side stick: x..x..x...x..x..
Ride: x.x.xx.x.x.xx.x.
Conga: ..x...xx..x.xxxx
Conga low: .......x.......x
Kick: x..x...xx..x...x
Bass: Bb1:3 F2 . F2:2 Bb1 Eb2:3 Bb2 . D2:2 G2
Piano: @Bbmaj9:2 . @Bbmaj9:3 .:2 @Ebmaj9:2 . @G7#9:3 .:2
Flute: D6:3 C6 Bb5:2 F5:2 G5:3 Bb5 ~B5:4`
  },
  ragtime: {
    name: "Ragtime",
    score: `tempo 88
hall 0.8
song ABAC
track Left hand: honky-tonk level=62
track Right hand: honky-tonk level=66
track Tuba: tuba level=44
track Clarinet: clarinet level=44 pan=25
track Woodblock: woodblock level=40
[A]
Left hand: C3:2 E3+G3+C4:2 G2:2 E3+G3+C4:2 C3:2 E3+G3+C4:2 E2:2 E3+G3+C4:2
Right hand: E5 G5 C6:2 G5 E5:2 G5 A5 G5:2 E5 C5:2 D5:2
Woodblock: x.x.xxx.x.x.xxx.
[B]
Left hand: F2:2 F3+A3+C4:2 C3:2 F3+A3+C4:2 F#2:2 F#3+A3+C4:2 G2:2 E3+G3+C4:2
Right hand: A5 C6 F6:2 C6 A5:2 C6 Eb6 C6:2 A5 G5:2 E5:2
Tuba: F2:4 C2:4 F#2:4 G2:4
[C]
Left hand: D3:2 F#3+C4:2 G2:2 F3+B3:2 C3:2 E3+G3+C4:2 C3:4
Right hand: F#5 A5 D6:2 B5 G5:2 F5 E5 G5 C6 E6 C6!:4
Tuba: D2:4 G1:4 C2:4 C2:4
Clarinet: A5:4 F5:4 E5:2 G5:2 C6:4`
  },
  funk: {
    name: "Funk",
    score: `tempo 102
swing 6
hall 0.7
kit crisp
song AAAB
track Kick: rock-kick level=86 reverb=0
track Snare: snare level=78
track Hat: hat
track Conga: conga level=50 pan=-35
track Bass: slap-bass level=80 reverb=0
track Clav: clavinet level=54 pan=25
track Guitar: muted-guitar level=54 pan=-30
track Horns: brass level=56 reverb=18
[A]
Kick: X..x..x...x..x..
Snare: ....X..o.o..X..o
Hat: xxxxxxXxxxxxxxXx
Conga: ..x..xx...x..xx.
Bass: E2! . . E3! . D3 E2 . G2 . . E2 ~A2 Bb2 B2 D3
Clav: . @E7 . . @E7 . @E7 . . @E7 . @E7 . . @E7 .
Guitar: E4+B4! . E4+B4? E4+B4? . E4+B4! . E4+B4? . E4+B4! E4+B4? . E4+B4! . E4+B4? .
[B]
Kick: X..x..x...X.X...
Snare: ....X..o.o....XX
Hat: xxxxxxXxxx......
Bass: E2! . . E3! . D3 E2 . A2! . . . B2! . . .
Clav: . @E7 . . @E7 . @E7 . @A7! . . . @B7#9! . . .
Horns: .:4 @E9! . @E9! . @A9!:3 . @B7#9!:4`
  },
  disco: {
    name: "Disco",
    score: `tempo 120
hall 1.4
song ABCD
track Kick: kick level=88 reverb=0
track Snare: snare level=64
track Hat: hat
track Open hat: open-hat level=62
track Tambourine: tambourine level=40 pan=35
track Bass: bass level=78
track Guitar: muted-guitar level=54 pan=-30
track Strings: strings level=50 reverb=35
[A]
Kick: X...X...X...X...
Snare: ....x.......x...
Hat: x.x.x.x.x.x.x.x.
Open hat: ..x...x...x...x.
Bass: C2 . C3 C2 . C3 C2 . C2 . C3 C2 . Eb3 C3 G2
Guitar: C4+Eb4+G4 . . C4+Eb4+G4 . . C4+Eb4+G4 . C4+Eb4+G4 . . C4+Eb4+G4 . C4+Eb4+G4 . C4+Eb4+G4
Strings: G5:12 F5:2 Eb5:2
[B]
Kick: X...X...X...X...
Snare: ....x.......x...
Hat: x.x.x.x.x.x.x.x.
Open hat: ..x...x...x...x.
Tambourine: x.xxx.xxx.xxx.xx
Bass: F2 . F3 F2 . F3 F2 . F2 . F3 F2 . Ab2 A2 Bb2
Strings: F5:8 Ab5:4 C6:4
[C]
Kick: X...X...X...X...
Snare: ....x.......x...
Hat: x.x.x.x.x.x.x.x.
Open hat: ..x...x...x...x.
Bass: Bb1 . Bb2 Bb1 . Bb2 Bb1 . Bb1 . Bb2 Bb1 . D2 F2 Ab2
Strings: D6:8 C6:4 Bb5:4
[D]
Kick: X...X...X...X...
Snare: ....x.......xxxx
Hat: x.x.x.x.x.x.x...
Open hat: ..x...x...x...x.
Bass: Eb2 . Eb3 Eb2 . Eb3 Eb2 . G1 . G2 G1 . G2 A2 B2
Strings: Bb5:8 G5+B5:8`
  }
} satisfies Pieces
