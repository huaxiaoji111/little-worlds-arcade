/* STARCORE • original procedural sound design.
   No samples, music, requests or external dependencies. */
(() => {
  'use strict';

  let context = null, master = null, output = null, noiseBuffer = null;
  let enabled = true;
  const played = Object.create(null);
  const MIN_GAP = {
    shoot: .135, kill: .065, hit: .24, dash: .16, level: .35,
    select: .12, boss: .8, gameover: .8, pickup: .10, win: .8
  };

  function init() {
    if (!enabled) return false;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      if (!context || context.state === 'closed') {
        context = new AudioContext();
        master = context.createGain();
        master.gain.value = .44;
        output = context.createDynamicsCompressor();
        output.threshold.value = -18;
        output.knee.value = 18;
        output.ratio.value = 4;
        output.attack.value = .004;
        output.release.value = .17;
        master.connect(output);
        output.connect(context.destination);
        noiseBuffer = null;
        for (const name of Object.keys(played)) delete played[name];
      }
      if (context.state === 'suspended' || context.state === 'interrupted') {
        const pending = context.resume();
        if (pending && pending.catch) pending.catch(() => {});
      }
      return true;
    } catch (_) { return false; }
  }

  function toggle() {
    enabled = !enabled;
    try {
      if (enabled) init();
      if (context && master) {
        const t = context.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setTargetAtTime(enabled ? .44 : 0, t, .025);
      }
    } catch (_) {}
    return enabled;
  }

  // All gain ramps begin and end softly to avoid clicks.
  function tone(t, duration, from, to, volume, shape = 'sine', attack = .006) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = shape;
    osc.frequency.setValueAtTime(Math.max(10, from), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(10, to), t + duration);
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), t + Math.min(attack, duration * .3));
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + duration + .015);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }

  function noise(t, duration, freq, endFreq, volume, q = .7) {
    if (!noiseBuffer) {
      const length = Math.floor(context.sampleRate * .65);
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      const arr = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) arr[i] = Math.random() * 2 - 1;
    }
    const src = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    src.buffer = noiseBuffer;
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(45, endFreq), t + duration);
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(.012, duration * .25));
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
    src.stop(t + duration + .01);
    src.onended = () => { src.disconnect(); filter.disconnect(); gain.disconnect(); };
  }

  function play(name) {
    // Explicit init() on the first user gesture. Never create a context in a frame loop.
    if (!(name in MIN_GAP) || !enabled || !context || !master || context.state === 'closed') return;
    try {
      const t = context.currentTime + .004;
      if (played[name] != null && t - played[name] < MIN_GAP[name]) return;
      played[name] = t;
      switch (name) {
        case 'shoot':
          // A restrained, glassy laser pulse; repeated gunfire stays unobtrusive.
          tone(t, .08, 720, 275, .057, 'triangle', .004);
          tone(t, .045, 1370, 920, .024);
          break;
        case 'kill':
          tone(t, .10, 170, 67, .13, 'triangle');
          noise(t, .09, 1250, 280, .10, .9);
          tone(t + .018, .09, 930, 510, .034);
          break;
        case 'hit':
          tone(t, .25, 118, 44, .23, 'triangle', .004);
          noise(t, .18, 1600, 135, .22);
          tone(t + .018, .15, 213, 79, .075, 'sawtooth');
          break;
        case 'dash':
          noise(t, .27, 160, 3600, .19, .65);
          tone(t, .22, 87, 680, .14, 'triangle', .04);
          tone(t + .075, .16, 341, 950, .065, 'sine', .022);
          break;
        case 'pickup':
          tone(t, .085, 880, 1175, .047);
          tone(t + .045, .095, 1397, 1568, .045);
          break;
        case 'select':
          tone(t, .095, 520, 780, .10, 'triangle');
          tone(t + .045, .16, 1040, 1040, .055);
          break;
        case 'level':
          for (const [i, f] of [440, 554, 659, 880, 1108].entries()) {
            tone(t + i * .065, .23, f, f, .10, 'triangle');
            tone(t + i * .065, .21, f * 2, f * 2, .035);
          }
          tone(t, .48, 110, 220, .085);
          break;
        case 'boss':
          for (let i = 0; i < 3; i++) {
            tone(t + i * .28, .30, 97, 73, .21, 'triangle', .035);
            tone(t + i * .28, .25, 271, 190, .08, 'sawtooth', .025);
            noise(t + i * .28, .22, 280, 100, .11);
          }
          break;
        case 'gameover':
          tone(t, .58, 175, 50, .19, 'triangle', .025);
          for (const [i, f] of [523, 392, 311, 196].entries()) {
            tone(t + i * .125, .3, f, f * .94, .10, 'triangle', .014);
          }
          noise(t, .40, 1000, 120, .09, 1.25);
          break;
        case 'win':
          for (const [i, f] of [392, 494, 587, 784, 988, 1175].entries()) {
            tone(t + i * .08, .35, f, f, .11, 'triangle');
          }
          for (const f of [392, 494, 587, 784]) tone(t + .42, .85, f, f, .055, 'sine', .035);
          break;
      }
    } catch (_) { /* Game remains fully playable with WebAudio disabled. */ }
  }

  window.SFX = Object.freeze({ init, toggle, play, get enabled() { return enabled; } });
})();
