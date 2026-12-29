import type { Pieces } from "./types.ts"

export const CARIBBEAN = {
  reggae: {
    name: "Reggae",
    score: `tempo 76
swing 14
hall 1.4
echo 0.75 48
song ABAC
track Kick: rock-kick level=80
track Rim: side-stick level=66 echo=20
track Hat: hat
track Tom: timbale level=52 echo=30
track Bass: bass level=90 reverb=0
track Skank: muted-guitar level=62 pan=-25 reverb=15
track Organ: organ level=48 pan=25 decay=60
track Melody: harmonica level=46 echo=40 reverb=25
[A]
Kick: ........X.......
Rim: ........X.......
Hat: x.x.x.x.x.x.x.x.
Bass: A1:3 A1 C2:2 E2:3 . D2:2 C2:2 A1:2
Skank: .:4 @Am!:2 .:6 @Am!:2
Organ: .:4 @Am @Am . @Am .:4 @Am @Am . @Am
[B]
Kick: ........X.......
Rim: ........X.....x.
Hat: x.x.x.xxx.x.x.x.
Bass: D2:3 D2 F2:2 A2:3 . G2:2 F2:2 D2:2
Skank: .:4 @Dm!:2 .:6 @Dm!:2
Organ: .:4 @Dm @Dm . @Dm .:4 @Dm @Dm . @Dm
Melody: A5:3 G5 F5:2 D5:6 E5:2 F5:2
[C]
Kick: ........X.......
Rim: ........X.......
Hat: x.x.x.x.x.x.x...
Tom: ............X.xx
Bass: G1:3 G1 B1:2 D2:3 . E2:2 G#1:2 B1:2
Skank: .:4 @G!:2 .:6 @Em!:2
Organ: .:4 @G @G . @G .:4 @Em @Em . @Em
Melody: D5:4 B4:4 ~E5:8`
  },
  dub: {
    name: "Dub",
    score: `tempo 70
swing 12
kit dust
hall 3
echo 0.75 68
song ABAC
track Kick: rock-kick level=84
track Snare: snare level=66 echo=55 reverb=30
track Hat: hat
track Bass: sub-bass level=88 reverb=0
track Skank: organ level=56 echo=60 decay=50 pan=-15
track Melodica: harmonica level=46 echo=60 reverb=40 pan=20
track Siren: siren level=24 echo=70
[A]
Kick: ........X.......
Snare: ........X.......
Hat: x.x.x.x.x.x.x.x.
Bass: E1:3 E1 G1:2 B1:3 . A1:2 G1:2 E1:2
Skank: .:4 @Em!:2 .:10
Melodica: .:8 B4:2 D5:2 E5:4
[B]
Kick: x.......X.......
Snare: ........X.....x.
Hat: ..x...x...x...x.
Bass: E1:3 E1 G1:2 B1:3 . D2:2 B1:2 A1:2
Skank: .:4 @Em!:2 .:6 @Em:2
Siren: .:12 C5:4
[C]
Kick: ........X.......
Snare: ..x.....X..x....
Bass: A1:4 .:4 G1:4 .:4
Skank: .:4 @Am!:2 .:10
Melodica: G5:2 E5:6 ~D5:8`
  },
  ska: {
    name: "Ska",
    score: `tempo 138
hall 1.1
song AABB
track Kick: rock-kick level=74
track Snare: snare level=70
track Hat: hat
track Bass: upright-bass level=82
track Skank: clean-guitar level=60 decay=50 pan=-30
track Piano: honky-tonk level=44 pan=25
track Trumpet: trumpet level=52 reverb=20 pan=-10
track Sax: tenor-sax level=50 reverb=20 pan=10
track Trombone: trombone level=52 reverb=20
[A]
Kick: ....x.......x...
Snare: ....x.......x...
Hat: ..x...x...x...x.
Bass: Bb1:4 D2:4 F2:4 G2:4
Skank: .:2 @Bb!:2 .:2 @Bb!:2 .:2 @Bb!:2 .:2 @Bb!:2
Piano: .:2 @Bb .:3 @Bb .:3 @Bb .:3 @Bb .
Trumpet: F5:2 F5 . D5:2 F5:4 G5:2 F5:4
Sax: D5:2 D5 . Bb4:2 D5:4 Eb5:2 D5:4
Trombone: Bb3:2 Bb3 . F3:2 Bb3:4 C4:2 Bb3:4
[B]
Kick: ....x.......x...
Snare: ....x.......x.xx
Hat: ..x...x...x...x.
Bass: Eb2:4 G2:4 F2:4 A2:4
Skank: .:2 @Eb!:2 .:2 @Eb!:2 .:2 @F7!:2 .:2 @F7!:2
Piano: .:2 @Eb .:3 @Eb .:3 @F7 .:3 @F7 .
Trumpet: G5!:4 .:2 Bb5!:4 A5:2 G5:2 F5:2
Sax: Eb5!:4 .:2 G5!:4 F5:2 Eb5:2 C5:2`
  },
  calypso: {
    name: "Calypso and soca",
    score: `tempo 122
hall 1.4
song ABAC
track Kick: rock-kick level=78
track Snare: side-stick level=58
track Shaker: maracas level=60
track Cowbell: cowbell level=42 pan=30
track Conga: conga level=54 pan=-30
track Bass: bass level=78
track Pan: steel-drum level=66 reverb=25
track Pan two: steel-drum level=50 pan=-25 reverb=25
track Brass: brass level=46 reverb=20
[A]
Kick: X...X...X...X...
Snare: ...x..x....x..x.
Shaker: xxxxxxxxxxxxxxxx
Conga: ..xx..x...xx..x.
Bass: C2:3 G2:3 C3:2 .:2 G2:3 E2:3
Pan: E5:3 G5:3 C6:2 .:2 B5:2 A5:2 G5:2
Pan two: C4+E4:3 C4+E4:3 C4+E4:2 .:2 C4+E4:3 C4+E4:3
[B]
Kick: X...X...X...X...
Snare: ...x..x....x..x.
Shaker: xxxxxxxxxxxxxxxx
Cowbell: x.x.xx.xx.x.xx.x
Bass: F2:3 C3:3 F2:2 G2:3 D3:3 G2:2
Pan: A5:3 F5:3 A5:2 G5:3 D5:3 F5:2
Pan two: C4+F4+A4:3 C4+F4+A4:3 C4+F4+A4:2 B3+D4+G4:3 B3+D4+G4:3 B3+D4+G4:2
Brass: .:14 G5!:2
[C]
Kick: X...X...X...X...
Snare: ...x..x....x..xx
Shaker: xxxxxxxxxxxxxxxx
Conga: ..xx..x...xxxxxx
Bass: G2:3 D3:3 G2:2 C2:3 G2:3 C3:2
Pan: D5:2 F5:2 B5:2 D6:2 C6:6 .:2
Pan two: B3+D4+G4:3 B3+D4+G4:3 B3+D4+G4:2 C4+E4:3 C4+E4:3 C4+E4:2
Brass: G5!:2 . F5!:2 . D5!:2 C5+E5!:4`
  }
} satisfies Pieces
