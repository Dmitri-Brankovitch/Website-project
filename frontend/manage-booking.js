document.addEventListener('DOMContentLoaded', () => {
  const { store, fmtDate } = WEBO;
  const $ = id => document.getElementById(id);
  const msg = (text, ok) => { $('results-message').textContent = text; $('results-message').classList.toggle('success', !!ok); };
  const money = n => 'EGP ' + Number(n).toLocaleString('en-US');
  const bookings = () => store.get('bookings', []);
  let current = null;

  const fill = (dl, rows) => dl.replaceChildren(...rows.flatMap(([k, v, cls]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = k; dd.textContent = v; if (cls) dd.className = cls;
    return [dt, dd];
  }));

  function show(b) {
    current = b;
    const f = b.flight, s = b.search, live = b.status === 'confirmed';
    const route = `${f.from.name} (${f.from.code}) → ${f.to.name} (${f.to.code})`;
    const time = `${f.dep} → ${f.arr}`;
    fill($('booking-details'), [
      ['Booking Reference', b.ref], ['Status', b.status, 'status'], ['Passenger', `${b.first} ${b.last}`], ['Email', b.email],
      ['Route', route], ['Flight', `${f.airline} ${f.no}`], ['Date', s.departure ? fmtDate(s.departure) : 'Flexible'], ['Time', time],
      ['Class', s.class], ['Passengers', s.passengers], ['Total', money(b.total)]
    ]);
    fill($('eticket-details'), [
      ['Passenger', `${b.first} ${b.last}`], ['Reference', b.ref], ['Flight', `${f.airline} ${f.no}`], ['Seat', b.seat],
      ['From', `${f.from.name} (${f.from.code})`], ['To', `${f.to.name} (${f.to.code})`],
      ['Date', s.departure ? fmtDate(s.departure) : 'Flexible'], ['Departure', f.dep], ['Boarding', 'Gate closes 45 min before departure']
    ]);
    $('booking-results').hidden = false;
    $('booking-card').hidden = false;
    $('booking-actions').hidden = !live;
    $('eticket').hidden = !live;
    $('booking-results').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function lookup(ref, last) {
    const b = bookings().find(x => x.ref === ref.trim().toUpperCase() && x.last.toLowerCase() === last.trim().toLowerCase());
    if (!b) { $('booking-results').hidden = true; msg('No booking found. Check your reference and last name.'); return; }
    msg(b.status === 'cancelled' ? 'This booking has been cancelled.' : 'Booking found.', b.status !== 'cancelled');
    show(b);
  }

  $('booking-form').addEventListener('submit', e => { e.preventDefault(); lookup($('reference').value, $('lastname').value); });

  $('btn-cancel').addEventListener('click', () => {
    if (!current || !confirm(`Cancel booking ${current.ref}? This cannot be undone.`)) return;
    const all = bookings(), b = all.find(x => x.ref === current.ref);
    b.status = 'cancelled'; store.set('bookings', all);
    msg('Booking cancelled.', true); show(b);
  });

  $('btn-change').addEventListener('click', () => {
    const { from, to } = current.flight, s = current.search;
    const q = new URLSearchParams({ from: from.name, to: to.name, departure: s.departure || '', return: s.return || '', passengers: s.passengers, class: s.class, change: current.ref });
    location.href = 'flight-results.html?' + q;
  });

  // Arrive from a fresh booking / change: ?ref=XXXXXX&last=Name
  const P = new URLSearchParams(location.search);
  if (P.get('ref') && P.get('last')) {
    $('reference').value = P.get('ref'); $('lastname').value = P.get('last');
    lookup(P.get('ref'), P.get('last'));
  }
});