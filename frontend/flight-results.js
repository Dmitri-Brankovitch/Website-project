document.addEventListener('DOMContentLoaded', async () => {
  const { store, findCity, fmtDate } = WEBO;
  const $ = id => document.getElementById(id);
  const P = new URLSearchParams(location.search);
  const saved = store.get('search', {});
  const pick = k => P.get(k) ?? saved[k] ?? '';

  const search = {
    from: pick('from') || 'Cairo',
    to: pick('to') || 'London',
    departure: pick('departure'),
    return: pick('return'),
    passengers: Math.max(1, +pick('passengers') || 1),
    class: pick('class') || 'economy',
  };
  if (P.has('from')) store.set('search', search);

  const CLASSES = {
    economy: ['Economy', 1],
    business: ['Business', 2.6],
    first: ['First Class', 4],
  };
  // Accept both keys ("economy") and labels ("Economy", "First Class")
  const normalizeClass = v => {
    const s = String(v || '').toLowerCase().replace(/\s+/g, '');
    if (s === 'first' || s === 'firstclass') return 'first';
    if (s === 'business') return 'business';
    return 'economy';
  };
  const classKey = normalizeClass(search.class);
  const [classLabel, classMult] = CLASSES[classKey];
  const from = findCity(search.from);
  const to = findCity(search.to);

  const setCity = (id, c) => {
    const h = $(id);
    h.textContent = c.name + ' ';
    const s = document.createElement('span');
    s.textContent = c.code;
    h.append(s);
  };
  setCity('from-city', from);
  setCity('to-city', to);
  $('departure-date').textContent = search.departure ? fmtDate(search.departure) : 'Flexible';
  $('return-date').textContent = search.return ? fmtDate(search.return) : 'Not selected';
  $('passenger-count').textContent = `${search.passengers} ${search.passengers > 1 ? 'Adults' : 'Adult'}`;
  $('travel-class').textContent = classLabel;

  let flights = [];
  const listEl = $('flight-list');

  async function loadFlights() {
    const qs = new URLSearchParams();
    if (search.from) qs.set('origin', search.from);
    if (search.to) qs.set('destination', search.to);
    const url = '/flights' + (qs.toString() ? '?' + qs.toString() : '');

    const raw = await STATES.run(listEl, () => apiFetch(url), {
      loadingMessage: 'Loading flights...',
      emptyMessage: 'No flights found for this route in the database. Try Cairo → London.',
      errorPrefix: 'Could not load flights:',
    });
    if (!raw) return;
    flights = ADAPTERS.toFlightCards(raw).map(f => ({
      ...f,
      adjustedPrice: Math.round((f.price * classMult) / 50) * 50,
    }));
    buildAirlineFilters();
    setupRange();
    render();
  }

  // Build airline checkboxes dynamically from the flights we actually loaded
  function buildAirlineFilters() {
    const host = $('airline-filter');
    if (!host) return;
    host.querySelectorAll('label').forEach(l => l.remove());
    const airlines = [...new Set(flights.map(f => f.airline))].sort();
    airlines.forEach(a => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.dataset.filter = 'airline';
      input.value = a;
      input.addEventListener('change', render);
      label.append(input, ' ' + a);
      host.appendChild(label);
    });
  }

  function setupRange() {
    if (!flights.length) return;
    const maxPrice = Math.max(...flights.map(f => f.adjustedPrice));
    const minPrice = Math.min(...flights.map(f => f.adjustedPrice));
    const range = $('price-range');
    range.min = Math.floor(minPrice / 100) * 100;
    range.max = Math.ceil(maxPrice / 100) * 100;
    range.value = range.max;
  }

  const money = n => 'EGP ' + Number(n).toLocaleString('en-US');
  const checked = name =>
    [...document.querySelectorAll(`[data-filter=${name}]:checked`)].map(i => i.value);

  const toMin = t => {
    if (!t || t.indexOf(':') === -1) return 0;
    const [h, m] = t.split(':');
    return (+h || 0) * 60 + (+m || 0);
  };

  function render() {
    const stops = checked('stops');
    const times = checked('time');
    const airlines = checked('airline');
    const maxPrice = +$('price-range').value;
    $('price-label').textContent = 'Up to ' + money(maxPrice);

    let list = flights.filter(
      f =>
        (!stops.length || stops.includes(String(Math.min(f.stops, 2)))) &&
        (!times.length || times.includes(f.slot)) &&
        (!airlines.length || airlines.includes(f.airline)) &&
        f.adjustedPrice <= maxPrice
    );

    const sort = $('sort').value;
    if (sort === 'price') list.sort((a, b) => a.adjustedPrice - b.adjustedPrice);
    if (sort === 'duration') list.sort((a, b) => a.mins - b.mins);
    if (sort === 'departure') list.sort((a, b) => toMin(a.dep) - toMin(b.dep));

    $('results-count').textContent = `We found ${list.length} flight${list.length === 1 ? '' : 's'} for your journey.`;
    listEl.innerHTML = list.length
      ? list
          .map(
            f => `
      <article class="flight-card">
        <div class="flight-top">
          <div class="airline"><div class="airline-logo" style="--logo:${f.color}">${f.logo}</div><div><h3>${f.airline}</h3><span>${f.no}</span></div></div>
          <span class="tag">${f.tag || 'AVAILABLE'}</span>
        </div>
        <div class="flight-middle">
          <div class="flight-time"><h2>${f.dep}</h2><strong>${from.code}</strong><span>${from.airport}</span></div>
          <div class="flight-duration"><span>${f.durationLabel}</span><div class="flight-line${f.stops ? ' stop' : ''}"></div><small>${f.stops ? f.stops + ' Stop' : 'Non-stop'}</small></div>
          <div class="flight-time"><h2>${f.arr}</h2><strong>${to.code}</strong><span>${to.airport}</span></div>
        </div>
        <div class="flight-bottom">
          <div class="flight-extra"><span>✓ Cabin baggage included</span><span>✓ ${f.perk || 'Standard fare'}</span></div>
          <div class="flight-price"><small>PER PASSENGER</small><h2>${money(f.adjustedPrice)}</h2>
            <button type="button" class="btn btn--light btn--lg" data-select="${f.id}">Select Flight</button></div>
        </div>
      </article>`
          )
          .join('')
      : '<p class="empty">No flights match your filters. Try resetting them.</p>';
  }

  document.querySelectorAll('[data-filter]').forEach(i => i.addEventListener('change', render));
  $('price-range').addEventListener('input', render);
  $('sort').addEventListener('change', render);
  $('reset-filters').addEventListener('click', e => {
    e.preventDefault();
    document.querySelectorAll('[data-filter]').forEach(i => (i.checked = false));
    setupRange();
    $('sort').value = 'recommended';
    render();
  });

  const dialog = $('book-dialog');
  let chosen = null;

  $('flight-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-select]');
    if (!btn) return;
    chosen = flights.find(f => f.id === btn.dataset.select);
    if (!chosen) return;
    $('dialog-summary').textContent = `${chosen.airline} ${chosen.no} · ${from.code} → ${to.code} · ${money(chosen.adjustedPrice * search.passengers)} total`;
    dialog.showModal();
  });

  $('dialog-cancel').addEventListener('click', () => dialog.close());

  $('passenger-form').addEventListener('submit', async e => {
    e.preventDefault();
    const first = $('firstname').value.trim();
    const last = $('lastname').value.trim();
    const email = $('email').value.trim();

    const payload = ADAPTERS.toBookingPayload({
      flightId: chosen.id,
      passengerName: `${first} ${last}`.trim(),
      email,
      phone: '',
      passengers: search.passengers,
      seatClass: classLabel,
    });

    try {
      const savedBooking = await apiFetch('/bookings', {
        method: 'POST',
        body: payload,
      });
      dialog.close();
      location.href = `manage-booking.html?ref=${encodeURIComponent(savedBooking.reference)}`;
    } catch (err) {
      alert('Could not save booking: ' + err.message);
    }
  });

  await loadFlights();
});
