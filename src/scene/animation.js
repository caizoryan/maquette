import { createRafDriver } from '../libs/theatre.js';
import { valuesToPose } from './pose.js';
import { poseTransitionState } from './theatre-data.js';
import { loadSceneClip, transientSceneClip } from './theatre-project.js';

export const loadAnimation = loadSceneClip;
export const sampleAnimation = (clip, progress) => clip.sample(progress);

// Theatre owns curves/playback; the scene supplies ticks and owns the WebGL render scheduler.
export function createAnimationController({ applyPose }) {
  const driver = createRafDriver({ name: 'Maquette scene' });
  let playback = null;
  let currentPose = null;
  let serial = 0;
  let pendingStart = false;
  let completion = null;

  function show(pose) {
    currentPose = structuredClone(pose);
    applyPose(structuredClone(pose));
  }
  function stop() {
    serial++;
    playback?.sheet.sequence.pause();
    playback = null;
    pendingStart = false;
    completion = null;
  }
  function play(clip, onComplete) {
    stop();
    const token = serial;
    playback = clip;
    clip.sheet.sequence.position = 0;
    show(valuesToPose(clip.object.value));
    completion = onComplete;
    if (clip.sheet.project.isReady) pendingStart = true;
    else clip.sheet.project.ready.then(() => { if (token === serial) pendingStart = true; });
  }
  function update(now) {
    driver.tick(now);
    if (playback && pendingStart) {
      // Seed the driver's clock before starting, including after long idle gaps.
      // Newly generated Theatre projects must also be ready before sequence.play().
      pendingStart = false;
      const clip = playback;
      const token = serial;
      clip.sheet.sequence.play({ rafDriver: driver }).then((completed) => {
        if (!completed || token !== serial) return;
        show(valuesToPose(clip.object.value));
        const done = completion;
        playback = null;
        completion = null;
        done?.();
      });
    }
    if (playback) show(valuesToPose(playback.object.value));
    return playback !== null;
  }
  function seek(clip, progress) {
    stop();
    clip.sheet.sequence.pause();
    show(clip.sample(progress));
  }
  function transitionTo(to, duration, onComplete, from = currentPose || to) {
    play(transientSceneClip(poseTransitionState(from, to, Math.max(1, Number(duration) || 1))), onComplete);
  }
  return {
    update, play, seek, transitionTo, stop,
    setCurrentPose: (pose) => { currentPose = structuredClone(pose); },
    get currentPose() { return structuredClone(currentPose); },
    get running() { return playback !== null; },
  };
}
