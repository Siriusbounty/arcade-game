// Synthesised sound: every effect is an oscillator or a filtered noise burst made
// in WebAudio, so the game ships no audio files and never touches the network.
// The context is created lazily on the first user gesture (browser autoplay rules)
// and stays silent in screenshot / simulation modes, which never call ensure().
export function createAudio() {
  let context = null;
  let master = null;
  let padNodes = null;
  let muted = false;

  /** Build the context on first use; returns false when audio is unavailable. */
  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextClass) return false;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(context.destination);
    return true;
  }

  function tone({ frequency, endFrequency, duration, type, volume, when = 0 }) {
    if (!context || !master) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function noise({ duration, volume, frequency }) {
    if (!context || !master) return;
    const start = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  /** A soft two-voice pad under everything, started once per game. */
  function startPad() {
    if (!context || !master || padNodes) return;
    const gain = context.createGain();
    gain.gain.value = 0.05;
    gain.connect(master);
    const voices = [110, 164.81, 220].map((frequency) => {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      osc.detune.value = (Math.random() - 0.5) * 8;
      osc.connect(gain);
      osc.start();
      return osc;
    });
    padNodes = { gain, voices };
  }

  return {
    ensure,
    startPad,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      tone({ frequency: 880, endFrequency: 320, duration: 0.09, type: 'square', volume: 0.08 });
    },
    kill() {
      noise({ duration: 0.16, volume: 0.22, frequency: 1400 });
      tone({ frequency: 320, endFrequency: 90, duration: 0.18, type: 'triangle', volume: 0.16 });
    },
    graze() {
      tone({ frequency: 1560, endFrequency: 2100, duration: 0.07, type: 'sine', volume: 0.07 });
    },
    pickup() {
      tone({ frequency: 660, duration: 0.09, type: 'sine', volume: 0.14 });
      tone({ frequency: 990, duration: 0.12, type: 'sine', volume: 0.14, when: 0.07 });
    },
    hurt() {
      noise({ duration: 0.3, volume: 0.3, frequency: 700 });
      tone({ frequency: 160, endFrequency: 55, duration: 0.35, type: 'sawtooth', volume: 0.2 });
    },
    treeHit() {
      tone({ frequency: 220, endFrequency: 110, duration: 0.25, type: 'triangle', volume: 0.18 });
    },
    waveHorn() {
      tone({ frequency: 392, duration: 0.14, type: 'triangle', volume: 0.16 });
      tone({ frequency: 523.25, duration: 0.2, type: 'triangle', volume: 0.16, when: 0.12 });
    },
    waveClear() {
      [523.25, 659.25, 783.99].forEach((frequency, i) => {
        tone({ frequency, duration: 0.16, type: 'triangle', volume: 0.14, when: i * 0.09 });
      });
    },
    gameOver() {
      [392, 311.13, 233.08, 155.56].forEach((frequency, i) => {
        tone({ frequency, duration: 0.4, type: 'triangle', volume: 0.16, when: i * 0.22 });
      });
    },
  };
}
