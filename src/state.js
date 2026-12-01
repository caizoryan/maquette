import { reactive } from './libs/chowk.js';

export function createState() {
  return {
    windowWidth: reactive(0),
    windowHeight: reactive(0),
    scrollPosition: reactive(0),
    resizeSignal: reactive(0),
  };
}
