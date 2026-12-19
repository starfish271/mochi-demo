/* Shows the real Mochi demos (kid device + parent app) inside each design page, instead of sending people
   to another page. Any link to demo.html#device or demo.html#app opens the demo right below the part of
   the page that was clicked. The demo takes the page's colors and fonts, and follows the Customize panel live.

   A page can set window.MOCHI_DESIGN.demo = {
     theme: { accent: '--pop', ink: '--ink', card: '--card', shell: '--pop' },   // which of the page's colors to use
     after: '.selector',        // optional: always open the demo after this element
     dev: { icon, title, text }, app: { icon, title, text }                    // optional wording
   }
   Each page styles the frame itself with CSS on .demo-stage (it gets --d-accent, --d-ink, --d-card, --d-shell). */
(function () {
  var D = (window.MOCHI_DESIGN && window.MOCHI_DESIGN.demo) || {};
  var T = D.theme || {};
  var root = document.documentElement;
  var WORDS = {
    dev: { icon: '🧒', title: 'Play with Mochi', text: "Tap Mochi's screen to play. Mochi shows you around first.", other: '📱 Try the parent app' },
    app: { icon: '📱', title: 'The parent app', text: "Parents pick their child's habits here. Try it with Pip, a pretend child: change a habit and Pip's Mochi updates straight away.", other: '🧒 Play with Mochi' }
  };
  ['dev', 'app'].forEach(function (k) { if (D[k]) for (var w in D[k]) WORDS[k][w] = D[k][w]; });
  var DEMO = 'demo.html?embed&v=2';

  var css = document.createElement('style');
  css.textContent = [
    '.demo-stage{--d-radius:24px;position:relative;z-index:5;max-width:1100px;margin:28px auto;padding:0;color:var(--d-ink);background:var(--d-card);border-radius:var(--d-radius);box-shadow:0 14px 40px rgba(0,0,0,.18);scroll-margin-top:16px;text-align:left;font-family:var(--font-body,system-ui)}',
    '.demo-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:18px 22px 6px}',
    '.demo-ic{font-size:40px;line-height:1;flex:none}',
    '.demo-tx{flex:1;min-width:220px}','.demo-tx h2:focus{outline:none}',
    '.demo-tx h2{margin:0;font:700 calc(30px * var(--ts,1))/1.1 var(--font-display,system-ui);color:var(--d-ink)}',
    '.demo-tx p{margin:4px 0 0;font-size:calc(17px * var(--ts,1));line-height:1.45}',
    '.demo-actions{display:flex;gap:10px;flex-wrap:wrap}',
    '.demo-actions button{font:700 calc(17px * var(--ts,1)) var(--font-display,system-ui);min-height:52px;padding:8px 18px;border-radius:999px;border:0;cursor:pointer}',
    '.demo-switch{background:var(--d-accent);color:#fff}',
    '.demo-close{background:color-mix(in srgb,var(--d-ink) 10%,transparent);color:var(--d-ink);min-width:52px}',
    '.demo-actions button:focus-visible{outline:3px solid var(--d-ink);outline-offset:3px}',
    '.demo-body{padding:6px 12px 14px}',
    '.demo-body iframe{display:block;width:100%;height:640px;border:0;background:transparent;transition:height .2s}',
    '.demo-loading{text-align:center;padding:30px;font:600 18px var(--font-display,system-ui)}',
    '.demo-stage.ready .demo-loading{display:none}',
    '@media (max-width:600px){.demo-stage{margin:20px 0;border-radius:calc(var(--d-radius) * .7)}.demo-head{padding:14px 14px 4px}.demo-body{padding:4px 2px 10px}.demo-actions{width:100%}.demo-switch{flex:1}.demo-ic{font-size:32px}}'
  ].join('\n');
  document.head.appendChild(css);

  function val(v, fb) { if (!v) return fb; if (v.charAt(0) === '#') return v; var x = getComputedStyle(root).getPropertyValue(v).trim(); return x || fb; }
  function theme() {
    return {
      accent: val(T.accent || '--accent', '#ff6b9a'), ink: val(T.ink || '--ink', '#1d1b2e'), card: val(T.card || '--card', '#ffffff'),
      shell: val(T.shell || T.accent || '--accent', '#2a2f45'),
      display: val('--font-display', 'system-ui'), body: val('--font-body', 'system-ui')
    };
  }

  var stage = null, frame = null, kind = null, lastSig = '';

  function paintStage(t) {
    stage.style.setProperty('--d-accent', t.accent); stage.style.setProperty('--d-ink', t.ink);
    stage.style.setProperty('--d-card', t.card); stage.style.setProperty('--d-shell', t.shell);
  }
  function setVars(doc, map) { if (!doc) return; for (var k in map) doc.documentElement.style.setProperty(k, map[k]); }
  function paintFrame(t) {
    var doc; try { doc = frame && frame.contentDocument; } catch (e) { return; }
    if (!doc || !doc.body) return;
    var mix = function (a, b, p) { return 'color-mix(in srgb, ' + a + ' ' + p + '%, ' + b + ')'; };
    setVars(doc, {
      '--accent': t.accent, '--acc': t.accent, '--fg': t.ink, '--muted': mix(t.ink, t.card, 72), '--panel': t.card, '--card': t.card,
      '--line': mix(t.ink, t.card, 18), '--shell': t.shell, '--shell-hi': mix(t.shell, '#ffffff', 72),
      '--display': t.display, '--text': t.body
    });
    if (!doc.getElementById('demo-fonts')) {
      var f = document.querySelector('link[href*="fonts.googleapis"]');
      if (f) { var l = doc.createElement('link'); l.id = 'demo-fonts'; l.rel = 'stylesheet'; l.href = f.href; doc.head.appendChild(l); }
    }
    // Pip's Mochi beside the parent app is one more page inside the demo.
    var live = doc.getElementById('mochi-device'), ld;
    try { ld = live && live.contentDocument; } catch (e) {}
    if (ld && ld.body) {
      setVars(ld, { '--acc': t.accent, '--fg': t.ink, '--card': t.card, '--line': mix(t.ink, t.card, 18), '--bg': 'transparent' });
      var sh = ld.getElementById('demo-shell') || ld.head.appendChild(ld.createElement('style'));
      sh.id = 'demo-shell'; sh.textContent = '.shell,.live .shell{background:linear-gradient(160deg,' + mix(t.shell, '#ffffff', 72) + ',' + t.shell + ')!important}';
    }
    var app, ad; try { app = doc.getElementById('appframe'); ad = app && app.contentDocument; } catch (e) {}
    if (ad && ad.body) recolorApp(ad, t);
  }
  // The parent app is a finished build with its own purple colors. Swap each of its few colors for this design's.
  var ruleOrig = new WeakMap(), elOrig = new WeakMap();
  // How light a color is (0 = black, 1 = white).
  var cv = document.createElement('canvas').getContext('2d');
  function lum(c) { cv.fillStyle = '#000'; cv.fillStyle = c; var h = cv.fillStyle; if (h.charAt(0) !== '#') return .5; var r = parseInt(h.substr(1, 2), 16), g = parseInt(h.substr(3, 2), 16), b = parseInt(h.substr(5, 2), 16); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
  function swapper(t) {
    // The app's screens stay white, so its text must stay dark and its buttons dark enough for white words.
    t = { accent: lum(t.accent) > .62 ? 'color-mix(in srgb, ' + t.accent + ' 55%, #000)' : t.accent, ink: lum(t.ink) > .5 ? '#22203a' : t.ink };
    var mix = function (a, b, p) { return 'color-mix(in srgb, ' + a + ' ' + p + '%, ' + b + ')'; };
    var map = {
      'rgb(120, 11, 247)': t.accent, 'rgb(235, 221, 255)': mix(t.accent, '#ffffff', 16), 'rgb(246, 243, 251)': mix(t.accent, '#ffffff', 5),
      'rgb(227, 221, 240)': mix(t.ink, '#ffffff', 14), 'rgb(4, 25, 63)': t.ink, 'rgb(74, 86, 117)': mix(t.ink, '#ffffff', 75)
    };
    var re = /rgb\(\d+, \d+, \d+\)/g;
    return function (v) { return v.replace(re, function (c) { return map[c] || c; }); };
  }
  function recolorApp(ad, t) {
    var swap = swapper(t);
    function fixStyle(st, orig) {
      for (var i = 0; i < st.length; i++) {
        var p = st[i], cur = st.getPropertyValue(p);
        if (orig['@' + p] !== cur) { if (!/rgb\(/.test(cur)) continue; orig[p] = cur; }   // new value from the app
        var n = swap(orig[p]);
        if (n !== orig[p] && n !== cur) { st.setProperty(p, n, st.getPropertyPriority(p)); orig['@' + p] = st.getPropertyValue(p); }
      }
    }
    for (var i = 0; i < ad.styleSheets.length; i++) {
      var rules; try { rules = ad.styleSheets[i].cssRules; } catch (e) { continue; }
      for (var j = 0; j < rules.length; j++) {
        var r = rules[j]; if (!r.style) continue;
        var o = ruleOrig.get(r); if (!o) { o = {}; ruleOrig.set(r, o); }
        fixStyle(r.style, o);
      }
    }
    ad.querySelectorAll('[style*="rgb("]').forEach(function (el) {
      var o = elOrig.get(el); if (!o) { o = {}; elOrig.set(el, o); }
      fixStyle(el.style, o);
    });
  }
  function sync(force) {
    if (!stage) return;
    var t = theme(), sig = JSON.stringify(t);
    if (!force && sig === lastSig) return;
    lastSig = sig; paintStage(t); paintFrame(t);
  }
  setInterval(function () { sync(false); fitFrame(); if (stage && kind === 'app') paintFrame(theme()); }, 700);

  function fitFrame() {
    var doc; try { doc = frame && frame.contentDocument; } catch (e) { return; }
    var site = doc && doc.querySelector('.site'); if (!site) return;
    var h = Math.ceil(site.getBoundingClientRect().height) + 24;
    if (h > 200 && Math.abs(h - frame.offsetHeight) > 4) frame.style.height = h + 'px';
  }

  function topBlock(el) {
    if (D.after) { var a = document.querySelector(D.after); if (a) return a; }
    (D.map || []).forEach(function (m) { if (!el.__to && el.closest(m[0])) el.__to = document.querySelector(m[1]); });
    if (el.__to) { var to = el.__to; el.__to = null; return to; }
    var here = el.closest('[data-demo-here]'); if (here) return here;
    var slot = el.closest('[data-demo-slot]'); if (slot) return slot;
    var n = el;
    while (n.parentElement && n.parentElement !== document.body && n.parentElement.tagName !== 'MAIN') n = n.parentElement;
    return n;
  }

  function build() {
    stage = document.createElement('section');
    stage.className = 'demo-stage';
    stage.innerHTML = '<div class="demo-head"><span class="demo-ic" aria-hidden="true"></span><div class="demo-tx"><h2 tabindex="-1"></h2><p></p></div>' +
      '<div class="demo-actions"><button type="button" class="demo-switch"></button><button type="button" class="demo-close" aria-label="Close the demo">✕</button></div></div>' +
      '<div class="demo-body"><p class="demo-loading">Waking Mochi up…</p><iframe allow="autoplay"></iframe></div>';
    frame = stage.querySelector('iframe');
    frame.addEventListener('load', function () { stage.classList.add('ready'); sync(true); fitFrame(); setTimeout(function () { sync(true); fitFrame(); }, 900); });
    stage.querySelector('.demo-close').onclick = close;
    stage.querySelector('.demo-switch').onclick = function () { open(kind === 'dev' ? 'app' : 'dev', null); };
  }
  function words(k) {
    var w = WORDS[k];
    stage.dataset.kind = k;
    stage.setAttribute('aria-label', w.title);
    stage.querySelector('.demo-ic').textContent = w.icon;
    stage.querySelector('h2').textContent = w.title;
    stage.querySelector('.demo-tx p').textContent = w.text;
    stage.querySelector('.demo-switch').textContent = w.other;
    frame.title = w.title;
  }
  function open(k, from) {
    if (!stage) build();
    if (from) {
      var b = topBlock(from);
      // [data-demo-here]: the demo opens inside that section (at its [data-demo-spot] if it has one).
      if (b.hasAttribute('data-demo-here')) { var spot = b.querySelector('[data-demo-spot]'); if (spot) spot.appendChild(stage); else b.appendChild(stage); }
      else b.parentNode.insertBefore(stage, b.nextSibling);
    }
    if (k !== kind) {
      kind = k; words(k); stage.classList.remove('ready');
      frame.style.height = k === 'app' ? '900px' : '640px';
      frame.src = DEMO + '&k=' + k + (k === 'app' ? '#app' : '#device');
    }
    lastSig = ''; sync(true);
    var smooth = !root.classList.contains('no-motion');
    requestAnimationFrame(function () { stage.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' }); stage.querySelector('h2').focus({ preventScroll: true }); });
  }
  function close() {
    if (!stage) return;
    var back = stage.previousElementSibling;
    stage.remove(); frame.src = 'about:blank'; kind = null;
    if (back) back.scrollIntoView({ block: 'nearest' });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="demo.html#device"], a[href*="demo.html#app"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    open(/#app$/.test(a.getAttribute('href')) ? 'app' : 'dev', a);
  });
  window.MochiDemo = { open: open, close: close };
})();
