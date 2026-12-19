(function () {
  'use strict';

  // Wedding date/time: Sunday, 17 January 2027, 11:30 AM IST
  var WEDDING = new Date('2027-01-17T11:30:00+05:30').getTime();

  var $ = function (id) { return document.getElementById(id); };
  var body = document.body;
  var cover = $('cover');
  var audio = $('bgm');
  var musicBtn = $('musicBtn');
  var musicLabel = $('musicLabel');

  /* ---------- Music ---------- */
  function setPlaying(on) {
    musicBtn.classList.toggle('playing', on);
    musicLabel.textContent = on ? 'Pause' : 'Play Song';
  }
  function playMusic() {
    audio.volume = 0.7;
    var p = audio.play();
    if (p && p.then) {
      p.then(function () { setPlaying(true); }).catch(function () { setPlaying(false); });
    } else { setPlaying(true); }
  }
  musicBtn.addEventListener('click', function () {
    if (audio.paused) { playMusic(); } else { audio.pause(); setPlaying(false); }
  });
  // Pause when the tab is hidden, resume if it was playing
  var wasPlaying = false;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { wasPlaying = !audio.paused; audio.pause(); }
    else if (wasPlaying) { audio.play().catch(function () {}); }
  });

  /* ---------- Auto Scroll ---------- */
  var autoScrollId = null;
  var autoScrollTimer = null;
  var autoScrollActive = false;
  var SCROLL_SPEED = 120; // pixels per second

  function stopAutoScroll() {
    if (autoScrollTimer) {
      clearTimeout(autoScrollTimer);
      autoScrollTimer = null;
    }
    if (autoScrollId) {
      cancelAnimationFrame(autoScrollId);
      autoScrollId = null;
    }
    if (autoScrollActive) {
      autoScrollActive = false;
      document.documentElement.style.scrollBehavior = '';
    }
  }

  function startAutoScroll() {
    stopAutoScroll();
    autoScrollTimer = setTimeout(function () {
      if (body.classList.contains('locked')) return;
      autoScrollActive = true;
      document.documentElement.style.scrollBehavior = 'auto';
      var lastTime = performance.now();
      var currentY = window.scrollY;

      function step(now) {
        if (!autoScrollActive) return;
        var dt = (now - lastTime) / 1000;
        lastTime = now;
        currentY += SCROLL_SPEED * dt;
        var maxY = document.documentElement.scrollHeight - window.innerHeight;
        if (currentY >= maxY) {
          window.scrollTo(0, maxY);
          stopAutoScroll();
          return;
        }
        window.scrollTo(0, currentY);
        autoScrollId = requestAnimationFrame(step);
      }
      autoScrollId = requestAnimationFrame(step);
    }, 1000);
  }

  ['wheel', 'touchstart', 'mousedown', 'keydown'].forEach(function (evt) {
    window.addEventListener(evt, stopAutoScroll, { passive: true });
  });

  /* ---------- Cover / replay ---------- */
  function openInvitation() {
    cover.classList.add('hide');
    body.classList.remove('locked');
    window.scrollTo(0, 0);
    playMusic();
    revealCheck();
    startAutoScroll();
  }
  $('openBtn').addEventListener('click', openInvitation);

  $('replayLink').addEventListener('click', function (e) {
    e.preventDefault();
    stopAutoScroll();
    closeDrawer();
    window.scrollTo(0, 0);
    body.classList.add('locked');
    cover.classList.remove('hide');
  });

  /* ---------- Drawer menu ---------- */
  var drawer = $('drawer');
  var scrim = $('scrim');
  function openDrawer() {
    stopAutoScroll();
    drawer.classList.add('open'); scrim.classList.add('show');
    drawer.setAttribute('aria-hidden', 'false');
  }
  function closeDrawer() {
    drawer.classList.remove('open'); scrim.classList.remove('show');
    drawer.setAttribute('aria-hidden', 'true');
  }
  $('menuBtn').addEventListener('click', openDrawer);
  $('drawerClose').addEventListener('click', closeDrawer);
  scrim.addEventListener('click', closeDrawer);
  drawer.querySelectorAll('a[href^="#"]').forEach(function (a) {
    if (a.id === 'replayLink') return;
    a.addEventListener('click', closeDrawer);
  });

  /* ---------- Top bar style on scroll ---------- */
  var topbar = $('topbar');
  function onScroll() {
    topbar.classList.toggle('solid', window.scrollY > window.innerHeight * 0.7);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Scroll reveal ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }
  function revealCheck() { /* hero items animate in once the cover opens */
    document.querySelectorAll('.hero .reveal').forEach(function (el, i) {
      setTimeout(function () { el.classList.add('in'); }, 250 + i * 180);
    });
  }

  /* ---------- Countdown ---------- */
  var cd = { d: $('cd-d'), h: $('cd-h'), m: $('cd-m'), s: $('cd-s') };
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function tick() {
    var diff = WEDDING - Date.now();
    if (diff <= 0) {
      $('timer').hidden = true;
      $('timerDone').hidden = false;
      return;
    }
    var s = Math.floor(diff / 1000);
    cd.d.textContent = pad(Math.floor(s / 86400));
    cd.h.textContent = pad(Math.floor(s % 86400 / 3600));
    cd.m.textContent = pad(Math.floor(s % 3600 / 60));
    cd.s.textContent = pad(s % 60);
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- Lightbox ---------- */
  var lb = $('lightbox');
  var lbImg = $('lbImg');
  var lbCount = $('lbCount');
  var tiles = Array.prototype.slice.call(document.querySelectorAll('#grid .tile'));
  var sources = tiles.map(function (t) { return t.getAttribute('data-src'); });
  var idx = 0;
  var single = false;

  function show(i) {
    idx = (i + sources.length) % sources.length;
    lbImg.src = sources[idx];
    lbCount.textContent = pad(idx + 1) + ' / ' + pad(sources.length);
  }
  function openLb(i) {
    stopAutoScroll();
    single = false;
    lb.classList.remove('single');
    $('lbPrev').style.display = $('lbNext').style.display = '';
    lbCount.style.display = '';
    show(i);
    lb.classList.add('show'); lb.setAttribute('aria-hidden', 'false');
    body.style.overflow = 'hidden';
  }
  function openSingle(src) {
    stopAutoScroll();
    single = true;
    lbImg.src = src;
    $('lbPrev').style.display = $('lbNext').style.display = 'none';
    lbCount.style.display = 'none';
    lb.classList.add('show'); lb.setAttribute('aria-hidden', 'false');
    body.style.overflow = 'hidden';
  }
  function closeLb() {
    lb.classList.remove('show'); lb.setAttribute('aria-hidden', 'true');
    body.style.overflow = '';
  }
  tiles.forEach(function (t, i) { t.addEventListener('click', function () { openLb(i); }); });
  var cardImg = document.querySelector('.card-img');
  if (cardImg) {
    cardImg.addEventListener('click', function () {
      openSingle(this.getAttribute('data-src'));
    });
  }
  $('lbClose').addEventListener('click', closeLb);
  $('lbPrev').addEventListener('click', function () { show(idx - 1); });
  $('lbNext').addEventListener('click', function () { show(idx + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeLb(); closeDrawer(); }
    if (!lb.classList.contains('show') || single) return;
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  // swipe
  var sx = 0;
  lb.addEventListener('touchstart', function (e) { sx = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (single) return;
    var dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  }, { passive: true });
})();
