import type { DeviceStep } from '../../types'
import { DEVICE_STEPS as de } from './de'
import { DEVICE_STEPS as de2 } from './de2'
import { DEVICE_STEPS as it } from './it'
import { DEVICE_STEPS as as } from './as'
import { DEVICE_STEPS_AS2 as as2 } from '../recipes-as2'
import { DEVICE_STEPS as gr } from './gr'
import { DEVICE_STEPS as us } from './us'
import { DEVICE_STEPS as es } from './es'
import { DEVICE_STEPS as es2 } from './es2'
import { DEVICE_STEPS as bf } from './bf'
import { DEVICE_STEPS as bfwe } from './bfwe'
import { EXTRA_DEVICE_STEPS } from '../extra'

/** Alle Geräte-Schritte: Rezept-ID → Schritte (de, it, as, gr, us, es = Abendessen; bf = Frühstück, bfwe = Wochenend-Frühstück; Backen & Desserts, BBQ, Tapas, Salate aus src/data/extra) */
export const DEVICE_STEPS: Record<string, DeviceStep[]> = { ...de, ...de2, ...it, ...as, ...as2, ...gr, ...us, ...es, ...es2, ...bf, ...bfwe, ...EXTRA_DEVICE_STEPS }
