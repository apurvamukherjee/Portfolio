import { isMuted, onMuted } from '../../../lib/sound';
import { useNotch } from './store';
import { trackAt } from './tracks';

export class PlaybackError extends Error {
  override name = 'PlaybackError';
}

// One audio element for the whole page, driven by the notch store so every player (notch, Music, lock screen) stays in sync.
const audio = new Audio();
audio.preload = 'none';

let loaded = -1;
let seeking = false;

function load(track: number) {
  if (loaded === track) return;
  loaded = track;
  audio.src = trackAt(track).preview;
}

function play() {
  load(useNotch.getState().track);
  useNotch.setState({ sound: 'loading' });
  audio.play().catch((err: unknown) => {
    // Skipping or pausing while a track loads cancels its play(); that is not a failure, and what replaced it
    // must keep going. A file that won't load is reported by the `error` event below.
    if (err instanceof DOMException && err.name === 'NotAllowedError') useNotch.setState({ playing: false, sound: 'failed' });
  });
}

audio.volume = 0.6;
audio.muted = isMuted();
onMuted(() => { audio.muted = isMuted(); });

audio.addEventListener('timeupdate', () => {
  if (!seeking) useNotch.getState().setPosition(audio.currentTime);
});
audio.addEventListener('ended', () => useNotch.getState().skip(1));
// Either can arrive just after a pause, when the store has already moved on.
audio.addEventListener('playing', () => { if (!audio.paused) useNotch.setState({ sound: 'on' }); });
audio.addEventListener('waiting', () => { if (!audio.paused) useNotch.setState({ sound: 'loading' }); });
audio.addEventListener('error', () => {
  const { title } = trackAt(loaded);
  // An element that errored only plays again after a fresh load, so the next press has to set the source again.
  loaded = -1;
  useNotch.setState({ playing: false, sound: 'failed' });
  throw new PlaybackError(`Could not play ${title}`, { cause: audio.error });
});

// Media keys, the lock screen and phone calls pause and resume the element without going through the store.
const follow = () => {
  if (audio.ended || useNotch.getState().playing !== audio.paused) return;
  useNotch.setState({ playing: !audio.paused, sound: 'off' });
};
audio.addEventListener('pause', follow);
audio.addEventListener('play', follow);

useNotch.subscribe((s, prev) => {
  if (s.track !== prev.track) {
    load(s.track);
    if (s.playing) play();
  }
  if (s.playing !== prev.playing) {
    if (s.playing) play();
    else audio.pause();
  }
  if (s.position !== prev.position && Math.abs(audio.currentTime - s.position) > 1) {
    seeking = true;
    audio.currentTime = s.position;
    seeking = false;
  }
});
