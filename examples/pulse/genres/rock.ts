import type { Pieces } from "./types.ts"

export const ROCK = {
  rock: {
    name: "Classic rock",
    score: `tempo 122
hall 1.2
song AABAABCC
track Kick: rock-kick level=88
track Snare: rock-snare level=82
track Hat: hat
track Crash: crash level=60
track Bass: pick-bass level=74
track Rhythm: overdrive level=60 pan=-45
track Rhythm two: overdrive level=52 pan=45
track Solo: lead-guitar level=54 echo=25 reverb=25
[A]
Kick: X.....x.X.......
Snare: ....X.......X...
Hat: x.x.x.x.x.x.x.x.
Bass: A1 . A1 . A1 . C2 . D2 . D2 . C2 . G1 .
Rhythm: @A5!:3 @A5 .:2 @C5:2 @D5!:4 @C5:2 @G5:2
Rhythm two: @A5!:3 @A5 .:2 @C5:2 @D5!:4 @C5:2 @G5:2
[B]
Kick: X.....x.X.x.....
Snare: ....X.......X.xx
Crash: x...............
Hat: ..x.x.x.x.x.x...
Bass: F1:2 F1:2 F1:2 F1:2 G1:2 G1:2 G1:2 B1:2
Rhythm: @F5!:8 @G5!:8
Rhythm two: @F5!:8 @G5!:8
[C]
Kick: X.....x.X.......
Snare: ....X.......X...
Crash: x...............
Hat: ..x.x.x.x.x.x.x.
Bass: A1:2 A1:2 A1:2 A1:2 A1:2 A1:2 G1:2 G1:2
Rhythm: @A5:12 @G5:4
Solo: E5:2 ~G5:2 A5:3 G5 E5:2 D5 E5 C5 ~D5:3`
  },
  metal: {
    name: "Heavy metal",
    score: `tempo 152
hall 1
kit crisp
song AABAABCC
track Kick: rock-kick level=88 decay=60 reverb=0
track Snare: rock-snare level=84
track Ride: ride-bell level=56
track Crash: crash level=62
track China: china level=54
track Bass: pick-bass level=76
track Left: fuzz level=62 pan=-70 reverb=4
track Right: fuzz level=62 pan=70 reverb=4
track Solo: lead-guitar level=52 echo=30 reverb=25
[A]
Kick: X.xxX.xxX.xxX.xx
Snare: ....X.......X...
Crash: X...............
Ride: ....x...x...x...
Bass: E1 . E1 E1 E1 . E1 E1 F1 . E1 E1 G1 . F1 .
Left: @E5! . E2 E2 E2 . E2 E2 @F5! . E2 E2 @G5!:2 @F5:2
Right: @E5! . E2 E2 E2 . E2 E2 @F5! . E2 E2 @G5!:2 @F5:2
[B]
Kick: X.xxX.xxX.X.X.X.
Snare: ....X.......X.XX
China: X...x...x...x...
Bass: E1 . E1 E1 E1 . E1 E1 Bb1:4 A1:4
Left: @E5! . E2 E2 E2 . E2 E2 @Bb5!:4 @A5!:4
Right: @E5! . E2 E2 E2 . E2 E2 @Bb5!:4 @A5!:4
[C]
Kick: xxxxxxxxxxxxxxxx
Snare: ....X.......X...
Ride: x.x.x.x.x.x.x.x.
Bass: C2 C2 C2 C2 C2 C2 C2 C2 D2 D2 D2 D2 D2 D2 D2 D2
Left: @C5!:8 @D5!:8
Right: @C5!:8 @D5!:8
Solo: E5 G5 B5 G5 E5 G5 B5 E6 F#5 A5 D6 A5 ~F#6:4`
  },
  grunge: {
    name: "Grunge",
    score: `tempo 116
hall 1.4
song AABB
track Kick: rock-kick level=86
track Snare: rock-snare level=82
track Hat: hat
track Crash: crash level=62
track Bass: pick-bass level=76
track Fuzz: fuzz level=68
track Clean: clean-guitar level=54 reverb=30 echo=15
[A]
Kick: X.x...x.X.x.....
Snare: ....X.......X...
Crash: x...x...x...x...
Bass: E1:2 E1:2 E1:2 E1:2 G1:2 G1:2 A1:2 A1:2
Fuzz: @E5!:3 @E5:3 @E5:2 @G5!:2 .:2 @A5!:4
[B]
Kick: X.....x.X.......
Snare: ....x.......x...
Hat: x.x.x.x.x.x.x.x.
Bass: E1:4 E1:4 C2:4 B1:4
Clean: E4:2 B4:2 G4:2 B4:2 E4:2 C5:2 F#4:2 B4:2`
  },
  punk: {
    name: "Punk",
    score: `tempo 188
hall 0.7
song AABB
track Kick: rock-kick level=84
track Snare: rock-snare level=82
track Crash: crash level=50
track Hat: open-hat level=52
track Bass: pick-bass level=76
track Guitar: fuzz level=66 pan=-30
track Shout: choir level=46
[A]
Kick: X...x.x.X...x.x.
Snare: ..X...X...X...X.
Hat: x.x.x.x.x.x.x.x.
Bass: D2 . D2 . D2 . D2 . G1 . G1 . G1 . G1 .
Guitar: @D5:2 @D5:2 @D5:2 @D5:2 @G5:2 @G5:2 @G5:2 @G5:2
[B]
Kick: X...x.x.X...x.x.
Snare: ..X...X...X.X.X.
Crash: x.......x.......
Bass: A1 . A1 . A1 . A1 . G1 . G1 . A1 . A1 .
Guitar: @A5:2 @A5:2 @A5:2 @A5:2 @G5!:4 @A5!:4
Shout: A4!:3 . A4!:3 . B4!:4 A4!:4`
  },
  britpop: {
    name: "Britpop",
    score: `tempo 86
swing 12
hall 1.8
song ABCD
track Kick: rock-kick level=78
track Snare: snare level=70
track Hat: hat
track Tambourine: tambourine level=44 pan=30
track Bass: bass level=74
track Strum: guitar level=66 pan=-20
track Cello: cello level=48 reverb=35 pan=25
[A]
Kick: X......x..x.....
Snare: ....x.......x...
Hat: x.x.x.x.x.x.x.x.
Bass: D2:7 D2 .:2 D2:6
Strum: D3+A3+D4+F#4+A4:4 D3+A3+D4+F#4+A4:2 D4+F#4+A4:3 D4+F#4+A4 D3+A3+D4+F#4+A4:2 D4+F#4+A4 D4+F#4+A4 D4+F#4+A4:2
Cello: F#3:16
[B]
Kick: X......x..x.....
Snare: ....x.......x...
Hat: x.x.x.x.x.x.x.x.
Bass: A1:7 A1 .:2 A1:6
Strum: A2+E3+A3+C4+G4:4 A2+E3+A3+C4+G4:2 A3+C4+G4:3 A3+C4+G4 A2+E3+A3+C4+G4:2 A3+C4+G4 A3+C4+G4 A3+C4+G4:2
Cello: E3:16
[C]
Kick: X......x..x.....
Snare: ....x.......x...
Hat: x.x.x.x.x.x.x.x.
Tambourine: x.x.x.x.x.x.x.x.
Bass: C2:7 C2 .:2 C2:6
Strum: C3+G3+C4+E4+G4:4 C3+G3+C4+E4+G4:2 C4+E4+G4:3 C4+E4+G4 C3+G3+C4+E4+G4:2 C4+E4+G4 C4+E4+G4 C4+E4+G4:2
Cello: G3:8 E3:8
[D]
Kick: X......x..x.x...
Snare: ....x.......x.xx
Hat: x.x.x.x.x.x.x...
Tambourine: x.x.x.x.x.x.x.x.
Bass: G1:7 G1 .:2 B1:6
Strum: G2+D3+G3+B3+G4:4 G2+D3+G3+B3+G4:2 G3+B3+G4:3 G3+B3+G4 G2+D3+G3+B3+G4:2 G3+B3+G4 G3+B3+G4 G3+B3+G4:2
Cello: D3:8 G3:8`
  }
} satisfies Pieces
