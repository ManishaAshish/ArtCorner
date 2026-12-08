/*
  APP FILE: builds the page from js/content.js. You normally do not need to edit this.
  1. wash()        draws the watercolour background (an SVG, no image file needed)
  2. makePlayer()  builds one audio player (play/pause, seek bar, time)
  3. render()      builds the header and the eight cards
*/
(function () {
  var site = window.SITE;
  var app = document.getElementById('app');
  var SVGNS = 'http://www.w3.org/2000/svg';
  var currentAudio = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function fmt(s) {
    if (!isFinite(s)) return '0:00';
    var m = Math.floor(s / 60), r = Math.floor(s % 60);
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function icon(cls, d) {
    var s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', cls);
    s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', d);
    s.appendChild(p);
    return s;
  }

  /* Background: coral, orange and pink ink pools, gold veins, flecks and bubbles. */
  function wash() {
    var seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var s = '<defs>' +
      '<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc92"/><stop offset="0.5" stop-color="#c99a2e"/><stop offset="1" stop-color="#f6e6a8"/></linearGradient>' +
      '<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="26"/></filter>' +
      '<filter id="bleed" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="90" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '</defs><rect class="base" width="1024" height="682"/>' +
      '<g filter="url(#bleed)"><g filter="url(#soft)">' +
      '<ellipse class="i3" cx="260" cy="130" rx="260" ry="150" opacity="0.85"/>' +
      '<ellipse class="i1" cx="90" cy="300" rx="190" ry="210" opacity="0.9"/>' +
      '<ellipse class="i2" cx="770" cy="110" rx="300" ry="190" opacity="0.9"/>' +
      '<ellipse class="gl" cx="520" cy="330" rx="230" ry="150" opacity="0.8"/>' +
      '<ellipse class="i3" cx="820" cy="520" rx="260" ry="170" opacity="0.85"/>' +
      '<ellipse class="i1" cx="330" cy="560" rx="260" ry="150" opacity="0.7"/>' +
      '<ellipse class="i2" cx="40" cy="640" rx="170" ry="120" opacity="0.7"/>' +
      '<ellipse class="gl" cx="960" cy="330" rx="130" ry="100" opacity="0.7"/>' +
      '</g></g>';
    var veins = [
      'M110 -10 C150 90 235 125 252 250 S 335 345 440 372',
      'M575 -10 C700 18 820 42 905 72 S 1000 92 1030 80',
      'M150 520 C300 600 405 560 505 582 S 605 640 645 692',
      'M885 498 C825 560 775 622 722 692'
    ];
    veins.forEach(function (d) {
      for (var k = 0; k < 4; k++) {
        s += '<path class="vein" d="' + d + '" transform="translate(' + (k * 5) + ' ' + (k * 3.5) + ')" opacity="' + (0.85 - k * 0.15).toFixed(2) + '"/>';
      }
    });
    /* [x, y, spread, number of flecks] */
    var clusters = [[430, 80, 120, 60], [235, 250, 70, 40], [905, 560, 100, 50], [300, 575, 80, 30], [840, 70, 90, 30], [610, 220, 50, 20]];
    clusters.forEach(function (c) {
      for (var i = 0; i < c[3]; i++) {
        var a = rnd() * 6.283, r = Math.sqrt(rnd()) * c[2];
        var x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a) * r * 0.7;
        s += '<circle class="' + (rnd() < 0.5 ? 'gold' : 'white') + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (0.5 + rnd() * 1.9).toFixed(1) + '" opacity="' + (0.55 + rnd() * 0.4).toFixed(2) + '"/>';
      }
    });
    for (var b = 0; b < 22; b++) {
      s += '<circle class="bub" cx="' + (rnd() * 1024).toFixed(0) + '" cy="' + (rnd() * 682).toFixed(0) + '" r="' + (3 + rnd() * 8).toFixed(1) + '" opacity="0.45"/>';
    }
    var v = document.createElementNS(SVGNS, 'svg');
    v.setAttribute('viewBox', '0 0 1024 682');
    v.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    v.setAttribute('class', 'wash');
    v.setAttribute('aria-hidden', 'true');
    v.innerHTML = s;
    return v;
  }

  /* One audio player. If the file is missing, it swaps itself for "Audio coming soon." */
  function makePlayer(src, title, holder) {
    var wrap = el('div', 'player');
    wrap.dataset.playing = 'false';
    var audio = new Audio();
    audio.preload = 'metadata';
    audio.src = src;
    var btn = el('button', 'play');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Play ' + title);
    btn.appendChild(icon('tri', 'M8 5v14l11-7z'));
    btn.appendChild(icon('pause', 'M6 5h4v14H6zM14 5h4v14h-4z'));
    var scrub = el('input', 'scrub');
    scrub.type = 'range'; scrub.min = 0; scrub.max = 1000; scrub.value = 0; scrub.step = 1;
    scrub.setAttribute('aria-label', 'Seek ' + title);
    var time = el('span', 'time', '0:00');
    wrap.appendChild(btn); wrap.appendChild(scrub); wrap.appendChild(time);

    function setProgress() {
      var p = audio.duration ? (audio.currentTime / audio.duration) * 1000 : 0;
      scrub.value = p;
      scrub.style.setProperty('--p', (p / 10) + '%');
      time.textContent = fmt(audio.currentTime) + (audio.duration ? ' / ' + fmt(audio.duration) : '');
    }
    audio.addEventListener('loadedmetadata', setProgress);
    audio.addEventListener('timeupdate', setProgress);
    audio.addEventListener('play', function () { wrap.dataset.playing = 'true'; btn.setAttribute('aria-label', 'Pause ' + title); });
    audio.addEventListener('pause', function () { wrap.dataset.playing = 'false'; btn.setAttribute('aria-label', 'Play ' + title); });
    audio.addEventListener('ended', function () { audio.currentTime = 0; setProgress(); });
    audio.addEventListener('error', function () {
      /* file not uploaded yet (or cannot be played) */
      holder.replaceChild(el('p', 'soon', 'Audio coming soon.'), wrap);
    });
    btn.addEventListener('click', function () {
      if (audio.paused) {
        if (currentAudio && currentAudio !== audio) currentAudio.pause();
        currentAudio = audio;
        audio.play().catch(function () { time.textContent = 'Could not play'; });
      } else {
        audio.pause();
      }
    });
    scrub.addEventListener('input', function () {
      if (audio.duration) audio.currentTime = (scrub.value / 1000) * audio.duration;
    });
    return wrap;
  }

  function render() {
    app.appendChild(wash());
    var main = el('main');

    var hero = el('header', 'hero');
    var mono = document.createElement('img');
    mono.className = 'mono';
    mono.src = 'assets/monogram.png';
    mono.alt = 'M and A monogram';
    hero.appendChild(mono);
    var h1 = el('h1');
    h1.appendChild(document.createTextNode(site.names[0] + ' '));
    h1.appendChild(el('em', null, '&'));
    h1.appendChild(document.createTextNode(' ' + site.names[1]));
    hero.appendChild(h1);
    hero.appendChild(el('p', 'present', site.presentLine));
    hero.appendChild(el('p', 'corner', site.eventName));
    hero.appendChild(el('div', 'rule'));
    main.appendChild(hero);

    var list = el('ol', 'list');
    site.items.forEach(function (it, i) {
      var card = el('li', 'card');
      card.appendChild(el('p', 'no', 'Audio ' + (i + 1)));
      card.appendChild(el('h2', null, it.title));
      if (it.subtitle) card.appendChild(el('p', 'sub', it.subtitle));
      card.appendChild(el('p', 'desc', it.description));
      if (it.verse && it.verse.trim()) card.appendChild(el('p', 'verse', it.verse));
      var holder = el('div', 'audio-holder');
      holder.appendChild(makePlayer(it.audio, it.title, holder));
      card.appendChild(holder);
      list.appendChild(card);
    });
    main.appendChild(list);
    app.appendChild(main);

    var foot = el('footer');
    foot.appendChild(el('span', null, site.footer));
    app.appendChild(foot);
  }

  render();
})();
