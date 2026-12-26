import { beam } from './beam'
import { boughs } from './boughs'
import { burst } from './burst'
import { echo } from './echo'
import { facets } from './facets'
import { giant } from './giant'
import { kindling } from './kindling'
import { peaks } from './peaks'
import { relay } from './relay'
import { road } from './road'
import type { Motif } from './types'
import { vault } from './vault'
import { web } from './web'

export const MOTIFS = { web, vault, facets, beam, relay, burst, peaks, giant, echo, boughs, road, kindling } as const satisfies Record<string, Motif>

export type MotifId = keyof typeof MOTIFS
