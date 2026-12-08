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
const OnePieceOverlay = lazy(() =>
  import('./one-piece/OnePiecePage').then(({ OnePieceOverlay }) => ({ default: OnePieceOverlay })),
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
  {
    id: 'one-piece',
    label: 'Grand Line',
    Overlay: OnePieceOverlay,
  },
]

export const DEFAULT_DIMENSION = 'castle'