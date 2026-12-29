import type { Pieces } from "./types.ts"

export const ELECTRONIC = {
  pulse: {
    name: "Pulse",
    score: `tempo 112
swing 12
hall 1.2
track Kick: kick level=90 reverb=0
track Snare: snare
track Clap: clap echo=35
track Hat: hat
track Open hat: open-hat
track Pluck: pluck echo=35
track Bass: synth-bass reverb=0
track Chords: keys level=55
[A]
Kick: x...x...x...x...
Snare: ....x.......x...
Clap: ............x..x
Hat: ..x...x...x...x.
Open hat: .......x.......x
Pluck: x . . A#3 . . D4 . . . x . C5 . . .
[B]
Kick: x..x..x...x..x..
Snare: ....x.......x...
Clap: ....x..x....x...
Hat: x.xxx.xxx.xxx.x.
Open hat: .......x........
Pluck: x . A4 . . . D4 . A#4 . . C4 . A4 . .
Bass: G1:2 . G1 .:2 G2 . Eb1:2 . Eb1 .:2 F1:2
Chords: .:3 @Gm7:3 .:5 @Ebmaj7:3
[C]
Kick: x.........x.....
Snare: ........x.......
Clap: ........x......x
Hat: x.x.x.x.x.x.x.x.
Open hat: ......x.......x.
Pluck: x . . . F4 . . F4 . . x . . . A4 .
[D]
Kick: x.......x.......
Hat: ....x.......x...
Pluck: x . . . . . . F4 . . . . C5 . . .`
  },
  house: {
    name: "House",
    score: `tempo 124
swing 8
hall 1.6
song AABB
track Kick: kick level=90 reverb=0
track Clap: clap level=62 reverb=25
track Hat: hat
track Open hat: open-hat level=60
track Shaker: shaker level=50 pan=30
track Bass: synth-bass reverb=0
track Stab: stab echo=30 reverb=30
track Voice: soul-voice level=48 echo=40 reverb=45
[A]
Kick: X...X...X...X...
Clap: ....x.......x...
Hat: x.xxx.xxx.xxx.xx
Open hat: ..x...x...x...x.
Bass: .:2 F2:2 . F2 .:2 F2 . Ab2:2 .:2 C3:2
Stab: .:3 @Fm9:2 .:3 @Fm9 .:2 @Fm9:2
[B]
Kick: X...X...X...X...
Clap: ....x.......x..o
Hat: x.xxx.xxx.xxx.xx
Open hat: ..x...x...x...x.
Shaker: oxoxoxoxoxoxoxox
Bass: .:2 Db2:2 . Db2 .:2 Eb2 . Eb2:2 .:2 G2:2
Stab: .:3 @Dbmaj9:2 .:3 @Eb9 .:2 @Eb9:2
Voice: C5:3 .:3 Ab4:2 ~Bb4:5`
  },
  techno: {
    name: "Techno",
    score: `tempo 134
hall 2.8
kit crisp
echo 0.75 55
song AABA
track Kick: sub-kick level=88 reverb=6 decay=60
track Rumble: sub-bass level=55 reverb=20
track Hat: hat
track Open hat: open-hat level=60
track Clap: clap level=52 reverb=40
track Acid: acid-bass level=62 echo=25
track Bell: glockenspiel level=34 echo=60 reverb=60
track Rise: riser level=40 reverb=40
[A]
Kick: X...X...X...X...
Rumble: .:2 A1:2 .:2 A1:2 .:2 A1:2 .:2 A1:2
Open hat: ..x...x...x...x.
Hat: oxoxoxoxoxoxoxox
Clap: ....x.......x...
Acid: A2 A2 A3! A2 . C3 ~A2 . A2 G3! A2 . ~C3 A2 E3 .
[B]
Kick: X...X...X.......
Hat: xxxxxxxxxxxxxxxx
Acid: A2! . A3 ~C4! . A2 G2 . A2! E3 . ~G3 A2 . C3! ~A3
Bell: .:6 E6 .:5 C7
Rise: C4:16`
  },
  dnb: {
    name: "Drum and bass",
    score: `tempo 174
hall 2.2
song AABB
track Kick: rock-kick level=86 reverb=0
track Snare: rock-snare level=80 reverb=18
track Hat: hat
track Ride: ride level=55
track Bass: reese-bass level=72 reverb=0
track Pad: pad level=50 reverb=60
track Keys: keys level=52 echo=45 reverb=35
[A]
Kick: X.........x.....
Snare: ....X..o.o..X..o
Hat: x.x.x.x.x.x.x.x.
Bass: D2:6 .:2 F2:3 ~D2:3 .:2
Pad: @Dm9:16
[B]
Kick: X.....x...x.....
Snare: ....X..o.o..X.oo
Ride: x.x.x.x.x.x.x.x.
Bass: Bb1:6 . Bb1 C2:4 ~E2:4
Pad: @Bbmaj9:8 @C9:8
Keys: .:2 A5 .:2 F5 .:2 D5:2 .:2 E5 .:3`
  },
  trance: {
    name: "Trance",
    score: `tempo 138
hall 3
echo 0.75 50
song ABCD
track Kick: kick level=88 reverb=0
track Clap: clap level=55 reverb=35
track Open hat: open-hat
track Bass: synth-bass reverb=0
track Saws: supersaw level=62 echo=30 reverb=45
track Arp: pluck level=52 echo=50 reverb=40
[A]
Kick: X...X...X...X...
Clap: ....x.......x...
Open hat: ..x...x...x...x.
Bass: . A2 A2 A2 . A2 A2 A2 . A2 A2 A2 . A2 A2 A2
Saws: @Am:3 @Am:3 @Am:4 @Am:3 @Am:3
Arp: A4 E5 C5 A5 E5 C5 A4 E5 C5 A5 E5 C5 B4 E5 C5 A5
[B]
Kick: X...X...X...X...
Clap: ....x.......x...
Open hat: ..x...x...x...x.
Bass: . F2 F2 F2 . F2 F2 F2 . F2 F2 F2 . F2 F2 F2
Saws: @F:3 @F:3 @F:4 @F:3 @F:3
Arp: A4 F5 C5 A5 F5 C5 A4 F5 C5 A5 F5 C5 A4 F5 C5 A5
[C]
Kick: X...X...X...X...
Clap: ....x.......x...
Open hat: ..x...x...x...x.
Bass: . C2 C2 C2 . C2 C2 C2 . C2 C2 C2 . C2 C2 C2
Saws: @C:3 @C:3 @C:4 @C:3 @C:3
Arp: G4 E5 C5 G5 E5 C5 G4 E5 C5 G5 E5 C5 G4 E5 C5 G5
[D]
Kick: X...X...X...X.X.
Clap: ....x.......x.xx
Open hat: ..x...x...x...x.
Bass: . G2 G2 G2 . G2 G2 G2 . G2 G2 G2 . G2 G2 G2
Saws: @G:3 @G:3 @G:4 @G:3 @G:3
Arp: G4 D5 B4 G5 D5 B4 G4 D5 B4 G5 D5 B4 G4 D5 B4 G5`
  },
  ambient: {
    name: "Ambient",
    score: `tempo 60
hall 6
echo 1.5 62
song ABAC
track Pad: pad level=62 reverb=80
track Glass: glass-pad level=46 reverb=80 pan=-25
track Bells: music-box level=42 echo=60 reverb=70 pan=30
track Low: sub-bass level=48
track Rain: wind level=36 pan=-40
[A]
Pad: @Dmaj9:18
Glass: .:4 A5:12
Bells: .:3 F#6 .:5 E6 .:4 A5
Low: D2:16
Rain: C4:16
[B]
Pad: @Bm11:18
Glass: .:2 F#5:14
Bells: .:6 D6 .:3 C#6 .:2 F#5
Low: B1:16
Rain: C4:16
[C]
Pad: @Gmaj9:18
Glass: .:4 B5:6 A5:6
Bells: . B5 .:6 F#6 .:4 D6
Low: G1:16
Rain: C4:16`
  },
  synthwave: {
    name: "Synthwave",
    score: `tempo 96
hall 2.6
song ABCD
track Kick: kick level=86 reverb=0
track Snare: rock-snare level=74 reverb=55
track Hat: hat
track Tom: tom level=70 reverb=40
track Bass: synth-bass
track Pad: pad level=52 reverb=50
track Lead: lead level=54 echo=45 reverb=40
[A]
Kick: X...x...X...x...
Snare: ....X.......X...
Hat: x.x.x.x.x.x.x.x.
Bass: E2 E2 E3 E2 E2 E2 E3 E2 E2 E2 E3 E2 E2 E2 E3 E2
Pad: @Em9:16
Lead: B4:6 .:2 D5:4 E5:4
[B]
Kick: X...x...X...x...
Snare: ....X.......X...
Hat: x.x.x.x.x.x.x.x.
Bass: C2 C2 C3 C2 C2 C2 C3 C2 C2 C2 C3 C2 C2 C2 C3 C2
Pad: @Cmaj9:16
Lead: G5:8 F#5:4 E5:4
[C]
Kick: X...x...X...x...
Snare: ....X.......X...
Hat: x.x.x.x.x.x.x.x.
Bass: G2 G2 G3 G2 G2 G2 G3 G2 G2 G2 G3 G2 G2 G2 G3 G2
Pad: @G6:16
Lead: D5:10 .:2 B4:4
[D]
Kick: X...x...X...x.x.
Snare: ....X.......X..x
Hat: x.x.x.x.x.x.x...
Tom: .:12 G4 E4 C4 A3
Bass: D2 D2 D3 D2 D2 D2 D3 D2 D2 D2 D3 D2 D2 D2 D3 D2
Pad: @Dadd9:16
Lead: A4:4 D5:4 ~F#5:8`
  },
  chiptune: {
    name: "Chiptune",
    score: `tempo 150
hall 0.4
kit crisp
song ABAC
track Kick: kick level=66 reverb=0 decay=50
track Noise: snare level=56 reverb=0
track Hat: hat reverb=0
track Lead: chip level=60 reverb=0
track Arp: chip level=42 reverb=0 pan=25
track Bass: square-lead level=60 reverb=0 pitch=-24
[A]
Kick: X...x...X...x...
Noise: ....x.......x...
Hat: ..x...x...x...x.
Lead: C5:2 E5 G5:2 E5 C6:3 B5 G5:2 A5:2 G5:2
Arp: C5 E5 G5 C5 E5 G5 C5 E5 A4 C5 E5 A4 C5 E5 A4 C5
Bass: C4 . C4 C4 . C4 C4 . A3 . A3 A3 . A3 A3 .
[B]
Kick: X...x...X...x...
Noise: ....x.......x..x
Hat: ..x...x...x...x.
Lead: F5:2 A5 C6:2 A5 F5:2 G5:2 B5 D6:3 B5:2
Arp: F4 A4 C5 F4 A4 C5 F4 A4 G4 B4 D5 G4 B4 D5 G4 B4
Bass: F3 . F3 F3 . F3 F3 . G3 . G3 G3 . G3 G3 .
[C]
Kick: X...x...X.x.x.x.
Noise: ....x.......xxxx
Lead: F5 G5 A5 B5 C6:2 B5 C6 D6:2 B5:2 C6!:4
Arp: F4 A4 C5 F4 A4 C5 F4 A4 G4 B4 D5 G4 C5 E5 G5 C6
Bass: F3 . F3 F3 . F3 F3 . G3 . G3 G3 C4 G3 C4:2`
  }
} satisfies Pieces
