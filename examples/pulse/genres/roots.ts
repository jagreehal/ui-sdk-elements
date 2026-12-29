import type { Pieces } from "./types.ts"

export const ROOTS = {
  ballad: {
    name: "Piano ballad",
    score: `tempo 72
hall 2.4
song ABCD
track Kick: rock-kick level=64
track Snare: side-stick level=54 reverb=25
track Hat: hat level=50
track Bass: bass level=66
track Piano: piano level=74 reverb=25
track Melody: piano level=66 reverb=30
track Strings: strings level=44 reverb=50
[A]
Bass: G1:12 G1:4
Piano: @G:4 @G:4 @G:4 @G:4
Melody: .:4 D5:3 B4 A4:4 G4:4
[B]
Bass: E2:12 D2:4
Piano: @Em7:4 @Em7:4 @Em7:4 @Em7:4
Melody: .:2 B4:2 E5:6 D5:2 B4:4
[C]
Kick: x.......x.......
Snare: ....x.......x...
Hat: x.x.x.x.x.x.x.x.
Bass: C2:12 C2:4
Piano: @Cadd9:4 @Cadd9:4 @Cadd9:4 @Cadd9:4
Melody: .:4 E5:2 G5:4 F#5:2 E5:4
Strings: E4+G4:16
[D]
Kick: x.......x.......
Snare: ....x.......x...
Hat: x.x.x.x.x.x.x.x.
Bass: D2:8 D2:8
Piano: @Dsus4:4 @Dsus4:4 @D:4 @D7:4
Melody: D5:6 A4:2 C5:4 B4:2 A4:2
Strings: D4+G4:8 D4+F#4:8`
  },
  country: {
    name: "Country",
    score: `tempo 104
hall 1
song ABAC
track Kick: rock-kick level=72
track Snare: brush level=66
track Bass: upright-bass level=80
track Guitar: guitar level=58 pan=-30
track Banjo: banjo level=50 pan=35
track Slide: slide-guitar level=48 reverb=35 echo=20
track Fiddle: fiddle level=46 reverb=20 pan=15
[A]
Kick: x.......x.......
Snare: o.x.X.x.o.x.X.x.
Bass: G1:4 .:4 D2:4 .:4
Guitar: .:4 @G:2 @G:2 .:4 @G:2 @G:2
Banjo: G4 B4 D5 G4 B4 D5 G4 D5 G4 B4 D5 G4 B4 D5 B4 D5
Slide: .:4 B4:4 ~D5:8
[B]
Kick: x.......x.......
Snare: o.x.X.x.o.x.X.x.
Bass: C2:4 .:4 G1:4 .:4
Guitar: .:4 @C:2 @C:2 .:4 @C:2 @C:2
Banjo: G4 C5 E5 G4 C5 E5 G4 E5 G4 C5 E5 G4 C5 E5 C5 E5
Slide: E5:6 ~D5:2 ~C5:8
[C]
Kick: x.......x.......
Snare: o.x.X.x.o.x.X.xx
Bass: D2:4 .:4 A1:4 B1:2 C#2:2
Guitar: .:4 @D7:2 @D7:2 .:4 @D7:2 @D7:2
Banjo: F#4 A4 D5 F#4 A4 D5 F#4 D5 F#4 A4 C5 F#4 A4 C5 A4 C5
Fiddle: D5:2 E5:2 F#5:2 A5:4 F#5:2 E5:2 ~D5:2`
  },
  celtic: {
    name: "Celtic jig",
    score: `tempo 176
meter 6/8
hall 1.6
song AABBAACC
track Bodhran: djembe level=66
track Stomp: stomp level=54
track Guitar: guitar level=52 pan=-25
track Whistle: recorder level=52 reverb=30 pan=15
track Fiddle: fiddle level=54 reverb=25 pan=-10
track Drone: bagpipes level=30 reverb=30
[A]
Bodhran: X.o.x.X.o.x.
Stomp: x.....x.....
Guitar: @D:4 @D:2 @D:4 @D:2
Fiddle: D5:2 F#5:2 A5:2 A5:2 B5:2 A5:2
Whistle: D6:6 A5:6
[B]
Bodhran: X.o.x.X.xxx.
Stomp: x.....x.....
Guitar: @G:4 @G:2 @A:4 @A:2
Fiddle: B5:2 G5:2 B5:2 A5:2 F#5:2 E5:2
Whistle: B5:6 C#6:6
Drone: D4+A4:12
[C]
Bodhran: X.o.x.X.....
Stomp: x.....x.....
Guitar: @A:4 @A:2 @D:6
Fiddle: E5:2 F#5:2 G5:2 F#5:2 E5:2 D5:2
Whistle: C#6:6 D6:6
Drone: D4+A4:12`
  },
  blues: {
    name: "Twelve-bar blues",
    score: `tempo 92
meter 12/8
hall 1.2
song ABAABBAACBAC
track Kick: rock-kick level=76
track Snare: rock-snare level=66
track Ride: ride level=66
track Bass: bass level=78
track Piano: honky-tonk level=50 pan=-25
track Guitar: lead-guitar level=50 reverb=20
track Harp: harmonica level=46 reverb=25 pan=25
[A]
Kick: X.........x.X.........x.
Snare: ......X...........X.....
Ride: x...x.x...x.x...x.x...x.
Bass: E1:4 E1:2 G#1:4 G#1:2 B1:4 B1:2 C#2:4 B1:2
Piano: @E7:4 @E7:8 @E9:4 @E9:8
Guitar: .:6 G4:2 ~G#4:2 B4:2 D5:4 ~E5:8
[B]
Kick: X.........x.X.........x.
Snare: ......X...........X.....
Ride: x...x.x...x.x...x.x...x.
Bass: A1:4 A1:2 C#2:4 C#2:2 E2:4 E2:2 F#2:4 E2:2
Piano: @A7:4 @A7:8 @A9:4 @A9:8
Harp: E5:6 ~G5:4 E5:2 ~D5:4 C#5:8
[C]
Kick: X.........x.X.........x.
Snare: ......X...........X.xxxx
Ride: x...x.x...x.x...x.x...x.
Bass: B1:4 B1:2 D#2:4 D#2:2 F#2:4 F#2:2 A2:4 F#2:2
Piano: @B7:4 @B7:8 @B7#9:12
Guitar: B4:2 D5:2 ~E5:2 G5!:6 E5:2 D5:2 B4:2 ~A4:4 G4:2`
  }
} satisfies Pieces
