import { dom } from '../../libs/dom.js';
import { withClasses } from '../primitives/classes.js';

function clock(seconds) {
  const whole = Math.floor(seconds || 0);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

// Custom-styled HLS/MP4 video player ported from Modeletto. Lazy-loads hls.js from esm.sh
// on first Play for browsers without native HLS support.
export function Video({ label = 'Video', src, poster, ratio = '16 / 9', className } = {}) {
  let started = false;
  let playing = false;
  let muted = false;
  let volume = 1;
  let length = 0;
  let hlsInstance = null;

  const video = dom('video', {
    poster,
    'aria-label': label,
    playsInline: true,
  });

  const startIcon = dom('img.ds-video-icon', {
    src: './assets/player/play.svg',
    alt: '',
  });
  const startBtn = dom('button.ds-button.ds-video-start', { type: 'button' }, startIcon, 'Play');

  const playIcon = dom('img.ds-video-icon', { src: './assets/player/play.svg', alt: '' });
  const playBtn = dom('button', { type: 'button', 'aria-label': 'Play' }, playIcon);

  const timeline = dom('input.ds-video-timeline', {
    type: 'range',
    min: '0',
    max: '0',
    step: '0.1',
    value: '0',
    'aria-label': 'Position',
    style: '--filled: 0%',
  });

  const timeEl = dom('span.ds-video-time', '0:00 / 0:00');

  const muteIcon = dom('img.ds-video-icon', { src: './assets/player/sound.svg', alt: '' });
  const muteBtn = dom('button', { type: 'button', 'aria-label': 'Mute' }, muteIcon);

  const volumeInput = dom('input.ds-video-timeline.ds-video-volume', {
    type: 'range',
    min: '0',
    max: '1',
    step: '0.05',
    value: '1',
    'aria-label': 'Volume',
    style: '--filled: 100%',
  });

  const fullIcon = dom('img.ds-video-icon', { src: './assets/player/fullscreen.svg', alt: '' });
  const fullBtn = dom('button', { type: 'button', 'aria-label': 'Full screen' }, fullIcon);

  const controls = dom(
    'div.ds-video-controls',
    { hidden: true },
    playBtn,
    timeline,
    timeEl,
    muteBtn,
    volumeInput,
    fullBtn,
  );

  const frame = withClasses(
    dom('figure.ds-media.ds-video', { style: `aspect-ratio: ${ratio}` }, video, startBtn, controls),
    className,
  );

  function syncPlayState() {
    playIcon.src = `./assets/player/${playing ? 'pause' : 'play'}.svg`;
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    controls.classList.toggle('ds-video-controls--playing', playing);
  }

  function syncAudio() {
    video.muted = muted;
    video.volume = volume;
    const effective = muted ? 0 : volume;
    muteIcon.src = `./assets/player/${effective === 0 ? 'muted' : 'sound'}.svg`;
    muteBtn.setAttribute('aria-label', muted ? 'Sound on' : 'Mute');
    volumeInput.value = String(effective);
    volumeInput.style.setProperty('--filled', `${effective * 100}%`);
  }

  function syncTime() {
    const t = video.currentTime || 0;
    timeline.max = String(length || 0);
    timeline.value = String(t);
    timeline.style.setProperty('--filled', `${length ? (t / length) * 100 : 0}%`);
    timeEl.textContent = `${clock(t)} / ${clock(length)}`;
  }

  function attachStream() {
    if (!src) return;
    if (!src.endsWith('.m3u8') || video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      void video.play();
      return;
    }
    void import('https://esm.sh/hls.js@1.7.4').then(({ default: Hls }) => {
      if (!frame.isConnected) return;
      hlsInstance = new Hls();
      hlsInstance.loadSource(src);
      hlsInstance.attachMedia(video);
      hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => { void video.play(); });
    });
  }

  function toggle() {
    if (!started) {
      started = true;
      startBtn.hidden = true;
      controls.hidden = false;
      attachStream();
    } else if (video.paused) {
      void video.play();
    } else {
      video.pause();
    }
  }

  video.addEventListener('click', toggle);
  startBtn.addEventListener('click', toggle);
  playBtn.addEventListener('click', toggle);
  video.addEventListener('play', () => { playing = true; syncPlayState(); });
  video.addEventListener('pause', () => { playing = false; syncPlayState(); });
  video.addEventListener('timeupdate', syncTime);
  video.addEventListener('loadedmetadata', () => { length = video.duration || 0; syncTime(); });

  timeline.addEventListener('input', () => {
    video.currentTime = Number(timeline.value);
    syncTime();
  });

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    syncAudio();
  });

  volumeInput.addEventListener('input', () => {
    volume = Number(volumeInput.value);
    muted = false;
    syncAudio();
  });

  fullBtn.addEventListener('click', () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frame.requestFullscreen?.();
  });

  document.addEventListener('fullscreenchange', () => {
    const isFull = document.fullscreenElement === frame;
    frame.classList.toggle('ds-video--full', isFull);
    fullIcon.src = `./assets/player/${isFull ? 'leave-fullscreen' : 'fullscreen'}.svg`;
    fullBtn.setAttribute('aria-label', isFull ? 'Leave full screen' : 'Full screen');
  });

  return frame;
}

export default Video;
