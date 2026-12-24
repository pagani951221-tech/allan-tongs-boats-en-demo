// The parts that work without the 3D: berth check, engine choice, email draft.
(() => {
  const $ = s => document.querySelector(s), n = v => v.toFixed(1) + '\u00a0m', LOA = 13.5;
  // what is ticked counts, also when the browser brings old choices back
  const st = window.AT43 = { eng: +$('#eng input:checked').value, day: +$('#day input:checked').value };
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
  $('#day').addEventListener('change', e => { st.day = +e.target.value; dispatchEvent(new Event('at43')) });
  $('#form').addEventListener('submit', e => {
    e.preventDefault(); const w = $('#form').elements.want.value;
    location.href = 'mailto:nigel@allantongsboatbuilders.co.nz?subject=' + encodeURIComponent('Elite AT43: ' + w) + '&body=' + encodeURIComponent(`Hi Nigel,\n\nI'd like to ${w}.\n\nEngines: ${st.eng == 1 ? 'single Volvo D8, 600 hp' : 'twin Volvo D6, 440 hp each'}\nOur berth: ${(+blen.value).toFixed(1)} m\n\nMy phone number: \n\nThanks,\n`);
  });
  // until the 3D runs, the stills follow the scroll the same way
  const li = [...document.querySelectorAll('.caps li')], hero = $('.hero');
  const is = c => document.documentElement.classList.contains(c); // lenis writes its own classes there too
  const early = () => {
    if (is('live')) { li[0].classList.remove('on'); return removeEventListener('scroll', early) }
    const r = $('.show').getBoundingClientRect(), n = li.length - 1, x = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))) * (n + .6), i = Math.min(n, Math.floor(x + .38));
    li.forEach((e, k) => e.classList.toggle('on', k == i)); hero.classList.toggle('on', !i);
  };
  if (is('wait')) { addEventListener('scroll', early, { passive: true }); early() }
  // solid ground under the menu once the pictures are behind it
  const head = $('#head'), show = $('.show'), f = () => head.classList.toggle('solid', show.getBoundingClientRect().bottom < innerHeight - 30);
  addEventListener('scroll', f, { passive: true }); f();
})();
