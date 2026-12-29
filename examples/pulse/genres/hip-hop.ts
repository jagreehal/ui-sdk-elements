import type { Pieces } from "./types.ts"

export const HIP_HOP = {
  hiphop: {
    name: "Boom bap",
    score: `tempo 90
swing 28
kit dust
hall 0.9
song AAAB
track Kick: rock-kick level=88 reverb=0
track Snare: snare level=78
track Hat: hat
track Bass: upright-bass level=80 reverb=4
track Keys: keys level=58 pan=-15
track Horn: muted-trumpet level=44 echo=30 reverb=35 pan=25
track Vinyl: crackle level=40
track Scratch: scratch level=46
[A]
Kick: X..x...x..x.....
Snare: ....X.......X..o
Hat: x.x.x.x.x.xxx.x.
Bass: D2:3 D2 .:3 F2 . G2:2 . A2:2 C3 A2
Keys: @Dm9:7 . @G13:6
Vinyl: x.....x...x.....
[B]
Kick: X..x...x..x..x..
Snare: ....X.......X.oo
Hat: x.x.x.x.x.x.x...
Bass: Bb1:3 Bb1 .:3 D2 . A1:2 . C#2:2 E2 .
Keys: @Bbmaj9:7 . @A7#9:6
Horn: .:2 F5:2 E5 D5:3 .:2 C#5 E5 ~A4:4
Vinyl: ..x......x....x.
Scratch: .:12 x G4 . E4`
  },
  trap: {
    name: "Trap",
    score: `tempo 71
hall 2
kit crisp
song AABB
track Kick: sub-kick level=70 reverb=0
track Snap: 808-clap level=60 reverb=20
track Clap: clap level=66 reverb=20
track Hat: hat level=66
track Open hat: open-hat level=46
track Bass: sub-bass level=88 reverb=0
track Bells: music-box level=52 echo=35 reverb=50
track Choir: choir-oo level=44 reverb=60
[A]
Kick: X.....x...x.....
Clap: ........X.......
Hat: xxxxxxxxxxxxXXXX
Bass: C#2:5 . C#2:3 . ~E2:3 B1:3
Bells: C#6 . G#5 . E6 . D#6 . C#6 . . G#5 . . A5 .
Choir: @C#m:16
[B]
Kick: X..x......x..x..
Snap: ....o.......o...
Clap: ........X......o
Hat: x.xxx.xxXxxxxxxx
Open hat: ..............x.
Bass: A1:4 . A1:4 . ~G#1:6
Bells: C#6 . A5 . E6 . D#6 . C#6 . . G#5 . . B#5 .
Choir: @A:8 @G#7:8`
  },
  gfunk: {
    name: "G-funk",
    score: `tempo 94
swing 20
hall 1.4
song AABB
track Kick: kick level=86 reverb=0
track Snare: snare level=66
track Clap: clap level=58
track Hat: hat
track Whine: whine level=48 echo=30 reverb=30 pan=20
track Bass: synth-bass level=78 reverb=0
track Keys: keys level=55 pan=-20
track Guitar: muted-guitar level=48 pan=35
[A]
Kick: X......x..x.....
Snare: ....x.......x...
Clap: ....x.......x...
Hat: x.x.x.x.x.x.x.x.
Bass: D2:2 . D2 . F2 . D2 .:2 ~C2:2 . A1 C2 C#2
Keys: @Dm9:10 @Dm7:4
Guitar: ..x..x.x..x..x.x
Whine: .:4 A5:4 ~F5:2 ~G5:6
[B]
Kick: X..x...x..x.....
Snare: ....x.......x..o
Clap: ....x.......x...
Hat: x.x.x.xxx.x.x.x.
Bass: G1:2 . G1 . Bb1 . G1 .:2 ~A1:2 . A1 C#2 E2
Keys: @Gm9:8 @A7#9:6
Guitar: ..x..x.x..x..x.x
Whine: D6:3 . ~C6:2 ~Bb5:2 ~A5:6`
  },
  lofi: {
    name: "Lo-fi",
    score: `tempo 76
swing 30
kit dust
hall 1.3
song ABAB
track Kick: kick level=76 decay=70
track Snare: side-stick level=66 reverb=20
track Hat: hat level=52
track Bass: bass level=72
track Keys: keys level=60 reverb=25
track Guitar: nylon-guitar level=50 pan=25 echo=20
track Vinyl: crackle level=56
[A]
Kick: x......x.x......
Snare: ....x.......x...
Hat: x.x.x.x.x.x.x.x.
Bass: F2:6 . F2 Bb1:8
Keys: @Fmaj9:8 @Bbmaj7:8
Guitar: .:4 A4:2 C5:2 .:2 D5 C5 A4:4
Vinyl: x..x......x..x..
[B]
Kick: x......x.x...x..
Snare: ....x.......x...
Hat: x.x.x.xxx.x.x.x.
Bass: G1:6 . G1 C2:8
Keys: @Gm9:8 @C13:8
Guitar: .:2 Bb4:2 A4:2 G4:4 E4:4
Vinyl: ..x...x.x......x`
  },
  soul: {
    name: "Soul",
    score: `tempo 96
hall 1.6
song ABAC
track Kick: rock-kick level=80
track Snare: snare level=72
track Hat: hat
track Tambourine: tambourine level=48 pan=35
track Bass: bass level=80
track Guitar: clean-guitar level=52 pan=-35
track Organ: organ level=44 pan=20 reverb=25
track Horns: brass level=54 reverb=25
track Singer: soul-voice level=60 reverb=35
[A]
Kick: X.....x.x.......
Snare: ....X.......X...
Hat: x.x.x.x.x.x.x.x.
Tambourine: ....x.......x...
Bass: C2:3 C2 . E2 G2 A2 . C2:2 . E2 F2 F#2 G2
Guitar: .:4 @C6:2 .:6 @C6:2
Organ: @C:16
Singer: .:2 G4:2 A4:2 C5:5 . A4:2 ~G4:2
[B]
Kick: X.....x.x.......
Snare: ....X.......X..o
Hat: x.x.x.x.x.x.x.x.
Tambourine: ....x.......x...
Bass: A1:3 A1 . C2 E2 G2 . F2:2 . F2 G2 A2 B2
Guitar: .:4 @Am7:2 .:6 @F6:2
Organ: @Am:8 @F:8
Horns: .:10 @F6! . @F6!:2
Singer: E5:4 ~D5:2 C5:2 A4:5 . C5:2
[C]
Kick: X.....x.x.x.x...
Snare: ....X.......X.XX
Hat: x.x.x.x.x.x.x...
Tambourine: x.x.x.x.x.x.x.x.
Bass: D2:3 D2 . F2 A2 C3 . G2:2 . G2 F2 E2 D2
Guitar: .:4 @Dm7:2 .:6 @G7:2
Organ: @Dm7:8 @G7:8
Horns: @Dm9!:2 .:6 @G9! . @G9! . @G13!:3
Singer: D5:2 F5:3 ~E5 D5:2 C5:2 B4:2 ~C5:4`
  },
  gospel: {
    name: "Gospel",
    score: `tempo 66
meter 12/8
hall 2.8
song ABCD
track Kick: rock-kick level=74
track Snare: snare level=62 reverb=25
track Hat: hat
track Bass: bass level=76
track Piano: piano level=60
track Organ: organ level=52 reverb=35
track Choir: choir level=62 reverb=50
track Lead: soul-voice level=54 reverb=40
[A]
Kick: X.....................x.
Snare: ......x...........x.....
Hat: x.x.x.x.x.x.x.x.x.x.x.x.
Bass: Ab1:10 Ab1:2 C2:6 Eb2:6
Piano: @Ab:2 @Ab:2 @Ab:2 @Ab:2 @Ab:2 @Ab:2 @Ab7/C:2 @Ab7/C:2 @Ab7/C:2 @Ab7/C:2 @Ab7/C:2 @Ab7/C:2
Organ: @Ab:12 @Ab7:12
Choir: C4+Eb4+Ab4:12 C4+Eb4+Gb4:12
[B]
Kick: X.....................x.
Snare: ......x...........x.....
Hat: x.x.x.x.x.x.x.x.x.x.x.x.
Bass: Db2:12 D2:12
Piano: @Db6:2 @Db6:2 @Db6:2 @Db6:2 @Db6:2 @Db6:2 @Ddim7:2 @Ddim7:2 @Ddim7:2 @Ddim7:2 @Ddim7:2 @Ddim7:2
Organ: @Db6:12 @Ddim7:12
Choir: Db4+F4+Ab4:12 D4+F4+B4:12
Lead: .:4 Ab4:2 Bb4:2 Db5:4 ~F5:8 Eb5:4
[C]
Kick: X.....................x.
Snare: ......x...........x.....
Hat: x.x.x.x.x.x.x.x.x.x.x.x.
Bass: Eb2:12 F2:12
Piano: @Ab/Eb:2 @Ab/Eb:2 @Ab/Eb:2 @Ab/Eb:2 @Ab/Eb:2 @Ab/Eb:2 @F7b9:2 @F7b9:2 @F7b9:2 @F7b9:2 @F7b9:2 @F7b9:2
Organ: @Ab:12 @F7:12
Choir: C4+Eb4+Ab4:12 C4+Eb4+A4:12
Lead: C5:6 ~Eb5:6 C5:4 ~A4:8
[D]
Kick: X.................x.x.x.
Snare: ......x...........x..xxx
Hat: x.x.x.x.x.x.x.x.x.x.....
Bass: Bb1:12 Eb2:6 Db2:3 C2:3
Piano: @Bbm7:2 @Bbm7:2 @Bbm7:2 @Bbm7:2 @Bbm7:2 @Bbm7:2 @Eb7sus4:6 @Eb7:6
Organ: @Bbm7:12 @Eb7sus4:6 @Eb9:6
Choir: Db4+F4+Ab4:12 Db4+Ab4+Bb4:6 Db4+G4+Bb4:6
Lead: Bb4:4 Db5:4 F5:4 ~Eb5:12`
  }
} satisfies Pieces
