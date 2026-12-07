import { useEffect } from 'react';
import { bindAudioLifecycle } from './lifecycle';
import { soundEngine } from './soundEngine';
import { useAudioStore } from '../state/useAudioStore';

export function useMountSoundLifecycle() {
  useEffect(() => {
    return bindAudioLifecycle();
  }, []);
}

export function useSoundEngine() {
  const enabled = useAudioStore((s) => s.enabled);
  const playing = useAudioStore((s) => s.playing);

  return {
    enabled,
    playing,
    toggle: () => soundEngine.toggle(),
    stopBgm: () => soundEngine.stopBgm(),
    playClick: (pitch?: number) => soundEngine.playClick(pitch),
    playWarp: (duration?: number) => soundEngine.playWarp(duration),
    playQuizTone: (ok: boolean) => soundEngine.playQuizTone(ok),
  };
}