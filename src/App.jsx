import { lazy, Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { DEFAULT_DIMENSION, DIMENSIONS } from './dimensions/registry'

const EarthLaunchScene = lazy(() =>
  import('./dimensions/astroverse/scene/EarthLaunchScene').then((module) => ({
    default: module.EarthLaunchScene,
  })),
)

export default function App() {
  const getHashDimension = () =>
    typeof window !== 'undefined'
      ? window.location.hash.replace(/^#/, '')
      : DEFAULT_DIMENSION
  const initialDimension = DIMENSIONS.some(({ id }) => id === getHashDimension())
    ? getHashDimension()
    : DEFAULT_DIMENSION
  const [currentDimension, setCurrentDimension] = useState(initialDimension)
  const [isLaunching, setIsLaunching] = useState(false)
  const [constrainedRenderProfile] = useState(() => {
    const coarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches
    const smallViewport = typeof window !== 'undefined' && window.innerWidth <= 720
    const coreCount =
      typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 0 : 0
    return coarsePointer || smallViewport || (coreCount > 0 && coreCount <= 4)
  })
  const dimension = DIMENSIONS.find(({ id }) => id === currentDimension) ?? DIMENSIONS[0]
  const Scene = isLaunching ? EarthLaunchScene : dimension.Scene
  const Overlay = dimension.Overlay

  useEffect(() => {
    const onHashChange = () => {
      const id = getHashDimension()
      if (DIMENSIONS.some((item) => item.id === id)) {
        setIsLaunching(false)
        setCurrentDimension(id)
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const enterDimension = (id) => {
    setIsLaunching(false)
    setCurrentDimension(id)
    window.location.hash = id
  }

  return (
    <div className="fixed inset-0">
      {Scene && (
        <Canvas
          shadows={!constrainedRenderProfile}
          dpr={[1, constrainedRenderProfile ? 1.25 : 1.5]}
          camera={{ fov: 75, near: 0.05, far: 500 }}
        >
          <Suspense fallback={null}>
            <Scene
              key={isLaunching ? 'earth-launch' : currentDimension}
              autoLaunch={isLaunching}
              onProjectsPortalEnter={() => setIsLaunching(true)}
              onSkillsPortalEnter={() => enterDimension('one-piece')}
              onArrive={() => enterDimension('astroverse')}
            />
          </Suspense>
        </Canvas>
      )}

      {!isLaunching && Overlay && (
        <Suspense fallback={null}>
          <Overlay onExit={() => enterDimension(DEFAULT_DIMENSION)} />
        </Suspense>
      )}
      {!isLaunching &&
        !constrainedRenderProfile &&
        dimension.DebugOverlay && <dimension.DebugOverlay />}
    </div>
  )
}