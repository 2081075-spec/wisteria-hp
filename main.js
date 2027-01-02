(function () {
  var doc = document.documentElement;
  doc.classList.remove('no-js');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(.16,1,.3,1)';

  // ---- mobile drawer ----
  var burger = document.querySelector('.burger');
  var drawer = document.getElementById('gnav');
  function setMenu(open) {
    if (!drawer) return;
    drawer.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (burger) burger.setAttribute('aria-expanded', String(open));
  }
  if (burger) burger.addEventListener('click', function () { setMenu(!drawer.classList.contains('open')); });
  document.querySelectorAll('.drawer .close, .drawer a').forEach(function (el) {
    el.addEventListener('click', function () { setMenu(false); });
  });
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', function () { if (window.innerWidth >= 768) setMenu(false); });

  // ---- header colour inversion over dark sections ----
  var header = document.querySelector('.hd');
  var sections = Array.prototype.slice.call(document.querySelectorAll('section'));
  var mode = null;
  function invert() {
    if (!header) return;
    var m = 'light';
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].getBoundingClientRect();
      if (r.top <= 38 && r.bottom > 38) m = sections[i].classList.contains('dark') ? 'dark' : 'light';
    }
    if (m === mode) return;
    mode = m;
    header.classList.toggle('on-dark', m === 'dark');
  }
  window.addEventListener('scroll', invert, { passive: true });
  invert();

  // ---- split headings into characters (Latin runs stay whole words) ----
  function splitNode(node) {
    var text = node.nodeValue;
    if (!text.trim()) return;
    var frag = document.createDocumentFragment();
    var re = /([A-Za-z0-9&.,'’\-]+)|(\s+)|([^A-Za-z0-9\s])/g, m;
    while ((m = re.exec(text))) {
      if (m[2]) { frag.appendChild(document.createTextNode(m[2])); continue; }
      if (m[1]) {
        var w = document.createElement('span'); w.className = 'w';
        for (var i = 0; i < m[1].length; i++) { var c = document.createElement('span'); c.className = 'ch'; c.textContent = m[1][i]; w.appendChild(c); }
        frag.appendChild(w);
      } else {
        var ch = document.createElement('span'); ch.className = 'ch'; ch.textContent = m[3];
        var last = frag.lastChild;
        if (/[、。，．・」』）]/.test(m[3]) && last && last.nodeType === 1) {
          if (last.classList.contains('w')) { last.appendChild(ch); }
          else { var g = document.createElement('span'); g.className = 'w'; frag.replaceChild(g, last); g.appendChild(last); g.appendChild(ch); }
        } else { frag.appendChild(ch); }
      }
    }
    node.parentNode.replaceChild(frag, node);
  }
  document.querySelectorAll('[data-split]').forEach(function (el) {
    if (reduced) return;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach(splitNode);
    var chars = el.querySelectorAll('.ch');
    var step = Math.max(14, Math.min(40, 900 / Math.max(chars.length, 1)));
    chars.forEach(function (c, i) { c.style.transitionDelay = (i * step) + 'ms'; });
    el.classList.add('split');
  });

  // ---- reveal engine (IntersectionObserver, with a scroll fallback) ----
  var targets = Array.prototype.slice.call(document.querySelectorAll('[data-rv],[data-stagger],[data-img],[data-line],.headrow,[data-split],.idx'));
  var counts = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
  var fmt = function (n) { return n.toLocaleString('ja-JP'); };

  function show(el) {
    if (el.classList.contains('shown')) return;
    el.classList.add('shown');
    if (el.hasAttribute('data-stagger') || el.classList.contains('idx')) {
      Array.prototype.slice.call(el.children).forEach(function (k, i) {
        k.style.transitionDelay = (Math.min(i, 9) * 90) + 'ms';
        k.classList.add('shown');
      });
    }
  }
  function countUp(el) {
    var to = Number(el.dataset.count), t0 = performance.now();
    (function tick(t) {
      var p = Math.min((t - t0) / 700, 1);
      el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  if (reduced) {
    targets.forEach(function (el) { el.classList.add('shown'); Array.prototype.forEach.call(el.children, function (k) { k.classList.add('shown'); }); });
    counts.forEach(function (el) { el.textContent = fmt(Number(el.dataset.count)); });
  } else {
    counts.forEach(function (el) { el.textContent = '0'; });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          io.unobserve(en.target);
          if (en.target.hasAttribute('data-count')) countUp(en.target); else show(en.target);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
      targets.concat(counts).forEach(function (el) { io.observe(el); });
    } else {
      targets.forEach(show);
      counts.forEach(function (el) { el.textContent = fmt(Number(el.dataset.count)); });
    }
    // Safety net: nothing may stay hidden for long, whatever the browser does.
    setTimeout(function () {
      targets.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) show(el);
      });
    }, 1800);
  }

  // ---- signature: one vine, many blossoms ----
  function buildVine(root) {
    var svg = root.querySelector('svg.lines');
    var items = Array.prototype.slice.call(root.querySelectorAll('li'));
    if (!svg || !items.length) return;
    var NS = 'http://www.w3.org/2000/svg';
    var paths = [], tips = [];
    function draw() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      paths = []; tips = [];
      var rb = root.getBoundingClientRect();
      var origin = root.querySelector('.origin');
      var ob = origin ? origin.getBoundingClientRect() : rb;
      var ox = ob.left + ob.width / 2 - rb.left, oy = ob.top + ob.height / 2 - rb.top;
      svg.setAttribute('viewBox', '0 0 ' + rb.width + ' ' + rb.height);
      items.forEach(function (li, i) {
        var a = li.querySelector('a') || li;
        var b = a.getBoundingClientRect();
        var tx = b.left - rb.left + 4, ty = b.top + b.height / 2 - rb.top;
        var c1x = ox, c1y = oy + (ty - oy) * 0.55;
        var c2x = tx - Math.min(70, Math.max(24, (tx - ox) * 0.6)), c2y = ty;
        var p = document.createElementNS(NS, 'path');
        p.setAttribute('d', 'M' + ox + ' ' + oy + ' C' + c1x + ' ' + c1y + ',' + c2x + ' ' + c2y + ',' + tx + ' ' + ty);
        svg.appendChild(p);
        var t = document.createElementNS(NS, 'circle');
        t.setAttribute('class', 'tip'); t.setAttribute('cx', tx); t.setAttribute('cy', ty); t.setAttribute('r', 3);
        svg.appendChild(t);
        paths.push(p); tips.push(t);
      });
    }
    function animate() {
      if (reduced) { items.forEach(function (li) { li.classList.add('shown'); }); paths.forEach(function (p, i) { p.classList.add('drawn'); tips[i].classList.add('drawn'); }); return; }
      paths.forEach(function (p, i) {
        var len = p.getTotalLength();
        p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
        p.style.transitionDelay = (350 + i * 140) + 'ms';
        tips[i].style.transitionDelay = (1100 + i * 140) + 'ms';
      });
      // two frames so the initial dashoffset is committed before the transition starts
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        paths.forEach(function (p, i) {
          p.classList.add('drawn'); tips[i].classList.add('drawn');
          setTimeout(function () { items[i].classList.add('shown'); }, 950 + i * 140);
        });
      }); });
    }
    items.forEach(function (li, i) {
      li.addEventListener('mouseenter', function () { if (paths[i]) { paths[i].classList.add('hot'); tips[i].classList.add('hot'); } });
      li.addEventListener('mouseleave', function () { if (paths[i]) { paths[i].classList.remove('hot'); tips[i].classList.remove('hot'); } });
    });
    var started = false;
    function start() {
      draw();
      if (!started) { started = true; animate(); }
      else { items.forEach(function (li) { li.classList.add('shown'); }); paths.forEach(function (p, i) { p.style.transitionDelay = '0ms'; p.classList.add('drawn'); tips[i].style.transitionDelay = '0ms'; tips[i].classList.add('drawn'); }); }
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { draw(); items.forEach(function (li) { li.classList.add('shown'); }); paths.forEach(function (p, i) { p.style.transition = 'none'; p.classList.add('drawn'); tips[i].style.transition = 'none'; tips[i].classList.add('drawn'); }); }, 120); });
    if (!reduced && 'IntersectionObserver' in window && !root.closest('.hero')) {
      // vines outside the hero wait until they scroll into view
      started = true;
      var seen = false;
      var vio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && !seen) { seen = true; vio.disconnect(); draw(); animate(); } });
      }, { threshold: 0.2 });
      vio.observe(root);
    }
  }
  document.querySelectorAll('.vine').forEach(buildVine);

  // ---- hero intro ----
  var hero = document.querySelector('.hero');
  if (hero) {
    var ring = hero.querySelector('.ring circle');
    if (ring && !reduced) {
      var r = Number(ring.getAttribute('r')), len = 2 * Math.PI * r;
      ring.style.strokeDasharray = len; ring.style.strokeDashoffset = len;
      ring.style.transform = 'rotate(-90deg)'; ring.style.transformOrigin = '50% 50%';
      ring.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 1600, easing: EASE, fill: 'forwards' });
    }
    // ---- hero petals: wisteria blossoms drifting through the vine ----
    var petalCanvas = hero.querySelector('canvas.petals');
    var pctx = petalCanvas && !reduced && petalCanvas.getContext ? petalCanvas.getContext('2d') : null;
    if (pctx) {
      var pw = 0, ph = 0, pdpr = 1, petals = [], praf = 0, pstart = 0, pvisible = true, pageHidden = document.hidden;
      var newPetal = function (anywhere) {
        var wide = pw > 767;
        return {
          x: wide ? pw * 0.42 + Math.random() * pw * 0.58 : Math.random() * pw,
          y: anywhere ? Math.random() * ph : -16,
          vy: 0.22 + Math.random() * 0.4,
          sw: Math.random() * Math.PI * 2, sws: 0.5 + Math.random() * 0.8,
          r: 2.6 + Math.random() * 3.6,
          rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.018,
          a: 0.16 + Math.random() * 0.3
        };
      };
      var sizePetals = function () {
        var oldW = pw;
        pdpr = Math.min(2, window.devicePixelRatio || 1);
        pw = hero.clientWidth; ph = hero.clientHeight;
        petalCanvas.width = Math.round(pw * pdpr); petalCanvas.height = Math.round(ph * pdpr);
        pctx.setTransform(pdpr, 0, 0, pdpr, 0, 0);
        var count = Math.max(14, Math.min(46, Math.round(pw * ph / 26000)));
        // reseed only when the width or the petal count changes; a phone URL bar
        // collapsing only changes the height and must not make the petals jump
        if (pw !== oldW || petals.length !== count) {
          petals = [];
          for (var i = 0; i < count; i++) petals.push(newPetal(true));
        }
      };
      var drawPetals = function (now) {
        if (!pstart) pstart = now;
        var fade = Math.min(1, (now - pstart) / 1800);
        pctx.clearRect(0, 0, pw, ph);
        for (var i = 0; i < petals.length; i++) {
          var p = petals[i];
          p.y += p.vy; p.sw += 0.01 * p.sws; p.x += Math.sin(p.sw) * 0.35; p.rot += p.vr;
          if (p.y > ph + 20 || p.x < -20 || p.x > pw + 20) petals[i] = p = newPetal(false);
          pctx.save();
          pctx.translate(p.x, p.y); pctx.rotate(p.rot);
          pctx.fillStyle = 'rgba(80,63,153,' + (p.a * fade).toFixed(3) + ')';
          pctx.beginPath(); pctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2); pctx.fill();
          pctx.restore();
        }
        praf = requestAnimationFrame(drawPetals);
      };
      var runPetals = function () {
        cancelAnimationFrame(praf); praf = 0;
        if (pvisible && !pageHidden) praf = requestAnimationFrame(drawPetals);
      };
      sizePetals(); runPetals();
      var presize;
      window.addEventListener('resize', function () { clearTimeout(presize); presize = setTimeout(function () { sizePetals(); }, 150); });
      document.addEventListener('visibilitychange', function () { pageHidden = document.hidden; runPetals(); });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) { pvisible = entries[0].isIntersecting; runPetals(); }, { threshold: 0 }).observe(hero);
      }
    }
    var intro = hero.querySelector('.intro');
    if (intro && !reduced) {
      Array.prototype.slice.call(intro.children).forEach(function (k, i) {
        if (k.hasAttribute('data-split')) return;
        k.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 200 + i * 160, easing: EASE, fill: 'backwards' });
      });
    }
  }

  // ---- page transitions ----
  if (!reduced) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (a.target && a.target !== '_self') return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.hash) return;
      if (/\.(png|jpg|jpeg|pdf|svg|zip)$/i.test(url.pathname)) return;
      e.preventDefault();
      doc.classList.add('leaving');
      setTimeout(function () { location.href = url.href; }, 300);
    });
    window.addEventListener('pageshow', function () { doc.classList.remove('leaving'); });
  }

  // ---- contact form: sends to info@wisteria.email via FormSubmit (AJAX) ----
  var form = document.querySelector('form.contact');
  var done = document.querySelector('.done');
  if (form) {
    // preselect the subject from ?kind=… so business pages can deep-link into the form
    try {
      var kindParam = new URLSearchParams(location.search).get('kind');
      var kindField = form.elements.kind;
      if (kindParam && kindField && Array.prototype.some.call(kindField.options, function (o) { return o.value === kindParam; })) kindField.value = kindParam;
    } catch (err) {}
    var endpoint = form.getAttribute('data-endpoint');
    var EN = form.getAttribute('data-lang') === 'en';
    var T = EN ? {
      name: 'Please enter your name.',
      email: 'Please enter your email address.',
      emailFmt: 'Please check the email address format, e.g. info@example.com',
      body: 'Please enter your message. Tell us which business line it concerns and what you would like to know.',
      privacy: 'Please tick the box to agree to the Privacy Policy.',
      missing: 'Some required fields are empty. Please check the fields marked in red below.',
      sending: 'Sending…', send: 'Send an inquiry',
      subject: '[Wisteria HP] Inquiry: ',
      failed: 'The message could not be sent. Please <a href="mailto:info@wisteria.email?subject=%s&body=%b">email info@wisteria.email directly</a> or try again later.',
      labels: ['Subject', 'Company / organisation', 'Name', 'Email', 'Phone', 'Message', 'Privacy Policy']
    } : {
      name: 'お名前を入力してください。',
      email: 'メールアドレスを入力してください。',
      emailFmt: 'メールアドレスの形式をご確認ください。例：info@example.com',
      body: 'ご相談の内容を入力してください。どの事業について、何をお知りになりたいかをお書きください。',
      privacy: 'プライバシーポリシーへの同意にチェックを入れてください。',
      missing: '入力されていない項目があります。下の赤い表示のある欄をご確認ください。',
      sending: '送信しています…', send: '相談内容を送る',
      subject: '【Wisteria HP】お問い合わせ：',
      failed: '送信できませんでした。お手数ですが、<a href="mailto:info@wisteria.email?subject=%s&body=%b">info@wisteria.email へ直接メールを送る</a>か、しばらく経ってからもう一度お試しください。',
      labels: ['種別', '会社名・団体名', 'お名前', 'メールアドレス', '電話番号', 'ご相談の内容', 'プライバシーポリシーへの同意']
    };
    // ?stone=… (from the marble page) pre-fills the message; the placeholder follows the selected subject
    try {
      var stoneParam = new URLSearchParams(location.search).get('stone');
      var bodyField = form.elements.body;
      if (stoneParam && bodyField && !bodyField.value) {
        bodyField.value = EN
          ? 'Stone: ' + stoneParam + '\nApplication (wall / floor / countertop etc.):\nApproximate quantity (m² or slabs):\nDelivery timing:\n'
          : 'ご希望の石種：' + stoneParam + '\n用途（壁面・床・カウンターなど）：\n数量の目安（㎡・枚数）：\n納入時期：\n';
      }
      var PH = EN ? {
        marble: 'e.g. Stone: Blue Roots / Application: hotel lobby wall / Quantity: approx. 120 m² / Timing: spring 2027',
        ingredients: 'e.g. Product: GDL / Application: tofu coagulant / Quantity: 1 t per month / Packaging: 25 kg bags',
        _: 'Tell us which business line it concerns and what you would like to know.'
      } : {
        marble: '例）石種：Blue Roots／用途：ホテルロビー壁面／数量：約120㎡／時期：2027年春',
        ingredients: '例）品目：GDL／用途：豆腐用凝固剤／数量：月1t／荷姿：25kg袋',
        osouji: '例）物件の数：12／清掃スタッフ：5人／始めたい時期：2027年4月',
        _: 'どの事業について、何をお知りになりたいかをお書きください。'
      };
      var kindSel2 = form.elements.kind;
      var setPh = function () { if (bodyField) bodyField.placeholder = PH[kindSel2 && kindSel2.value] || PH._; };
      if (kindSel2) { setPh(); kindSel2.addEventListener('change', setPh); }
    } catch (err2) {}
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = function (n) { return form.elements[n] && form.elements[n].value ? form.elements[n].value.trim() : ''; };
      var errors = {};
      if (!val('name')) errors.name = T.name;
      var email = val('email');
      if (!email) errors.email = T.email;
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = T.emailFmt;
      if (!val('body')) errors.body = T.body;
      var agree = form.elements.privacy;
      if (agree && !agree.checked) errors.privacy = T.privacy;

      ['name', 'email', 'body', 'privacy'].forEach(function (k) {
        var p = document.getElementById(k + '-error');
        if (p) { p.textContent = errors[k] || ''; p.style.display = errors[k] ? 'block' : 'none'; }
      });
      var alert = form.querySelector('.alert');
      var alertMsg = alert ? alert.querySelector('p') : null;
      if (Object.keys(errors).length) {
        if (alert) { alert.style.display = 'block'; if (alertMsg) alertMsg.innerHTML = T.missing; }
        var first = document.getElementById(Object.keys(errors)[0]);
        if (first) first.focus();
        return;
      }
      if (alert) alert.style.display = 'none';
      if (val('_honey')) return; // bot

      var btn = form.querySelector('button.submit');
      var kindSel = form.elements.kind;
      var kindLabel = kindSel && kindSel.options[kindSel.selectedIndex] ? kindSel.options[kindSel.selectedIndex].text : '';
      var payload = {};
      payload[T.labels[0]] = kindLabel;
      payload[T.labels[1]] = val('company');
      payload[T.labels[2]] = val('name');
      payload[T.labels[3]] = email;
      payload[T.labels[4]] = val('tel');
      payload[T.labels[5]] = val('body');
      if (agree) payload[T.labels[6]] = agree.value;
      payload._subject = T.subject + kindLabel;
      payload._replyto = email;
      payload._template = 'table';
      function ok() {
        form.style.display = 'none';
        if (done) { done.style.display = 'block'; done.focus && done.focus(); }
        window.scrollTo({ top: done ? done.getBoundingClientRect().top + window.scrollY - 120 : 0, behavior: 'smooth' });
      }
      function fail() {
        if (btn) { btn.disabled = false; btn.textContent = T.send; }
        var subject = encodeURIComponent(payload._subject);
        var L = T.labels, sep = EN ? ': ' : '：';
        var bodyText = encodeURIComponent(L[1] + sep + payload[L[1]] + '\n' + L[2] + sep + payload[L[2]] + '\n' + L[3] + sep + email + '\n' + L[4] + sep + payload[L[4]] + '\n\n' + payload[L[5]]);
        if (alert) {
          alert.style.display = 'block';
          if (alertMsg) alertMsg.innerHTML = T.failed.replace('%s', subject).replace('%b', bodyText);
        }
      }
      if (!endpoint || !window.fetch) { fail(); return; }
      if (btn) { btn.disabled = true; btn.textContent = T.sending; }
      fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json().then(function (j) { return { status: r.status, json: j }; }); })
        .then(function (res) { if (res.status >= 200 && res.status < 300 && String(res.json.success) !== 'false') ok(); else fail(); })
        .catch(fail);
    });
  }
  var again = document.querySelector('.done .again');
  if (again && form) again.addEventListener('click', function () {
    done.style.display = 'none';
    form.reset();
    var btn = form.querySelector('button.submit');
    if (btn) { btn.disabled = false; btn.textContent = form.getAttribute('data-lang') === 'en' ? 'Send an inquiry' : '相談内容を送る'; }
    form.style.display = 'flex';
  });
})();
