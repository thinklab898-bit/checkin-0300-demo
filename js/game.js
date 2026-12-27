/* CHECK-IN // 03:00 — main game logic */
(function () {
  'use strict';

  var D = window.GAME_DATA;
  var A = window.MotelAudio;
  function $(id) { return document.getElementById(id); }

  var LS = { streamer: 'ci.streamer', sound: 'ci.sound', cleared: 'ci.cleared', best: 'ci.best' };

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }

  var S = {
    streamer: lsGet(LS.streamer) === '1',
    muted: lsGet(LS.sound) === '0',
    state: 'title',
    guestIndex: 0,
    mistakes: 0,
    results: [],
    overlay: null,
    sub: null,
    subTimer: null,
    timers: [],
    hintTimer: null,
    hintCursor: 0,
    lastAct: 0,
    warnGuest: null,
    warnDone: true,
    overGuest: null,
    overMode: 'caught',
    lastEnd: null
  };

  var HOT = ['hs-crt', 'hs-ledger', 'hs-key', 'hs-shutter'];
  var PRELOAD = [
    'guest1_trench_anomaly', 'guest2_woman_normal', 'guest3_delivery_anomaly',
    'guest4_elder_normal', 'guest5_hoodie_anomaly', 'guest6_late_twist',
    'base_empty', 'shutter_down', 'cctv_empty', 'cctv_anomaly_hall', 'jumpscare_caught'
  ];

  /* All in-game copy is English-native; strings are stored as plain text. */
  function T(o) { return o == null ? '' : String(o); }

  /* ---------- timers ---------- */
  function setTimer(fn, ms) {
    var id = setTimeout(function () {
      for (var k = 0; k < S.timers.length; k++) {
        if (S.timers[k] === id) { S.timers.splice(k, 1); break; }
      }
      fn();
    }, ms);
    S.timers.push(id);
    return id;
  }
  function clearTimers() {
    for (var k = 0; k < S.timers.length; k++) clearTimeout(S.timers[k]);
    S.timers = [];
    if (S.subTimer) { clearTimeout(S.subTimer); S.subTimer = null; }
  }

  /* ---------- helpers ---------- */
  function sync() {
    document.body.dataset.state = S.state;
    document.body.dataset.overlay = S.overlay || 'none';
    document.body.dataset.guest = String(S.guestIndex + 1);
    document.body.dataset.streamer = S.streamer ? 'on' : 'off';
  }
  function canAct() { return S.state === 'playing' && !S.overlay; }

  function setScene(name) {
    var img = $('scene');
    var url = 'assets/scenes/' + name + '.webp';
    if (img.getAttribute('src') !== url) img.setAttribute('src', url);
    img.dataset.scene = name;
    var amb = $('ambient');
    if (amb) amb.style.backgroundImage = 'url("' + url + '")';
  }

  function updateHud() {
    if (S.state === 'title') return;
    if (S.state === 'ending') {
      $('hud-time').textContent = '06:00';
      $('hud-count').textContent = D.totalGuests + ' / ' + D.totalGuests;
      return;
    }
    var g = D.guests[S.guestIndex];
    if (!g) return;
    $('hud-time').textContent = g.time;
    $('hud-count').textContent = T(D.ui.counter) + ' ' + (S.guestIndex + 1) + ' / ' + D.totalGuests;
  }

  function speak(textObj, holdMs) {
    S.sub = textObj;
    var el = $('subtitle');
    el.textContent = T(textObj);
    el.classList.add('show');
    if (S.subTimer) clearTimeout(S.subTimer);
    S.subTimer = setTimeout(function () { hideSub(); }, holdMs || 3000);
  }
  function hideSub() {
    $('subtitle').classList.remove('show');
    S.sub = null;
    if (S.subTimer) { clearTimeout(S.subTimer); S.subTimer = null; }
  }

  /* ---------- hint pulse ---------- */
  function pulseEl(el) {
    if (!el) return;
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
    setTimeout(function () { el.classList.remove('pulse'); }, 1600);
  }
  function stopHintTimer() {
    if (S.hintTimer) { clearInterval(S.hintTimer); S.hintTimer = null; }
  }
  function scheduleHint() {
    stopHintTimer();
    if (S.state !== 'playing') return;
    S.hintTimer = setInterval(function () {
      if (S.state !== 'playing' || S.overlay) return;
      if (Date.now() - S.lastAct < 4500) return;
      pulseEl($(HOT[S.hintCursor % HOT.length]));
      S.hintCursor++;
    }, 2400);
  }

  /* ---------- title / start ---------- */
  function closeAllOverlays() {
    var all = document.querySelectorAll('.overlay.open');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('open');
    $('warnOverlay').innerHTML = '';
    $('gameoverOverlay').innerHTML = '';
    $('endingOverlay').innerHTML = '';
  }

  function showTitle() {
    clearTimers(); stopHintTimer();
    if (A) A.sfx.cctvOff();
    document.body.classList.remove('scare', 'scare-soft', 'dawn', 'thud');
    closeAllOverlays();
    S.state = 'title'; S.overlay = null; S.mistakes = 0; S.results = [];
    S.guestIndex = 0; S.lastEnd = null; S.warnDone = true;
    hideSub();
    setScene('guest1_trench_anomaly');
    $('scene').classList.remove('enter');
    $('scene').classList.add('kenburns');
    $('fade').classList.remove('on');
    $('fadeTime').textContent = '';
    $('shutterFx').classList.remove('show', 'drop');
    sync();
  }

  function startGame() {
    clearTimers(); stopHintTimer();
    if (A) A.sfx.cctvOff();
    document.body.classList.remove('scare', 'scare-soft', 'dawn', 'thud');
    closeAllOverlays();
    S.mistakes = 0; S.results = []; S.guestIndex = 0; S.overlay = null;
    S.lastEnd = null; S.warnDone = true; S.sub = null;
    $('scene').classList.remove('kenburns');
    $('shutterFx').classList.remove('show', 'drop');
    if (A) { A.init(); A.setStreamer(S.streamer); A.setMuted(S.muted); A.startAmbience(); }
    S.state = 'transit';
    hideSub();
    updateHud();
    sync();
    $('fadeTime').textContent = '';
    $('fade').classList.add('on');
    setTimer(function () { beginGuest(0); }, 450);
  }

  function beginGuest(i) {
    S.guestIndex = i; S.state = 'playing'; S.overlay = null;
    S.hintCursor = 0; S.lastAct = Date.now();
    var g = D.guests[i];
    $('shutterFx').classList.remove('show', 'drop');
    document.body.classList.remove('dawn');
    setScene(g.scene);
    var img = $('scene');
    img.classList.remove('enter');
    void img.offsetWidth;
    img.classList.add('enter');
    $('fade').classList.remove('on');
    $('fadeTime').textContent = '';
    updateHud();
    sync();
    scheduleHint();
    setTimer(function () {
      if (S.state === 'playing' && S.guestIndex === i) speak(g.line, 3600);
    }, 700);
  }

  function nextGuest(i) {
    S.state = 'transit'; hideSub(); stopHintTimer(); sync();
    $('fadeTime').textContent = D.guests[i].time;
    $('fade').classList.add('on');
    setTimer(function () { beginGuest(i); }, 540);
  }

  /* ---------- overlays: ledger & cctv ---------- */
  function openOverlay(name) {
    if (!canAct()) return;
    S.lastAct = Date.now();
    S.overlay = name;
    sync();
    if (name === 'ledger') {
      buildLedger();
      $('ledgerOverlay').classList.add('open');
      if (A) A.sfx.paper();
    } else if (name === 'cctv') {
      buildCctv();
      $('cctvOverlay').classList.add('open');
      if (A) A.sfx.cctvOn();
    }
  }

  function closeOverlay() {
    if (!S.overlay) return;
    var o = S.overlay;
    if (o === 'cctv' && A) A.sfx.cctvOff();
    var el = $(o + 'Overlay');
    if (el) el.classList.remove('open');
    S.overlay = null;
    S.lastAct = Date.now();
    sync();
  }

  function buildLedger() {
    var L = D.ledger, i = S.guestIndex;
    var rows = '';
    for (var k = 0; k < 5; k++) {
      var g = D.guests[k];
      var cur = (S.state === 'playing' && k === i);
      var res = S.results[k];
      var stamp = '';
      if (res) stamp = '<span class="stamp ' + (res.block ? 'block' : 'pass') + '">' + T(res.block ? L.stampBlock : L.stampPass) + '</span>';
      rows += '<tr data-row="' + k + '" class="' + (cur ? 'current' : '') + '">' +
        '<td class="t-time">' + g.time + '</td>' +
        '<td class="t-name">' + T(g.name) + (cur ? '<span class="now-tag">' + T(L.now) + '</span>' : '') + '</td>' +
        '<td class="t-room">204</td>' +
        '<td class="t-look">' + T(g.look) + '</td>' +
        '<td class="t-res">' + stamp + '</td>' +
        '</tr>';
    }
    var endCur = (S.state === 'playing' && i === 5);
    var html = '<button class="ov-close" type="button" data-act="close-ledger" aria-label="' + T(D.ui.close) + '">✕</button>' +
      '<div class="paper-left">' +
        '<div class="paper-date">' + T(L.title) + '</div>' +
        '<div class="paper-vacant">' + T(L.vacant) + '</div>' +
        '<div class="rules-title">' + T(L.rulesTitle) + '</div>' +
        '<ul class="rules">' + L.rules.map(function (r) { return '<li>' + T(r) + '</li>'; }).join('') + '</ul>' +
      '</div>' +
      '<div class="paper-right">' +
        '<table class="ledger-table">' +
          '<thead><tr><th>' + T(L.th.time) + '</th><th>' + T(L.th.name) + '</th><th>' + T(L.th.room) + '</th><th>' + T(L.th.look) + '</th><th>' + T(L.th.result) + '</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
        '<div class="ledger-end' + (endCur ? ' current' : '') + '">' + T(L.endNote) + (endCur ? ' <span class="now-tag">' + T(L.now) + '</span>' : '') + '</div>' +
      '</div>';
    $('ledgerPaper').innerHTML = html;
  }

  function buildCctv() {
    var g = D.guests[S.guestIndex];
    if (!g) return;
    var name = g.cctv === 'anomaly' ? 'cctv_anomaly_hall' : 'cctv_empty';
    var img = $('cctvImg');
    img.setAttribute('src', 'assets/scenes/' + name + '.webp');
    img.setAttribute('alt', T(D.cctv.feedAria));
    $('cctvCam').textContent = T(D.cctv.cam);
    $('cctvAgo').textContent = T(D.cctv.ago);
  }

  /* ---------- evidence crop builder ---------- */
  function evidenceHtml(g) {
    return (g.evidence || []).map(function (e) {
      if (e.src) {
        return '<figure class="ev-card"><img src="' + e.src + '" alt=""><figcaption class="ev-tag">' + T(e.tag) + '</figcaption></figure>';
      }
      if (e.ledgerRow !== undefined) {
        var r = D.guests[e.ledgerRow];
        return '<figure class="ev-card ev-ledger"><div class="ev-paper">' +
          '<div class="ev-p-row"><b>' + r.time + '</b> · ' + T(r.name) + ' · 204</div>' +
          '<div class="ev-p-look">' + T(r.look) + '</div>' +
          '</div><figcaption class="ev-tag">' + T(e.tag) + '</figcaption></figure>';
      }
      if (e.ledgerEnd) {
        return '<figure class="ev-card ev-ledger"><div class="ev-paper">' +
          '<div class="ev-p-row">' + T(D.ledger.endNote) + '</div>' +
          '</div><figcaption class="ev-tag">' + T(e.tag) + '</figcaption></figure>';
      }
      return '';
    }).join('');
  }

  /* ---------- decisions ---------- */
  function decide(action) {
    if (!canAct()) return;
    var i = S.guestIndex, g = D.guests[i];
    S.state = 'resolving';
    S.lastAct = Date.now();
    hideSub();
    stopHintTimer();
    sync();

    var correct = (action === 'key') === (g.kind === 'normal');

    if (action === 'key') {
      if (A) A.sfx.jingle();
      pulseEl($('hs-key'));
    } else {
      if (A) A.sfx.shutter();
      dropShutter();
    }

    if (correct) {
      S.results[i] = { action: action, correct: true, block: action === 'shutter' };
      setTimer(function () { if (A) A.sfx.chime(); }, 260);
      setTimer(function () { speak(g.react, 2500); }, action === 'shutter' ? 950 : 480);
      var hold = action === 'shutter' ? 3300 : 2900;
      setTimer(function () {
        if (i >= D.totalGuests - 1) ending();
        else nextGuest(i + 1);
      }, hold);
      return;
    }

    if (action === 'key') {
      // anomaly let in -> immediate caught ending
      caught(g);
    } else {
      // normal guest shuttered -> mistake
      S.mistakes++;
      S.results[i] = { action: 'shutter', correct: false, block: true };
      if (S.mistakes < 2) {
        setTimer(function () { showWarn(g); }, 950);
      } else {
        setTimer(function () { showGameOver(g, 'wrong'); }, 1100);
      }
    }
  }

  function dropShutter() {
    var fx = $('shutterFx');
    fx.setAttribute('src', 'assets/scenes/shutter_down.webp');
    fx.classList.remove('show', 'drop');
    void fx.offsetWidth;
    fx.classList.add('show');
    void fx.offsetWidth;
    fx.classList.add('drop');
    document.body.classList.remove('thud');
    void document.body.offsetWidth;
    document.body.classList.add('thud');
    setTimer(function () { document.body.classList.remove('thud'); }, 340);
    setTimer(function () {
      setScene('shutter_down');
      fx.classList.remove('show', 'drop');
    }, 340);
  }

  function caught(g) {
    S.state = 'scare';
    S.overlay = null;
    sync();
    hideSub();
    setScene('jumpscare_caught');
    var img = $('scene');
    img.classList.remove('enter');
    void img.offsetWidth;
    img.classList.add('enter');
    document.body.classList.remove('scare', 'scare-soft', 'thud');
    void document.body.offsetWidth;
    document.body.classList.add(S.streamer ? 'scare-soft' : 'scare');
    if (A) A.sfx.stinger();
    setTimer(function () {
      document.body.classList.remove('scare', 'scare-soft');
    }, S.streamer ? 950 : 1600);
    setTimer(function () { showGameOver(g, 'caught'); }, S.streamer ? 520 : 1050);
  }

  /* ---------- warning (first wrong shutter) ---------- */
  function showWarn(g) {
    S.warnGuest = g; S.warnDone = false;
    S.state = 'warn'; S.overlay = 'warn';
    sync();
    buildWarn();
    $('warnOverlay').classList.add('open');
    if (A) A.sfx.warn();
    setTimer(function () { continueWarn(); }, 7000);
  }
  function buildWarn() {
    var g = S.warnGuest;
    if (!g) return;
    $('warnOverlay').innerHTML = '<div class="result-card">' +
      '<div class="result-kicker">' + T(D.warn.kicker) + '</div>' +
      '<h2 class="result-title">' + T(D.warn.title) + '</h2>' +
      '<p class="result-sub">' + T(D.warn.second) + '</p>' +
      '<div class="ev-row">' + evidenceHtml(g) + '</div>' +
      '<p class="result-reason">' + T(g.reason) + '</p>' +
      '<div class="result-actions"><button class="ghost-btn" type="button" data-act="continue">' + T(D.warn.continue) + '</button></div>' +
      '</div>';
  }
  function continueWarn() {
    if (S.warnDone || S.overlay !== 'warn') return;
    S.warnDone = true;
    $('warnOverlay').classList.remove('open');
    $('warnOverlay').innerHTML = '';
    S.overlay = null;
    var i = S.guestIndex;
    if (i >= D.totalGuests - 1) ending();
    else nextGuest(i + 1);
  }

  /* ---------- game over ---------- */
  function showGameOver(g, mode) {
    S.overGuest = g; S.overMode = mode;
    S.state = 'gameover'; S.overlay = 'gameover';
    hideSub();
    sync();
    buildGameOver();
    $('gameoverOverlay').classList.add('open');
  }
  function buildGameOver() {
    var g = S.overGuest;
    if (!g) return;
    var sub = S.overMode === 'caught' ? T(D.over.caughtSub) : T(D.over.wrongSub);
    $('gameoverOverlay').innerHTML = '<div class="result-card">' +
      '<div class="result-kicker">' + D.over.kicker + '</div>' +
      '<h2 class="result-title">' + T(g.title) + '</h2>' +
      '<p class="result-sub">' + sub + '</p>' +
      '<div class="ev-row">' + evidenceHtml(g) + '</div>' +
      '<p class="result-reason">' + T(g.reason) + '</p>' +
      '<div class="result-actions">' +
        '<button class="ghost-btn" type="button" data-act="retry">' + T(D.over.retry) + '</button>' +
        '<button class="text-btn" type="button" data-act="title">' + T(D.over.toTitle) + '</button>' +
      '</div>' +
      '</div>';
  }

  /* ---------- ending ---------- */
  function ending() {
    S.state = 'ending'; S.overlay = 'ending';
    hideSub(); stopHintTimer();
    setScene('base_empty');
    document.body.classList.add('dawn');
    if (A) A.sfx.chime();
    var cleared = (parseInt(lsGet(LS.cleared) || '0', 10) || 0) + 1;
    lsSet(LS.cleared, String(cleared));
    var bestStored = lsGet(LS.best);
    var best = bestStored === null ? S.mistakes : Math.min(parseInt(bestStored, 10) || 0, S.mistakes);
    lsSet(LS.best, String(best));
    S.lastEnd = { mistakes: S.mistakes, cleared: cleared, best: best };
    updateHud();
    sync();
    buildEnding();
    $('endingOverlay').classList.add('open');
  }
  function buildEnding() {
    var st = S.lastEnd;
    if (!st) return;
    var bestTxt = st.best === 0 ? T(D.ending.bestVal)
      : st.best + (st.best === 1 ? ' MISTAKE' : ' MISTAKES');
    $('endingOverlay').innerHTML = '<div class="result-card">' +
      '<div class="result-eyebrow">' + D.ending.eyebrow + '</div>' +
      '<h2 class="result-title">' + T(D.ending.title) + '</h2>' +
      '<p class="result-sub">' + T(D.ending.line) + '</p>' +
      '<div class="end-stats">' +
        '<div class="end-stat"><span class="k">' + T(D.ending.mistakes) + '</span><span class="v">' + st.mistakes + '</span></div>' +
        '<div class="end-stat"><span class="k">' + T(D.ending.guests) + '</span><span class="v">' + D.totalGuests + ' / ' + D.totalGuests + '</span></div>' +
        '<div class="end-stat"><span class="k">' + T(D.ending.survived) + '</span><span class="v">' + st.cleared + '</span></div>' +
        '<div class="end-stat"><span class="k">' + T(D.ending.best) + '</span><span class="v">' + bestTxt + '</span></div>' +
      '</div>' +
      '<div class="result-actions">' +
        '<button class="ghost-btn" type="button" data-act="again">' + T(D.ending.again) + '</button>' +
        '<button class="text-btn" type="button" data-act="title">' + T(D.ending.toTitle) + '</button>' +
      '</div>' +
      '</div>';
  }

  /* ---------- static UI text ---------- */
  function applyUi() {
    $('hook').textContent = T(D.ui.hook);
    $('btn-start').textContent = T(D.ui.start);
    $('stLbl').textContent = T(D.ui.streamer);
    $('stState').textContent = S.streamer ? T(D.ui.streamerOn) : T(D.ui.streamerOff);
    $('btn-streamer').classList.toggle('on', S.streamer);
    $('btn-streamer').setAttribute('aria-pressed', String(S.streamer));
    $('btn-sound').textContent = S.muted ? '♪ OFF' : '♪ ON';
    $('btn-sound').setAttribute('aria-pressed', String(!S.muted));
    $('rotateHint').textContent = T(D.ui.rotateHint);
    $('hs-guest').setAttribute('aria-label', T(D.ui.guestAria));
    $('hs-crt').setAttribute('aria-label', T(D.ui.crtAria));
    $('hs-ledger').setAttribute('aria-label', T(D.ui.ledgerAria));
    $('hs-key').setAttribute('aria-label', T(D.ui.keyAria));
    $('hs-shutter').setAttribute('aria-label', T(D.ui.shutterAria));
    updateHud();
    if (S.sub) $('subtitle').textContent = T(S.sub);
    if (S.overlay === 'ledger') buildLedger();
    if (S.overlay === 'cctv') buildCctv();
    if (S.overlay === 'warn') buildWarn();
    if (S.overlay === 'gameover') buildGameOver();
    if (S.overlay === 'ending') buildEnding();
  }

  /* ---------- events ---------- */
  function bind() {
    $('btn-start').addEventListener('click', startGame);
    $('btn-streamer').addEventListener('click', function () {
      S.streamer = !S.streamer;
      lsSet(LS.streamer, S.streamer ? '1' : '0');
      if (A) A.setStreamer(S.streamer);
      sync();
      applyUi();
    });
    $('btn-sound').addEventListener('click', function () {
      S.muted = !S.muted;
      lsSet(LS.sound, S.muted ? '0' : '1');
      if (A) A.setMuted(S.muted);
      applyUi();
    });

    $('hs-crt').addEventListener('click', function () { openOverlay('cctv'); });
    $('hs-ledger').addEventListener('click', function () { openOverlay('ledger'); });
    $('hs-key').addEventListener('click', function () { decide('key'); });
    $('hs-shutter').addEventListener('click', function () { decide('shutter'); });
    $('hs-guest').addEventListener('click', function () {
      if (!canAct()) return;
      S.lastAct = Date.now();
      var g = D.guests[S.guestIndex];
      if (g) speak(g.line, 3200);
    });

    var allHot = ['hs-crt', 'hs-ledger', 'hs-key', 'hs-shutter', 'hs-guest'];
    allHot.forEach(function (id) {
      $(id).addEventListener('pointerdown', function () { S.lastAct = Date.now(); });
    });

    $('ledgerOverlay').addEventListener('click', function (e) { if (e.target === $('ledgerOverlay')) closeOverlay(); });
    $('cctvOverlay').addEventListener('click', function (e) { if (e.target === $('cctvOverlay')) closeOverlay(); });

    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'retry' || act === 'again') startGame();
      else if (act === 'title') showTitle();
      else if (act === 'continue') continueWarn();
      else if (act === 'close-ledger' || act === 'close-cctv') closeOverlay();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && (S.overlay === 'ledger' || S.overlay === 'cctv')) closeOverlay();
    });
  }

  function preload() {
    PRELOAD.forEach(function (n) { var im = new Image(); im.src = 'assets/scenes/' + n + '.webp'; });
    D.guests.forEach(function (g) {
      (g.evidence || []).forEach(function (e) { if (e.src) { var im = new Image(); im.src = e.src; } });
    });
  }

  function init() {
    bind();
    preload();
    applyUi();
    showTitle();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
