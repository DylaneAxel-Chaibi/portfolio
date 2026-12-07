import { soundEngine } from './soundEngine';
import { useAudioStore } from '../state/useAudioStore';

export function bindAudioLifecycle(): () => void {
  let wasPlayingBeforeHide = false;

  const suspend = () => {
    const { playing } = useAudioStore.getState();
    if (playing) {
      wasPlayingBeforeHide = true;
    }
    soundEngine.suspendAll();
  };

  const resume = () => {
    const { enabled } = useAudioStore.getState();
    if (!enabled) return;
    if (wasPlayingBeforeHide) {
      wasPlayingBeforeHide = false;
      soundEngine.resumeAll();
    }
  };

  const onVisibilityChange = () => {
    if (document.hidden) suspend();
    else resume();
  };

  const onGestureUnlock = () => {
    soundEngine.unlock();
  };

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', suspend);
  window.addEventListener('blur', suspend);
  window.addEventListener('focus', resume);

  ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, onGestureUnlock, { passive: true });
  });

  return () => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pagehide', suspend);
    window.removeEventListener('blur', suspend);
    window.removeEventListener('focus', resume);
    ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
      window.removeEventListener(evt, onGestureUnlock);
    });
  };
}