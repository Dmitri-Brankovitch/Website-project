document.addEventListener('DOMContentLoaded', () => {
  const { store, findCity, fmtDate } = WEBO;
  const $ = id => document.getElementById(id);
  const P = new URLSearchParams(location.search);
  const saved = store.get('search', {});
  const pick = k => P.get(k) ?? saved[k] ?? '';
  const search = {
    from: pick('from') || 'Cairo', to: pick('to') || 'London', departure: pick('departure'),
    return: pick('return'), passengers: Math.max(1, +pick('passengers') || 1), class: pick('class') || 'economy'
  };
  if (P.has('from')) store.set('search', search);

  const CLASSES = { economy: ['Economy', 1], business: ['Business', 2.6], first: ['First Class', 4] };
  const [classLabel, classMult] = CLASSES[search.class] || CLASSES.economy;
  const from = findCity(search.from), to = findCity(search.to);

  // Summary bar
  const setCity = (id, c) => { const h = $(id); h.textContent = c.name + ' '; const s = document.createElement('span'); s.textContent = c.code; h.append(s); };
  setCity('from-city', from); setCity('to-city', to);
  $('departure-date').textContent = search.departure ? fmtDate(search.departure) : 'Flexible';
  $('return-date').textContent = search.return ? fmtDate(search.return) : 'Not selected';
  $('passenger-count').textContent = `${search.passengers} ${search.passengers > 1 ? 'Adults' : 'Adult'}`;
  $('travel-class').textContent = classLabel;

  // Flight data: same four options as the original page, priced per route and class
  const routeFactor = 0.8 + ([...(from.code + to.code)].reduce((a, c) => a + c.charCodeAt(0), 0) % 60) / 100;
  const BASE = [
    { airline: 'EgyptAir', no: 'MS 985', logo: 'E', color: '#172d50', dep: '09:30', mins: 270, stops: 0, price: 8500, tag: 'BEST VALUE', perk: 'Standard seat selection' },
    { airline: 'British Airways', no: 'BA 154', logo: 'BA', color: '#8b2538', dep: '11:15', mins: 310, stops: 0, price: 10200, tag: 'POPULAR', perk: 'In-flight entertainment' },
    { airline: 'Turkish Airlines', no: 'TK 691', logo: 'T', color: '#c83232', dep: '15:40', mins: 380, stops: 1, price: 7900, tag: 'LOW PRICE', perk: '1 stop included' },
    { airline: 'Lufthansa', no: 'LH 581', logo: 'L', color: '#b88a00', dep: '18:20', mins: 345, stops: 0, price: 11500, tag: 'PREMIUM', perk: 'Premium service' }
  ];
  const toMin = t => +t.slice(0, 2) * 60 + +t.slice(3);
  const hhmm = m => { const d = Math.floor(m / 1440); m %= 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') + (d ? ' +' + d : ''); };
  const flights = BASE.map((f, i) => ({
    ...f, id: i, arr: hhmm(toMin(f.dep) + f.mins),
    price: Math.round(f.price * routeFactor * classMult / 50) * 50,
    slot: toMin(f.dep) < 720 ? 'morning' : toMin(f.dep) < 1080 ? 'afternoon' : 'evening'
  }));

  // Price slider
  const maxPrice = Math.max(...flights.map(f => f.price)), minPrice = Math.min(...flights.map(f => f.price));
  const range = $('price-range');
  range.min = Math.floor(minPrice / 100) * 100; range.max = Math.ceil(maxPrice / 100) * 100; range.value = range.max;

  const money = n => 'EGP ' + n.toLocaleString('en-US');
  const checked = name => [...document.querySelectorAll(`[data-filter=${name}]:checked`)].map(i => i.value);

  function render() {
    const stops = checked('stops'), times = checked('time'), airlines = checked('airline');
    $('price-label').textContent = 'Up to ' + money(+range.value);
    let list = flights.filter(f =>
      (!stops.length || stops.includes(String(Math.min(f.stops, 2)))) &&
      (!times.length || times.includes(f.slot)) &&
      (!airlines.length || airlines.includes(f.airline)) && f.price <= +range.value);
    const sort = $('sort').value;
    if (sort === 'price') list.sort((a, b) => a.price - b.price);
    if (sort === 'duration') list.sort((a, b) => a.mins - b.mins);
    if (sort === 'departure') list.sort((a, b) => toMin(a.dep) - toMin(b.dep));
    $('results-count').textContent = `We found ${list.length} flight${list.length === 1 ? '' : 's'} for your journey.`;
    $('flight-list').innerHTML = list.length ? list.map(f => `
      <article class="flight-card">
        <div class="flight-top">
          <div class="airline"><div class="airline-logo" style="--logo:${f.color}">${f.logo}</div><div><h3>${f.airline}</h3><span>${f.no}</span></div></div>
          <span class="tag">${f.tag}</span>
        </div>
        <div class="flight-middle">
          <div class="flight-time"><h2>${f.dep}</h2><strong>${from.code}</strong><span>${from.airport}</span></div>
          <div class="flight-duration"><span>${Math.floor(f.mins / 60)}h ${f.mins % 60}m</span><div class="flight-line${f.stops ? ' stop' : ''}"></div><small>${f.stops ? f.stops + ' Stop' : 'Non-stop'}</small></div>
          <div class="flight-time"><h2>${f.arr}</h2><strong>${to.code}</strong><span>${to.airport}</span></div>
        </div>
        <div class="flight-bottom">
          <div class="flight-extra"><span>✓ Cabin baggage included</span><span>✓ ${f.perk}</span></div>
          <div class="flight-price"><small>PER PASSENGER</small><h2>${money(f.price)}</h2>
            <button type="button" class="btn btn--light btn--lg" data-select="${f.id}">Select Flight</button></div>
        </div>
      </article>`).join('') : '<p class="empty">No flights match your filters. Try resetting them.</p>';
  }
  document.querySelectorAll('[data-filter]').forEach(i => i.addEventListener('change', render));
  range.addEventListener('input', render);
  $('sort').addEventListener('change', render);
  $('reset-filters').addEventListener('click', e => {
    e.preventDefault();
    document.querySelectorAll('[data-filter]').forEach(i => (i.checked = false));
    range.value = range.max; $('sort').value = 'recommended'; render();
  });

  // Select a flight: new booking (passenger dialog) or change an existing one (?change=REF)
  const changeRef = P.get('change');
  const bookings = () => store.get('bookings', []);
  const changing = changeRef && bookings().find(b => b.ref === changeRef && b.status === 'confirmed');
  if (changing) {
    $('change-banner').hidden = false;
    $('change-banner').textContent = `Changing flight for booking ${changing.ref}. Select a new flight below.`;
  }
  const dialog = $('book-dialog');
  let chosen = null;
  const snapshot = f => ({ airline: f.airline, no: f.no, dep: f.dep, arr: f.arr, mins: f.mins, stops: f.stops, price: f.price, from, to });
  const go = b => (location.href = `manage-booking.html?ref=${b.ref}&last=${encodeURIComponent(b.last)}`);

  $('flight-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-select]');
    if (!btn) return;
    chosen = flights[+btn.dataset.select];
    store.set('selectedFlight', { ...snapshot(chosen), search });
    if (changing) {
      if (!confirm(`Switch to ${chosen.airline} ${chosen.no} at ${chosen.dep}?`)) return;
      const all = bookings(), b = all.find(x => x.ref === changing.ref);
      Object.assign(b, { flight: snapshot(chosen), search, total: chosen.price * search.passengers });
      store.set('bookings', all); go(b);
    } else {
      $('dialog-summary').textContent = `${chosen.airline} ${chosen.no} · ${from.code} → ${to.code} · ${money(chosen.price * search.passengers)} total`;
      dialog.showModal();
    }
  });
  $('dialog-cancel').addEventListener('click', () => dialog.close());
  $('passenger-form').addEventListener('submit', e => {
    e.preventDefault();
    const all = bookings(), chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let ref; do { ref = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join(''); } while (all.some(b => b.ref === ref));
    const b = {
      ref, first: $('firstname').value.trim(), last: $('lastname').value.trim(), email: $('email').value.trim(),
      flight: snapshot(chosen), search, status: 'confirmed', total: chosen.price * search.passengers,
      seat: (10 + Math.floor(Math.random() * 25)) + 'ABCDEF'[Math.floor(Math.random() * 6)], createdAt: new Date().toISOString()
    };
    all.push(b); store.set('bookings', all); go(b);
  });

  render();
});