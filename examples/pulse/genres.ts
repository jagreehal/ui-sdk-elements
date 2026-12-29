import { ELECTRONIC } from "./genres/electronic.ts"
import { HIP_HOP } from "./genres/hip-hop.ts"
import { ROCK } from "./genres/rock.ts"
import { ROOTS } from "./genres/roots.ts"
import { JAZZ } from "./genres/jazz.ts"
import { CLASSICAL } from "./genres/classical.ts"
import { CARIBBEAN } from "./genres/caribbean.ts"
import { LATIN } from "./genres/latin.ts"
import { WORLD } from "./genres/world.ts"
import type { Pieces } from "./genres/types.ts"

export const GENRES = {
  ...ELECTRONIC,
  ...HIP_HOP,
  ...ROCK,
  ...ROOTS,
  ...JAZZ,
  ...CLASSICAL,
  ...CARIBBEAN,
  ...LATIN,
  ...WORLD
}

export type GenreId = keyof typeof GENRES
export const isGenre = (id: string): id is GenreId => Object.hasOwn(GENRES, id)

const FAMILIES: { label: string; pieces: Pieces }[] = [
  { label: "Electronic", pieces: ELECTRONIC },
  { label: "Hip-hop and R&B", pieces: HIP_HOP },
  { label: "Rock and metal", pieces: ROCK },
  { label: "Songs and roots", pieces: ROOTS },
  { label: "Jazz", pieces: JAZZ },
  { label: "Classical and stage", pieces: CLASSICAL },
  { label: "Caribbean", pieces: CARIBBEAN },
  { label: "Latin", pieces: LATIN },
  { label: "World", pieces: WORLD }
]

/** The genres by family, for the picker. */
export const GENRE_GROUPS = FAMILIES.map(({ label, pieces }) => ({
  label,
  items: Object.entries(pieces).map(([value, { name }]) => ({ value, label: name }))
}))
