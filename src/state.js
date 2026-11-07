import { reactive } from './libs/chowk.js';

export function createState() {
  return {
    windowWidth: reactive(0),
    windowHeight: reactive(0),
    mouseX: reactive(0),
    mouseY: reactive(0),
    pointerPosition: reactive({ x: 0, y: 0 }),
    scrollPosition: reactive(0),
    resizeSignal: reactive(0),
    landingIntroStarted: reactive(false),
    sceneRequest: reactive(null),
    sceneStatus: reactive({ status: 'loading', animationId: null }),
    sceneRequestedPose: reactive(null),
    sceneActiveState: reactive(null),
    componentPositions: reactive({}),
  };
}
