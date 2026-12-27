/* CHECK-IN // 03:00 — procedural Web Audio (rain, hum, shutter, key, paper, CCTV, heartbeat) */
(function () {
  'use strict';

  var ctx = null, muteGain = null, capGain = null, comp = null;
  var muted = false, streamer = false, ambienceOn = false;
  var nodes = {}; // ambience nodes
  var heartTimer = null, heartStop = false;
  var cctvNode = null, cctvGain = null;
  var flickTimer = null;

  function now() { return ctx ? ctx.currentTime : 0; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  function makeNoise(seconds, color) {
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      var last = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        if (color === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
        else d[i] = w;
      }
    }
    return buf;
  }

  function noiseSrc(seconds, color) {
    var s = ctx.createBufferSource();
    s.buffer = makeNoise(seconds, color);
    s.loop = true;
    return s;
  }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 5;
    comp.attack.value = 0.004; comp.release.value = 0.25;
    capGain = ctx.createGain(); capGain.gain.value = streamer ? 0.5 : 1.0;
    muteGain = ctx.createGain(); muteGain.gain.value = muted ? 0 : 1;
    muteGain.connect(capGain); capGain.connect(comp); comp.connect(ctx.destination);
    buildAmbience();
    startHeart();
  }

  function buildAmbience() {
    // rain: brown-ish noise low-passed
    var rain = noiseSrc(4, 'brown');
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.4;
    var rg = ctx.createGain(); rg.gain.value = 0.0;
    rain.connect(lp); lp.connect(rg); rg.connect(muteGain);
    rain.start();
    nodes.rainGain = rg;

    // rain hiss
    var hs = noiseSrc(3, 'white');
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.5;
    var hg = ctx.createGain(); hg.gain.value = 0.0;
    hs.connect(bp); bp.connect(hg); hg.connect(muteGain);
    hs.start();
    nodes.hissGain = hg;

    // rain swell LFO
    var lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    var lg = ctx.createGain(); lg.gain.value = 0.05;
    lfo.connect(lg); lg.connect(rg.gain); lfo.start();

    // fluorescent hum (60 / 120 Hz)
    var h1 = ctx.createOscillator(); h1.type = 'sine'; h1.frequency.value = 60;
    var g1 = ctx.createGain(); g1.gain.value = 0.012;
    h1.connect(g1); g1.connect(muteGain); h1.start();
    var h2 = ctx.createOscillator(); h2.type = 'triangle'; h2.frequency.value = 120;
    var g2 = ctx.createGain(); g2.gain.value = 0.005;
    h2.connect(g2); g2.connect(muteGain); h2.start();
    nodes.humGain = g1;

    // low dread drone
    var d1 = ctx.createOscillator(); d1.type = 'sine'; d1.frequency.value = 38;
    var dg1 = ctx.createGain(); dg1.gain.value = 0.03;
    d1.connect(dg1); dg1.connect(muteGain); d1.start();
    var d2 = ctx.createOscillator(); d2.type = 'sine'; d2.frequency.value = 53.5;
    var dg2 = ctx.createGain(); dg2.gain.value = 0.014;
    d2.connect(dg2); dg2.connect(muteGain); d2.start();
  }

  function startAmbience() {
    if (!ctx) return;
    ambienceOn = true;
    var t = now();
    nodes.rainGain.gain.cancelScheduledValues(t);
    nodes.rainGain.gain.setTargetAtTime(0.20, t, 1.2);
    nodes.hissGain.gain.setTargetAtTime(0.022, t, 1.2);
    scheduleFlicker();
  }

  function scheduleFlicker() {
    if (flickTimer) clearTimeout(flickTimer);
    flickTimer = setTimeout(function () {
      if (!ctx || !ambienceOn) return;
      // brief fluorescent buzz / crackle
      var t = now();
      var src = ctx.createBufferSource(); src.buffer = makeNoise(0.25, 'white');
      var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 2;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      src.connect(f); f.connect(g); g.connect(muteGain);
      src.start(t); src.stop(t + 0.25);
      nodes.humGain.gain.setTargetAtTime(0.004, t, 0.01);
      nodes.humGain.gain.setTargetAtTime(0.012, t + 0.14, 0.05);
      scheduleFlicker();
    }, rand(7000, 20000));
  }

  function heartbeatThump(t, vol) {
    var o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(64, t);
    o.frequency.exponentialRampToValueAtTime(36, t + 0.14);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(muteGain);
    o.start(t); o.stop(t + 0.24);
  }

  function startHeart() {
    heartStop = false;
    if (heartTimer) return;
    var tick = function () {
      if (heartStop || !ctx) return;
      var t = now() + 0.02;
      heartbeatThump(t, 0.085);
      heartbeatThump(t + 0.27, 0.06);
      heartTimer = setTimeout(tick, 1150);
    };
    heartTimer = setTimeout(tick, 600);
  }

  function stopHeart() {
    heartStop = true;
    if (heartTimer) { clearTimeout(heartTimer); heartTimer = null; }
  }

  function setMuted(m) {
    muted = !!m;
    if (muteGain && ctx) muteGain.gain.setTargetAtTime(muted ? 0 : 1, now(), 0.03);
  }
  function setStreamer(s) {
    streamer = !!s;
    if (capGain && ctx) capGain.gain.setTargetAtTime(streamer ? 0.5 : 1.0, now(), 0.03);
  }

  /* ---------- one-shots ---------- */
  function jingle() {
    if (!ctx) return;
    var t = now() + 0.01;
    var notes = [2349, 2637, 3136, 3520, 3951, 4186];
    for (var i = 0; i < 5; i++) {
      var f = notes[Math.floor(Math.random() * notes.length)];
      var o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      var g = ctx.createGain();
      var s = t + i * rand(0.04, 0.08);
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.05, s + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.12);
      o.connect(g); g.connect(muteGain);
      o.start(s); o.stop(s + 0.14);
    }
    // small metallic tick
    var n = ctx.createBufferSource(); n.buffer = makeNoise(0.08, 'white');
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000;
    var ng = ctx.createGain(); ng.gain.setValueAtTime(0.04, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    n.connect(hp); hp.connect(ng); ng.connect(muteGain);
    n.start(t); n.stop(t + 0.09);
  }

  function paper() {
    if (!ctx) return;
    var t = now() + 0.01;
    var n = ctx.createBufferSource(); n.buffer = makeNoise(0.4, 'white');
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.7;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.03, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    n.connect(bp); bp.connect(g); g.connect(muteGain);
    n.start(t); n.stop(t + 0.4);
  }

  function shutter() {
    if (!ctx) return;
    var t = now() + 0.01;
    // heavy thud
    var o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(95, t);
    o.frequency.exponentialRampToValueAtTime(30, t + 0.4);
    var og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.6, t + 0.015);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    o.connect(og); og.connect(muteGain);
    o.start(t); o.stop(t + 0.6);
    // steel crash (noise burst)
    for (var k = 0; k < 2; k++) {
      var tt = t + k * 0.11;
      var n = ctx.createBufferSource(); n.buffer = makeNoise(0.8, 'white');
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1600, tt); lp.frequency.exponentialRampToValueAtTime(320, tt + 0.4);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, tt);
      g.gain.exponentialRampToValueAtTime(k === 0 ? 0.45 : 0.28, tt + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, tt + (k === 0 ? 0.5 : 0.35));
      n.connect(lp); lp.connect(g); g.connect(muteGain);
      n.start(tt); n.stop(tt + 0.8);
    }
    // metallic ring
    var rn = ctx.createBufferSource(); rn.buffer = makeNoise(0.9, 'white');
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 880; bp.Q.value = 9;
    var rg = ctx.createGain();
    rg.gain.setValueAtTime(0.0001, t + 0.02);
    rg.gain.exponentialRampToValueAtTime(0.16, t + 0.04);
    rg.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
    rn.connect(bp); bp.connect(rg); rg.connect(muteGain);
    rn.start(t); rn.stop(t + 0.9);
  }

  function chime() {
    if (!ctx) return;
    var t = now() + 0.01;
    [523.25, 783.99].forEach(function (f, i) {
      var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      var g = ctx.createGain();
      var s = t + i * 0.11;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.045, s + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.35);
      o.connect(g); g.connect(muteGain);
      o.start(s); o.stop(s + 0.38);
    });
  }

  function warn() {
    if (!ctx) return;
    var t = now() + 0.01;
    [196, 207.7].forEach(function (f) {
      var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(lp); lp.connect(g); g.connect(muteGain);
      o.start(t); o.stop(t + 0.55);
    });
  }

  function stinger() {
    if (!ctx) return;
    var t = now() + 0.01;
    var level = streamer ? 0.32 : 1.0;
    var freqs = [110, 116.5, 164.8, 233.1, 246.9];
    freqs.forEach(function (f) {
      var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 1.1);
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1800, t); lp.frequency.exponentialRampToValueAtTime(200, t + 1.0);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.075 * level, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
      o.connect(lp); lp.connect(g); g.connect(muteGain);
      o.start(t); o.stop(t + 1.3);
    });
    var n = ctx.createBufferSource(); n.buffer = makeNoise(1.0, 'white');
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(0.14 * level, t + 0.01);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    n.connect(hp); hp.connect(ng); ng.connect(muteGain);
    n.start(t); n.stop(t + 1.0);
  }

  function cctvOn() {
    if (!ctx) return;
    if (cctvNode) return;
    var n = noiseSrc(2, 'white');
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1600;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3400; bp.Q.value = 0.4;
    cctvGain = ctx.createGain(); cctvGain.gain.value = 0.0001;
    n.connect(hp); hp.connect(bp); bp.connect(cctvGain); cctvGain.connect(muteGain);
    n.start();
    cctvGain.gain.setTargetAtTime(0.035, now(), 0.05);
    cctvNode = n;
  }
  function cctvOff() {
    if (!ctx || !cctvNode) return;
    var g = cctvGain, n = cctvNode;
    g.gain.setTargetAtTime(0.0001, now(), 0.05);
    cctvNode = null; cctvGain = null;
    setTimeout(function () { try { n.stop(); } catch (e) {} }, 400);
  }

  window.MotelAudio = {
    init: init,
    startAmbience: startAmbience,
    setMuted: setMuted,
    setStreamer: setStreamer,
    isAvailable: function () { return !!ctx; },
    sfx: { jingle: jingle, paper: paper, shutter: shutter, chime: chime, warn: warn, stinger: stinger, cctvOn: cctvOn, cctvOff: cctvOff }
  };
})();
