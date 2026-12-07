import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { useAppStore } from '../state/useAppStore';

export function PostFX() {
  const isWarping = useAppStore((s) => s.isWarping);
  const gl = useThree((s) => s.gl);
  const isConstrained = gl.getPixelRatio() <= 1.25;
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const canvas = gl.domElement;
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);

    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [gl]);

  if (contextLost || !gl.getContextAttributes()) return null;

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        enabled={!isConstrained}
        intensity={isWarping ? 1.2 : 0.8}
        luminanceThreshold={0.82}
        luminanceSmoothing={0.35}
      />
      <Vignette eskil={false} offset={0.22} darkness={0.62} />
    </EffectComposer>
  );
}