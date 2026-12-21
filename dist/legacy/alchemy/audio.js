/* Midnight Elixirs — original, procedural cozy magic sound design. */
(function () {
  "use strict";

  var Audio = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master = null, noise = null;
  var isEnabled = true, sequence = 0, active = 0;
  var last = Object.create(null);
  var STORE_KEY = "midnight-elixirs-sound-v1";
  try { isEnabled = window.localStorage.getItem(STORE_KEY) !== "off"; } catch (_) {}
  var limits = {
    add: 43, undo: 60, brew: 120, serve: 145, error: 110,
    freeze: 450, upgrade: 350, win: 550, lose: 550, arrive: 180, select: 65
  };

  function volume() {
    if (!ctx || !master) return;
    var now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(isEnabled ? 0.36 : 0, now, 0.025);
  }

  function init() {
    if (!Audio || !isEnabled) return false;
    try {
      if (!ctx) {
        ctx = new Audio();
        master = ctx.createGain();
        master.gain.value = 0.36;
        // Gentle limiting for quick consecutive ingredient clicks.
        if (ctx.createDynamicsCompressor) {
          var compressor = ctx.createDynamicsCompressor();
          compressor.threshold.value = -16;
          compressor.knee.value = 14;
          compressor.ratio.value = 3;
          compressor.attack.value = 0.006;
          compressor.release.value = 0.18;
          master.connect(compressor);
          compressor.connect(ctx.destination);
        } else {
          master.connect(ctx.destination);
        }
      }
      if (ctx.state === "suspended") {
        var resume = ctx.resume();
        if (resume && resume.catch) resume.catch(function () {});
      }
      volume();
      return true;
    } catch (_) { return false; }
  }

  function toggle() {
    isEnabled = !isEnabled;
    try { window.localStorage.setItem(STORE_KEY, isEnabled ? "on" : "off"); } catch (_) {}
    if (isEnabled) {
      init();
      if (ctx) play("select");
    } else {
      volume();
    }
    return isEnabled;
  }

  function hz(note) { return 440 * Math.pow(2, (note - 69) / 12); }

  function tone(at, freq, duration, level, shape, glideTo, attack) {
    if (!ctx || !master || active > 64) return;
    var osc = ctx.createOscillator(), amp = ctx.createGain();
    attack = attack || 0.008;
    shape = shape || "sine";
    osc.type = shape;
    osc.frequency.setValueAtTime(freq, at);
    if (glideTo && glideTo > 0) {
      osc.frequency.exponentialRampToValueAtTime(glideTo, at + duration * 0.86);
    }
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), at + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(amp);
    amp.connect(master);
    active += 1;
    osc.onended = function () {
      active = Math.max(0, active - 1);
      try { osc.disconnect(); amp.disconnect(); } catch (_) {}
    };
    osc.start(at);
    osc.stop(at + duration + 0.016);
  }

  function pluck(at, note, level, duration) {
    var f = hz(note);
    duration = duration || 0.24;
    tone(at, f, duration, level, "sine");
    tone(at, f * 2.01, duration * 0.48, level * 0.25, "sine", f * 2.09);
    tone(at, f * 3.02, duration * 0.25, level * 0.075, "sine");
  }

  function chord(at, notes, level, spacing, duration) {
    for (var i = 0; i < notes.length; i++) {
      pluck(at + i * spacing, notes[i], level * (1 - i * 0.06), duration);
    }
  }

  function bubble(at, start, finish, life, level) {
    tone(at, start, life, level, "sine", finish, 0.013);
    tone(at + 0.009, finish * 1.17, life * 0.65, level * 0.32, "sine", finish * 0.85, 0.009);
  }

  function swish(at, length, level, from, to) {
    if (!ctx.createBuffer || !ctx.createBufferSource || !ctx.createBiquadFilter || active > 58) return;
    if (!noise) {
      var n = Math.max(1, Math.floor(ctx.sampleRate * 0.75));
      noise = ctx.createBuffer(1, n, ctx.sampleRate);
      var samples = noise.getChannelData(0), prior = 0;
      for (var i = 0; i < n; i++) {
        prior = (prior * 0.58 + (Math.random() * 2 - 1) * 0.42);
        samples[i] = prior;
      }
    }
    var source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = noise;
    filter.type = "bandpass";
    filter.Q.value = 0.95;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + Math.min(0.05, length * 0.30));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    active += 1;
    source.onended = function () {
      active = Math.max(0, active - 1);
      try { source.disconnect(); filter.disconnect(); gain.disconnect(); } catch (_) {}
    };
    source.start(at);
    source.stop(at + length + 0.012);
  }

  var effects = {
    add: function (t) {
      // A tiny crystal-cup tap, cycling through warm sixths.
      var notes = [72, 76, 79, 81, 74, 77, 79];
      pluck(t, notes[(sequence++) % notes.length], 0.102, 0.145);
    },
    undo: function (t) {
      tone(t, 525, 0.13, 0.08, "sine", 280);
      tone(t + 0.015, 190, 0.09, 0.024, "triangle", 140);
    },
    brew: function (t) {
      swish(t, 0.38, 0.047, 420, 1600);
      bubble(t, 185, 370, 0.14, 0.095);
      bubble(t + 0.07, 245, 520, 0.15, 0.082);
      bubble(t + 0.145, 180, 450, 0.13, 0.06);
      bubble(t + 0.23, 375, 810, 0.125, 0.065);
    },
    serve: function (t) {
      tone(t, hz(60), 0.46, 0.067, "sine");
      chord(t + 0.025, [72, 76, 79, 84], 0.115, 0.067, 0.42);
      swish(t + 0.04, 0.29, 0.024, 1000, 2800);
    },
    error: function (t) {
      // Soft descending "oops"; not piercing or punitive.
      tone(t, 340, 0.16, 0.085, "triangle", 232);
      tone(t + 0.065, 207, 0.21, 0.065, "sine", 165, 0.012);
    },
    freeze: function (t) {
      swish(t, 0.52, 0.05, 3600, 720);
      chord(t, [74, 81, 86, 90, 93, 86], 0.058, 0.075, 0.48);
      tone(t, hz(50), 0.57, 0.035, "sine", hz(55), 0.07);
    },
    upgrade: function (t) {
      tone(t, hz(53), 0.50, 0.047, "sine", null, 0.025);
      chord(t, [65, 69, 72, 77, 81], 0.099, 0.085, 0.46);
      pluck(t + 0.43, 84, 0.08, 0.64);
    },
    win: function (t) {
      tone(t, hz(48), 0.83, 0.065, "sine", null, 0.025);
      tone(t + 0.42, hz(53), 0.60, 0.07, "sine", null, 0.025);
      chord(t, [72, 76, 79, 84, 81, 84, 88, 91], 0.105, 0.10, 0.57);
      pluck(t + 0.76, 84, 0.073, 0.64);
    },
    lose: function (t) {
      tone(t, hz(50), 0.66, 0.055, "sine", null, 0.024);
      chord(t, [69, 65, 62, 57], 0.085, 0.135, 0.53);
    },
    arrive: function (t) {
      pluck(t, 81, 0.045, 0.26);
      pluck(t + 0.075, 86, 0.052, 0.36);
    },
    select: function (t) {
      pluck(t, 79, 0.076, 0.18);
      tone(t + 0.03, 1050, 0.09, 0.020, "sine", 1220);
    }
  };

  function play(name) {
    if (!isEnabled || !ctx || !master || !effects[name]) return false;
    if (ctx.state === "suspended") {
      var resume = ctx.resume();
      if (resume && resume.catch) resume.catch(function () {});
    }
    if (ctx.state === "closed") return false;
    var nowMs = typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
    if (last[name] != null && nowMs - last[name] < (limits[name] || 50)) return false;
    last[name] = nowMs;
    try { effects[name](ctx.currentTime + 0.006); return true; } catch (_) { return false; }
  }

  window.SFX = {
    init: init,
    toggle: toggle,
    get enabled() { return isEnabled; },
    play: play
  };
})();
