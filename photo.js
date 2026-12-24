// The parts that work without the 3D: berth check, engine choice, email draft.
(() => {
  const $ = s => document.querySelector(s), n = v => v.toFixed(1) + '\u00a0m', LOA = 13.5;
  // what is ticked counts, also when the browser brings old choices back
  const st = window.AT43 = { eng: +$('#eng input:checked').value, day: 0 };
  const blen = $('#blen');
  const carry = () => { $('#carry').textContent = (st.eng == 1 ? 'the single D8' : 'the twin D6s') + ' and ' + (+blen.value < 12 ? 'an ' : 'a ') + n(+blen.value) + ' berth' };
  const berth = () => {
    const b = +blen.value, d = Math.round((b - LOA) * 10) / 10, a = b < 12 ? 'an ' : 'a ';
    $('#bout').textContent = n(b); $('#water').style.setProperty('--b', b / LOA); $('#water').classList.toggle('over', d < 0); blen.style.setProperty('--f', (b - 11) / 5);
    $('#verdict').textContent = d < 0 ? `At 13.5\u00a0m she sticks out ${n(-d)} past ${a}${n(b)} berth.` : d ? `At 13.5\u00a0m she fits ${a}${n(b)} berth with ${n(d)} to spare.` : 'At 13.5\u00a0m she fills a 13.5\u00a0m berth exactly.'; carry();
  };
  blen.addEventListener('input', berth); berth();
  const eng = () => {
    st.eng = +$('#eng input:checked').value; $('#engo').innerHTML = st.eng == 1 ? '<b>27 knots</b> Single Volvo D8, 600&nbsp;hp' : '<b>32 knots</b> Twin Volvo D6, 440&nbsp;hp each'; carry(); dispatchEvent(new Event('at43'));
  };
  $('#eng').addEventListener('change', eng); eng();
    $('#form').addEventListener('submit', e => {
    e.preventDefault(); const w = $('#form').elements.want.value;
    location.href = 'mailto:nigel@allantongsboatbuilders.co.nz?subject=' + encodeURIComponent('Elite AT43: ' + w) + '&body=' + encodeURIComponent(`Hi Nigel,\n\nI'd like to ${w}.\n\nEngines: ${st.eng == 1 ? 'single Volvo D8, 600 hp' : 'twin Volvo D6, 440 hp each'}\nOur berth: ${(+blen.value).toFixed(1)} m\n\nMy phone number: \n\nThanks,\n`);
  });

})();
// The change: a wave runs up over the picture and brings the next one, with foam along its edge.
const PV = {
  d: 1800, w: .5,
  swap({ box, a, b, W, H, mv, el, copy }) {
    const x0 = W * .5, w = W * 2, A = Math.min(W, H) * .085, L = W * (W > H ? .5 : .95), h = H + A * 4, N = 40;
    // one crest after another, steeper on one side
    const shape = (p, k) => { let d = `M0 ${h + A * 3}L0 ${A * 2}`; for (let x = 0; x <= w; x += w / 130) { const u = 2 * Math.PI * x / L + p; d += `L${x.toFixed(1)} ${(A * 2 + k * A * (Math.sin(u + .55 * Math.sin(u)) + .28 * Math.sin(u * 2.3 + p))).toFixed(1)}`; } return d + `L${w} ${h + A * 3}Z`; };
    const io = v => v < .5 ? 2 * v * v : 1 - 2 * (1 - v) ** 2, y = v => H + A * 1.5 - (H + A * 6) * io(Math.min(1, Math.max(0, v))), x = v => Math.sin(v * Math.PI * 1.5) * W * .13;
    const keys = f => Array.from({ length: N + 1 }, (_, j) => ({ transform: f(j / N), offset: j / N }));
    const band = (lag, p, k, css, up) => { const e = el('fxl', box, `left:${-x0}px;top:${-A * 2}px;width:${w}px;height:${h + A * 3}px;clip-path:path('${shape(p, k)}');${css}`); mv(e, keys(v => `translate(${x(v) * (1 + lag)}px,${y(v) - up}px)`)); return e; };
    band(.55, 1.3, 1.05, 'background:linear-gradient(rgba(214,246,244,.75),rgba(40,150,160,.5) 30%)', A * 1.05);
    band(.25, .5, 1.02, 'background:linear-gradient(rgba(240,253,252,.9),rgba(24,120,136,.72) 26%)', A * .5);
    band(0, 0, 1, 'background:#fff', A * .13);
    const o = band(0, 0, 1, '', 0), i = el('fxh', o); copy(b, i, x0, A * 2);
    mv(i, keys(v => `translate(${-x(v)}px,${-y(v)}px)`));
    return a;
  }
};

