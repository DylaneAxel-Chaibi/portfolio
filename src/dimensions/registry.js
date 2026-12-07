import { lazy } from 'react'
import CameraDebug from './castle/components/CameraDebug'

const CastleScene = lazy(() =>
  import('./castle').then(({ CastleScene }) => ({ default: CastleScene })),
)
const AstroverseScene = lazy(() =>
  import('./astroverse').then(({ AstroverseScene }) => ({ default: AstroverseScene })),
)
const AstroverseOverlay = lazy(() =>
  import('./astroverse').then(({ AstroverseOverlay }) => ({ default: AstroverseOverlay })),
)

export const DIMENSIONS = [
  {
    id: 'castle',
    label: 'Infinite Castle',
    Scene: CastleScene,
    DebugOverlay: CameraDebug,
  },
  {
    id: 'astroverse',
    label: 'Astroverse',
    Scene: AstroverseScene,
    Overlay: AstroverseOverlay,
  },
]

export const DEFAULT_DIMENSION = 'castle'