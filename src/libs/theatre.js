// esm.sh exposes Theatre's CommonJS bundle as a default export.
// Theatre Core provides animation playback on the landing page.
import core from 'https://esm.sh/@theatre/core@0.7.2';
export const { getProject, types, val, onChange, createRafDriver } = core;