// Photo version: one full-screen photograph per stop. Scrolling, the buttons, a sideways swipe or a tap on the picture bring the next one.
// How it changes is the site's own PV.swap: it puts the moving pieces into box and returns the scene that lies underneath; going back plays the same thing backwards.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], { min, max, abs, round } = Math;
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches, show = $('.pv'), wall = $('.pw', show), SC = $$('.ps', wall), SAY = $$('.py>*', show), TB = $$('[data-go]', show);
  const N = SC.length - 1, D = PV.d || 1100, EZ = 'cubic-bezier(.66,0,.2,1)';
  let cur = 0, want = 0, busy = false, hold = null, ht = 0, drift = [];
  const el = (c, p, css = '', html = '') => { const e = document.createElement('div'); e.className = c; e.style.cssText = css; e.innerHTML = html; p?.append(e); return e; };
  const poly = P => `polygon(${P.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;

  function prep(a, b, back) {
    const W = wall.clientWidth, H = wall.clientHeight, A = [], box = el('fx');
    box.setAttribute('aria-hidden', 'true');
    // a second copy of a whole scene, in the state it is in now
    const copy = (s, p, x = 0, y = 0) => {
      const c = s.cloneNode(true), t = getComputedStyle($('img', s)).transform;
      c.classList.add('on'); c.style.cssText += `;inset:auto;left:${x}px;top:${y}px;width:${W}px;height:${H}px`;
      $$('img', c).forEach(i => { i.style.transform = t; }); p?.append(c); return c;
    };
    // mv(piece, from, to, start 0..1, end 0..1, easing) or mv(piece, whole list of keyframes)
    const mv = (e, f, to, t0 = 0, t1 = 1, ez = EZ) => {
      let K = f;
      if (!Array.isArray(f)) { K = [{ ...f, offset: 0 }]; if (t0) K.push({ ...f, offset: t0 }); K.at(-1).easing = ez; K.push({ ...to, offset: t1 }); if (t1 < 1) K.push({ ...to, offset: 1 }); }
      A.push(e.animate(K, { duration: D, fill: 'both', direction: back ? 'reverse' : 'normal' })); return e;
    };
    // a window of radius R (css gives its shape) that moves and grows over the picture while scene b stands still behind it; f(0..1) gives x, y from the middle and the scale
    const iris = (R, css, f, t0 = 0, t1 = 1) => {
      const k0 = 2 * R / min(W, H), w = el('fxl', box, `left:${W / 2 - R}px;top:${H / 2 - R}px;width:${2 * R}px;height:${2 * R}px;${css}`), i = el('fxh', w), n = 44, K = [], L = [];
      copy(b, i, W / 2 * -1 + R, H / 2 * -1 + R);
      for (let j = 0; j <= n; j++) {
        const { x = 0, y = 0, s } = f(j / n), g = min(1, s * k0), o = t0 + (t1 - t0) * j / n;
        K.push({ transform: `translate(${x}px,${y}px) scale(${s})`, offset: o }); L.push({ transform: `scale(${min(k0, 1 / s)}) translate(${-x * g}px,${-y * g}px)`, offset: o });
      }
      [K, L].forEach(q => { if (t0) q.unshift({ ...q[0], offset: 0 }); if (t1 < 1) q.push({ ...q.at(-1), offset: 1 }); });
      mv(w, K); mv(i, L); return w;
    };
    // for coverings: scene a is there until the middle, then it is gone
    const till = (t = .5) => mv(copy(a, box), [{ opacity: 1, offset: 0 }, { opacity: 1, offset: t }, { opacity: 0, offset: t }, { opacity: 0, offset: 1 }]);
    const under = PV.swap({ box, a, b, W, H, P: W < H, copy, mv, el, poly, till, iris });
    if (!back && under == b) {
      $$('img', b).forEach(i => mv(i, { transform: 'scale(1.12)' }, { transform: 'none' }, .1, 1, 'cubic-bezier(.2,.6,.2,1)'));
      $$('.pt', b).forEach((e, i) => mv(e, { translate: '0 .4em', opacity: 0 }, { translate: '0 0', opacity: 1 }, min(.6, (PV.w ?? .4) + .08 * i), 1, 'cubic-bezier(.2,.7,.2,1)'));
    }
    return { box, A, under };
  }
  async function swing(a, b, back) {
    const { box, A, under } = prep(a, b, back);
    under.classList.add('on'); wall.append(box); (under == b ? a : b).classList.remove('on');
    await Promise.all(A.map(x => x.finished));
    (back ? a : b).classList.add('on'); (back ? b : a).classList.remove('on'); A.forEach(x => x.cancel()); box.remove();
  }
  const ready = s => Promise.race([Promise.all($$('img', s).map(m => { m.loading = 'eager'; return m.decode().catch(() => { }); })), new Promise(r => setTimeout(r, 900))]);
  const ui = i => {
    show.dataset.i = i;
    const s = SC[i].style;
    document.documentElement.style.setProperty('--hk', s.getPropertyValue('--h') || s.getPropertyValue('--k'));
    SAY.forEach((e, k) => e.classList.toggle('on', k == i));
    TB.forEach(e => e.setAttribute('aria-pressed', e.dataset.go == i));
    dispatchEvent(new CustomEvent('stop', { detail: i }));
  };
  // while a picture stands still the camera moves in a little
  const live = () => { drift.forEach(d => d.cancel()); if (!RM) drift = $$('img', SC[cur]).map(i => i.animate([{ transform: 'none' }, { transform: 'scale(1.05)' }], { duration: 9000, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'forwards' })); };
  async function go(i) {
    want = i; ui(i); if (busy) return; busy = true;
    while (cur != want) {
      const a = cur, b = want;
      await ready(SC[b]);
      if (!RM) await swing(SC[min(a, b)], SC[max(a, b)], b < a);
      cur = b; SC.forEach((s, k) => s.classList.toggle('on', k == b)); live();
    }
    busy = false;
  }
  const span = () => show.offsetHeight - innerHeight, at = () => round(min(1, max(0, (scrollY - show.offsetTop) / span())) * N);
  // a button goes straight to its picture; the scroll position follows without playing the ones in between
  const jump = i => {
    hold = show.offsetTop + span() * i / N; clearTimeout(ht); ht = setTimeout(() => { hold = null; }, 1800);
    scrollTo({ top: hold, behavior: RM ? 'instant' : 'smooth' }); go(i);
  };
  addEventListener('scroll', () => {
    if (hold != null) { if (abs(scrollY - hold) < 3) hold = null; return; }
    const i = at(); if (i != want) go(i);
  }, { passive: true });
  ['wheel', 'touchstart'].forEach(e => addEventListener(e, () => { hold = null; }, { passive: true }));
  TB.forEach(b => b.addEventListener('click', () => jump(+b.dataset.go)));
  let x0 = 0, y0 = 0;
  wall.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
  wall.addEventListener('pointerup', e => {
    if (e.button || e.target.closest('a,button,label')) return;
    const x = e.clientX - x0, y = e.clientY - y0, i = abs(x) > 44 && abs(x) > 1.4 * abs(y) ? want - Math.sign(x) : abs(x) + abs(y) < 9 ? want + 1 : want;
    if (i != want && i >= 0 && i <= N) jump(i);
  });
  // the first time such layers are drawn costs a hitch: draw the middle of one change once, almost transparent, right after loading
  addEventListener('load', async () => {
    for (const s of SC) await ready(s);
    if (RM || busy || cur) return;
    const { box, A } = prep(SC[0], SC[1]);
    box.style.opacity = .004;
    A.forEach(x => { if (box.contains(x.effect.target)) { x.pause(); x.currentTime = D * .45; } else x.cancel(); });
    wall.append(box); setTimeout(() => { A.forEach(x => x.cancel()); box.remove(); }, 250);
  });
  ui(0); live(); if (at()) go(at());
})();
