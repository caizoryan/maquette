import { dom } from '../../libs/dom.js';
import { createScene } from '../../scene/scene.js';
import { createDirector } from '../../scene/director.js';
import { createInteraction } from '../../scene/interaction.js';
import { choreography } from './choreography.js';

export const three = {
  id: 'three',
  position: 2.5,
  render(state, slot) {
    // Fixed to the window, so its slot takes no room in the page.
    const host = dom('div#model-canvas.model-canvas', { 'aria-hidden': 'true' });
    slot.appendChild(host);
    const scene = createScene({ state, host });
    const interaction = createInteraction({ offsets: scene.offsets });
    scene.setInteractionUpdater((desiredPose, now) => interaction.update(desiredPose, {
      pointer: state.pointerPosition.value(),
      width: state.windowWidth.value(),
      height: state.windowHeight.value(),
      now,
    }));
    const director = createDirector({ state, scene, manifest: choreography });
    const disposeScene = scene.dispose;
    scene.director = director;
    scene.interaction = interaction;
    scene.dispose = () => {
      director.dispose();
      disposeScene();
    };
    return { controller: scene };
  },
};

export default three;
