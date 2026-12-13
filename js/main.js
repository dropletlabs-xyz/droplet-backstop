/* Droplet Backstop — fills the page from content.js, switches language, and runs the small motions. */
(function () {
  'use strict';

  var C = window.CONTENT;
  var qs = new URLSearchParams(location.search);
  var STATIC = qs.has('static');
  var root = document.documentElement;
  if (STATIC) root.classList.add('static');

  function stored() { try { return localStorage.getItem('bs-lang'); } catch (e) { return null; } }
  function store(v) { try { localStorage.setItem('bs-lang', v); } catch (e) { /* private mode */ } }

  var lang = qs.get('lang') || stored() || 'en';
  if (!C[lang]) lang = 'en';

  function get(path) {
    return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, C[lang]);
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  var ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi'];
  function pad(i) { return (i < 9 ? '0' : '') + (i + 1); }

  /* ---- list builders ------------------------------------------------- */
  var KINDS = {
    nav: function (box, items) {
      items.forEach(function (it) { var a = el('a', '', it.t); a.href = it.href; box.appendChild(a); });
    },
    terms: function (box, items) {
      items.forEach(function (t, i) {
        var li = el('li'); li.appendChild(el('b', '', pad(i))); li.appendChild(el('span', '', t)); box.appendChild(li);
      });
    },
    cols: function (box, items) {
      items.forEach(function (it, i) {
        var a = el('article', 'col rv'); a.style.setProperty('--d', (0.08 * i) + 's');
        a.appendChild(el('span', 'num', ROMAN[i] + '.'));
        a.appendChild(el('h3', '', it.h)); a.appendChild(el('p', '', it.p));
        box.appendChild(a);
      });
    },
    pillars: function (box, items) {
      items.forEach(function (it, i) {
        var a = el('article', 'pillar rv'); a.style.setProperty('--d', (0.1 * i) + 's');
        var c = el('canvas'); c.setAttribute('data-g', 'seal-' + i); c.setAttribute('aria-hidden', 'true');
        a.appendChild(c);
        a.appendChild(el('span', 'num', pad(i)));
        a.appendChild(el('h3', '', it.h)); a.appendChild(el('p', '', it.p));
        box.appendChild(a);
      });
    },
    rows: function (box, items) {
      items.forEach(function (it, i) {
        var a = el('article', 'row rv'); a.style.setProperty('--d', (0.08 * i) + 's');
        a.appendChild(el('span', 'num', pad(i)));
        a.appendChild(el('h3', '', it.h)); a.appendChild(el('p', '', it.p));
        var s = el('span', 'stop'); s.setAttribute('aria-hidden', 'true');
        s.appendChild(el('i', 'ball')); s.appendChild(el('i', 'bar'));
        a.appendChild(s);
        box.appendChild(a);
      });
    },
    dl: function (box, items) {
      items.forEach(function (r) {
        var d = el('div'); d.appendChild(el('dt', '', r[0])); d.appendChild(el('dd', '', r[1])); box.appendChild(d);
      });
    },
    stages: function (box, items) {
      items.forEach(function (it, i) {
        var li = el('li', 'stage' + (i === 0 ? ' now' : ''));
        li.appendChild(el('span', 'when', it.when));
        li.appendChild(el('h3', '', it.h)); li.appendChild(el('p', '', it.p));
        box.appendChild(li);
      });
    }
  };

  /* ---- headline: each word rises out of a mask ----------------------- */
  function headline() {
    var h = document.getElementById('heroTitle');
    var segs = get('hero.title'), i = 0;
    h.classList.remove('ready');
    h.textContent = '';
    segs.forEach(function (seg, s) {
      var words = lang === 'en' ? seg.t.split(' ') : [seg.t];
      var host = seg.em ? el('em') : document.createDocumentFragment();
      words.forEach(function (word, k) {
        var w = el('span', 'w'), wi = el('span', 'wi', word);
        wi.style.setProperty('--i', i++);
        w.appendChild(wi); host.appendChild(w);
        if (k < words.length - 1) host.appendChild(document.createTextNode(' '));
      });
      h.appendChild(host);
      if (s < segs.length - 1) h.appendChild(document.createTextNode(lang === 'en' ? ' ' : ''));
      if (lang !== 'en' && s === 0) h.appendChild(el('br'));
    });
    setTimeout(function () { h.classList.add('ready'); }, 60);
  }

  /* ---- fonts for Chinese, loaded only when needed -------------------- */
  var zhFonts = false;
  function needZh() {
    if (zhFonts) return; zhFonts = true;
    var l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;600&family=Noto+Sans+SC:wght@400;500&display=swap';
    document.head.appendChild(l);
  }

  /* ---- render -------------------------------------------------------- */
  function render() {
    root.lang = lang === 'zh' ? 'zh-CN' : 'en';
    if (lang === 'zh') needZh();
    document.title = get('meta.title');
    var md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute('content', get('meta.desc'));

    document.querySelectorAll('[data-t]').forEach(function (n) {
      var v = get(n.getAttribute('data-t')); if (v == null) return;
      n.textContent = v;
      /* Chinese headlines break after a comma, never in the middle of a phrase */
      if (n.classList.contains('statement') && v.indexOf('，') > 0) {
        n.textContent = '';
        v.split('，').forEach(function (part, i, all) {
          var sp = document.createElement('span'); sp.className = 'nb';
          sp.textContent = part + (i < all.length - 1 ? '，' : ''); n.appendChild(sp);
        });
      }
    });
    document.querySelectorAll('[data-list]').forEach(function (box) {
      var items = get(box.getAttribute('data-list')), kind = KINDS[box.getAttribute('data-kind')];
      box.textContent = '';
      if (items && kind) kind(box, items);
    });
    var mail = document.getElementById('mailBtn'); if (mail) mail.href = 'mailto:' + get('status.mail');
    document.getElementById('certValue').textContent = Number(get('number.card.value')).toLocaleString('en-US');

    headline();
    window.Guilloche.scan(document);
    observe();
  }

  /* ---- reveal on scroll ---------------------------------------------- */
  var io = null;
  function observe() {
    var list = document.querySelectorAll('.rv:not(.in)');
    if (STATIC || !('IntersectionObserver' in window)) { list.forEach(function (n) { n.classList.add('in'); }); return; }
    if (!io) io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in'); io.unobserve(en.target);
        if (en.target.id === 'certWrap') countUp();
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    list.forEach(function (n) { io.observe(n); });
    // anything already on screen shows without waiting for the observer
    var vh = window.innerHeight;
    list.forEach(function (n) { var r = n.getBoundingClientRect(); if (r.top < vh * 0.94 && r.bottom > 0 && n.id !== 'certWrap') n.classList.add('in'); });
  }

  /* ---- the number counts up once ------------------------------------- */
  var counted = false;
  function countUp() {
    if (counted || STATIC) return; counted = true;
    var node = document.getElementById('certValue');
    var target = Number(get('number.card.value')), start = performance.now(), dur = 1700;
    (function tick() {
      var p = Math.min(1, (performance.now() - start) / dur);
      var e = 1 - Math.pow(1 - p, 4);
      node.textContent = (Math.round(target * e / 100) * 100).toLocaleString('en-US');
      if (p < 1) setTimeout(tick, 16); else node.textContent = target.toLocaleString('en-US');
    })();
  }

  /* ---- certificate leans toward the pointer -------------------------- */
  (function () {
    var wrap = document.getElementById('certWrap'), card = document.getElementById('cert');
    if (!wrap || !card || STATIC) return;
    wrap.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = wrap.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transition = 'transform .12s linear';
      card.style.transform = 'rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 6).toFixed(2) + 'deg)';
    });
    wrap.addEventListener('pointerleave', function () { card.style.transition = ''; card.style.transform = ''; });
  })();

  /* ---- nav line + language button ------------------------------------ */
  var nav = document.getElementById('nav');
  function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  document.getElementById('lang').addEventListener('click', function () {
    lang = lang === 'en' ? 'zh' : 'en';
    store(lang);
    render();
  });

  render();
})();
