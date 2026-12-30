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
  },
  pop: {
    name: "Pop song",
    score: `tempo 112
swing 0
hall 1.8
echo 0.75 30
song Intro Verse1 Lift Chorus Verse2 Lift Chorus Bridge Chorus Outro
track Kick: kick level=88 reverb=0
track Clap: clap level=60
track Hat: hat level=46 pan=15
track Crash: crash level=42 pan=-15 reverb=30
track Bass: bass level=78 reverb=0
track Guitar: clean-guitar level=50 pan=-35 echo=20
track Keys: keys level=52 pan=20 reverb=20
track Pad: pad level=40 reverb=35
track Voice: soul-voice level=70 echo=12 reverb=22
track Harmony: choir-oo level=42 pan=25 reverb=30
[Intro 4 bars]
Hat: ..x...x...x...x.
Guitar: E4:2 B4:2 G#4:2 B4:2 E5:2 B4:2 G#4:4 | E4:2 A4:2 C#5:2 A4:2 E5:2 C#5:2 A4:4
Pad: @E:16 | @A:16
[Verse1 8 bars]
Kick: x.......x.x.....
Clap: ....x.......x...
Hat: x.x.x.x.x.x.x.x. | x.x.x.x.x.x.x.xx
Bass: E2:3 E2:3 E2:2 B1:4 E2:4 | A1:3 A1:3 A1:2 E2:4 A1:4 | C#2:3 C#2:3 C#2:2 G#1:4 C#2:4 | A1:3 A1:3 A1:2 B1:4 B1:4
Keys: .:4 @E:4 .:4 @E:4 | .:4 @A:4 .:4 @A:4 | .:4 @C#m:4 .:4 @C#m:4 | .:4 @A:4 .:4 @B:4
Voice: .:2 G#4:2 G#4:2 A4:2 B4:4 G#4:4 | F#4:2 E4:6 .:8 | .:2 E4:2 G#4:2 B4:2 C#5:4 B4:4 | A4:4 G#4:2 F#4:6 .:4 | .:2 G#4:2 G#4:2 A4:2 B4:4 E5:4 | C#5:2 B4:6 .:8 | .:2 E4:2 G#4:2 B4:2 C#5:2 B4:2 G#4:4 | A4:2 G#4:2 F#4:8 .:4
[Verse2 8 bars]
Kick: x.......x.x..... | x..x....x.x.....
Clap: ....x.......x...
Hat: x.xxx.x.x.xxx.x. | x.xxx.x.x.x.x.xx
Bass: E2:3 E2:3 E2:2 B1:4 E2:4 | A1:3 A1:3 A1:2 E2:4 A1:4 | C#2:3 C#2:3 C#2:2 G#1:4 C#2:4 | A1:3 A1:3 A1:2 B1:4 B1:4
Guitar: .:12 B4:2 E5:2 | .:12 A4:2 C#5:2 | .:12 G#4:2 C#5:2 | .:12 A4:2 B4:2
Keys: .:4 @E:4 .:4 @E:4 | .:4 @A:4 .:4 @A:4 | .:4 @C#m:4 .:4 @C#m:4 | .:4 @A:4 .:4 @B:4
Voice: B4:2 B4:2 G#4:2 A4:2 B4:6 .:2 | C#5:2 B4:2 A4:2 G#4:2 E4:8 | .:2 G#4:2 C#5:2 C#5:2 D#5:2 C#5:2 G#4:4 | A4:4 B4:2 F#4:6 .:4 | B4:2 B4:2 G#4:2 A4:2 B4:4 E5:4 | E5:2 C#5:2 B4:2 A4:2 C#5:8 | .:2 G#4:2 C#5:2 E5:2 D#5:4 C#5:4 | C#5:2 B4:2 A4:2 B4:6 .:4
Harmony: @E:16 | @A:16 | @C#m:16 | @A:8 @B:8
[Lift 4 bars]
Kick: x...x...x...x... | % | % | x.x.x.x.xxxxxxxx
Clap: . | . | ....x.......x... | ....x...x.x.xxxx
Hat: x.x.x.x.x.x.x.x.
Bass: F#1:16 | G#1:16 | A1:16 | B1:16
Keys: @F#m:4 @F#m:4 @F#m:4 @F#m:4 | @C#m/G#:4 @C#m/G#:4 @C#m/G#:4 @C#m/G#:4 | @A:4 @A:4 @A:4 @A:4 | @Bsus4:8 @B:8
Pad: @F#m:16 | @C#m:16 | @A:16 | @Bsus4:16
Voice: A4:4 A4:2 G#4:2 A4:4 C#5:4 | B4:4 G#4:2 E4:2 G#4:8 | C#5:4 C#5:2 B4:2 C#5:4 E5:4 | F#5:12 .:4
[Chorus 8 bars]
Kick: x...x...x...x...
Clap: ....x.......x... | % | % | ....x.......x.xx
Hat: x.X.x.X.x.X.x.X.
Crash: x............... | . | . | . | . | . | . | .
Bass: A1:2 A2:2 A1:2 A2:2 A1:2 A2:2 A1:2 A2:2 | B1:2 B2:2 B1:2 B2:2 B1:2 B2:2 B1:2 B2:2 | G#1:2 G#2:2 G#1:2 G#2:2 G#1:2 G#2:2 G#1:2 G#2:2 | C#2:2 C#3:2 C#2:2 C#3:2 B1:2 B2:2 G#1:2 G#2:2
Guitar: .:2 @A:2 .:2 @A:2 .:2 @A:2 .:2 @A:2 | .:2 @B:2 .:2 @B:2 .:2 @B:2 .:2 @B:2 | .:2 @G#m:2 .:2 @G#m:2 .:2 @G#m:2 .:2 @G#m:2 | .:2 @C#m:2 .:2 @C#m:2 .:2 @C#m:2 .:2 @C#m:2
Keys: @Amaj7:16 | @B:16 | @G#m7:16 | @C#m7:16
Pad: @A:16 | @B:16 | @G#m:16 | @C#m:16
Voice: E5!:6 C#5:2 E5:4 F#5:4 | D#5:6 B4:2 F#4:8 | B4:2 B4:2 D#5:4 C#5:2 B4:6 | G#4:4 B4:4 C#5:8 | E5!:6 C#5:2 E5:4 G#5:4 | F#5:6 D#5:2 B4:8 | B4:2 D#5:2 F#5:4 E5:2 D#5:6 | C#5:12 .:4
Harmony: C#5:16 | B4:16 | G#4:16 | G#4:16
[Bridge 8 bars]
Kick: . | . | . | . | x.......x....... | % | x...x...x...x... | x.x.x.x.xxxxxxxx
Clap: . | . | . | . | . | . | ....x.......x... | ....x...x.x.xxxx
Bass: F#1:16 | A1:16 | E2:16 | B1:16
Keys: @F#m9:16 | @Amaj7:16 | @Eadd9:16 | @Bsus4:16
Pad: @F#m:16 | @A:16 | @E:16 | @B:16
Voice: .:4 C#5:4 B4:4 A4:4 | G#4:6 A4:2 E4:8 | .:4 B4:4 C#5:4 E5:4 | D#5:4 C#5:4 B4:8 | .:4 C#5:4 E5:4 F#5:4 | G#5:6 E5:2 C#5:8 | E5:4 F#5:4 G#5:4 E5:4 | F#5:16
Harmony: . | . | . | . | A4:16 | C#5:16 | B4:16 | B4:16
[Outro 4 bars]
Hat: ..x...x...x...x. | % | . | .
Bass: E2:16 | A1:16 | E2:32 | .
Guitar: E4:2 B4:2 G#4:2 B4:2 E5:2 B4:2 G#4:4 | E4:2 A4:2 C#5:2 A4:2 E5:2 C#5:2 A4:4 | @E:32 | .
Pad: @E:16 | @A:16 | @E:32 | .
Voice: .:4 G#4:4 B4:8 | C#5:4 B4:4 A4:8 | G#4?:24 | .`
  }
} satisfies Pieces
