import { beam } from './beam'
import { burst } from './burst'
import { facets } from './facets'
import { peaks } from './peaks'
import { relay } from './relay'
import type { Motif } from './types'
import { vault } from './vault'
import { web } from './web'

export const MOTIFS = { web, vault, facets, beam, relay, burst, peaks } as const satisfies Record<string, Motif>

export type MotifId = keyof typeof MOTIFS
