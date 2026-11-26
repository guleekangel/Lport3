/* ============================================================
   ViV-style interactions:
   - infinite vertical marquee per column
   - stretched per-character wordmark
   - cursor-driven horizontal parallax
   - mobile menu
   ============================================================ */

(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Stretched wordmark ---------------- */
  function buildWordmark(el, text) {
    if (!el) return;
    el.innerHTML = '';
    var frag = document.createDocumentFragment();
    for (var i = 0; i < text.length; i++) {
      var s = document.createElement('span');
      s.className = 'wm-char';
      s.textContent = text[i];
      frag.appendChild(s);
    }
    el.appendChild(frag);
    return el.querySelectorAll('.wm-char');
  }

  var heroChars = buildWordmark(document.getElementById('wordmark'), '家具设计');
  var footChars = buildWordmark(document.getElementById('footWord'), 'FURNITURE');

  /* ---------------- Infinite vertical marquee ---------------- */
  function marquee(col) {
    var track = col.querySelector('.col-track');
    var dir = col.getAttribute('data-dir') === 'down' ? 1 : -1;
    var items = Array.prototype.slice.call(track.children);

    // Duplicate content so the loop is seamless
    var clone = items.map(function (it) {
      var c = it.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      return c;
    });
    clone.forEach(function (c) { track.appendChild(c); });

    // Measure one full set
    var setHeight = 0;
    items.forEach(function (it) {
      setHeight += it.getBoundingClientRect().height + 10;
    });

    var pos = 0;
    var speed = 0.22 * dir;   // px per frame
    var offset = 0;

    function step() {
      if (!reduce) {
        pos += speed;
        // Wrap within one set height
        if (pos <= -setHeight) pos += setHeight;
        if (pos >= 0) pos -= setHeight;
        offset = pos;
        track.style.transform = 'translate3d(0,' + offset.toFixed(2) + 'px,0)';
      }
      requestAnimationFrame(step);
    }

    // Prime the offset based on direction
    if (dir === 1) { pos = -setHeight; offset = pos; track.style.transform = 'translate3d(0,' + offset + 'px,0)'; }
    else { pos = 0; offset = 0; track.style.transform = 'translate3d(0,0,0)'; }

    requestAnimationFrame(step);
  }

  document.querySelectorAll('.col').forEach(marquee);

  /* ---------------- Cursor parallax ---------------- */
  if (!reduce) {
    var stage = document.querySelector('.stage');
    var cols = Array.prototype.slice.call(document.querySelectorAll('.col'));
    var tx = 0, ty = 0, cx = 0, cy = 0;

    if (stage) {
      window.addEventListener('mousemove', function (e) {
        tx = (e.clientX / window.innerWidth - 0.5) * 2;   // -1 .. 1
        ty = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    function raf() {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      cols.forEach(function (col, i) {
        var depth = (i - (cols.length - 1) / 2) / (cols.length / 2); // -1..1
        var dx = depth * 46 * cx;
        var dy = -depth * 26 * cy;
        col.style.setProperty('--px', dx.toFixed(2));
        col.style.setProperty('--py', dy.toFixed(2));
        col.style.transform = 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0)';
      });
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  /* ---------------- Mobile menu ---------------- */
  var toggle = document.getElementById('menuToggle');
  var menu = document.getElementById('menu');

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      menu.classList.toggle('open', !open);
      menu.setAttribute('aria-hidden', String(open));
      document.body.classList.toggle('menu-open', !open);
      document.body.style.overflow = open ? '' : 'hidden';
    });

    menu.addEventListener('click', function (e) {
      if (e.target.tagName !== 'A') return;
      toggle.setAttribute('aria-expanded', 'false');
      menu.classList.remove('open');
      menu.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('menu-open');
      document.body.style.overflow = '';
    });
  }

  /* ---------------- Scroll reveal ---------------- */
  var revealTargets = document.querySelectorAll('.panel-inner, .foot-inner, .news-list li, .facts li');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    revealTargets.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- Smooth anchor scroll ---------------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var top = target.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------------- 图片 → 跳转对应项目 ---------------- */
  function scrollToProject(id) {
    var target = document.getElementById(id);
    if (!target) return;
    var top = target.getBoundingClientRect().top + window.pageYOffset;
    window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });

    // 落地后短暂高亮，让用户知道跳到了哪里
    target.classList.add('flash');
    setTimeout(function () { target.classList.remove('flash'); }, 1700);
  }

  document.querySelectorAll('.item[data-project]').forEach(function (item) {
    var id = item.getAttribute('data-project');

    // 悬停态下用键盘 Tab 也能聚焦到按钮
    var btn = item.querySelector('.proj-btn');
    if (btn) {
      btn.setAttribute('data-project', id);
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        scrollToProject(id);
      });
    }

    // 点击图片空白处同样跳转
    item.addEventListener('click', function (e) {
      if (e.target.closest('.proj-btn')) return;
      scrollToProject(id);
    });
  });
})();
