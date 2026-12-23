let sharedContext: AudioContext | null = null;

const getContext = (AudioContextClass: typeof AudioContext): AudioContext => {
  if (!sharedContext || sharedContext.state === "closed") {
    sharedContext = new AudioContextClass();
  }
  return sharedContext;
};

/**
 * Plays a short two-note alert with the Web Audio API. Browsers may block audio
 * until the user has interacted with the page; failures are intentionally silent.
 */
export function playNotificationTone(): void {
  try {
    const AudioContextClass = window.AudioContext
      ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const context = getContext(AudioContextClass);
    const play = () => {
      const start = context.currentTime;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
      gain.connect(context.destination);

      const oscillator = context.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(880, start);
      oscillator.frequency.setValueAtTime(1174.66, start + 0.16);
      oscillator.connect(gain);
      oscillator.start(start);
      oscillator.stop(start + 0.5);
    };

    if (context.state === "suspended") {
      // A user gesture (toggling the sound) lets the browser resume playback.
      void context.resume().then(play).catch(() => undefined);
    } else {
      play();
    }
  } catch {
    // Autoplay restrictions or unsupported audio: no alert, no user-facing error.
  }
}
