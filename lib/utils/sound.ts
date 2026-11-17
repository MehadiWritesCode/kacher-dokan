let ctx: AudioContext | null = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
    }
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    // Audio is optional
  }
}

export function playChime() {
  const audio = ctx;
  if (!audio || audio.state !== "running") return;

  const now = audio.currentTime;
  [880, 1174.66].forEach((freq, i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const start = now + i * 0.18;

    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);

    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.45);
  });
}
