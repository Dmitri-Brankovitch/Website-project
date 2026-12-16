document.addEventListener('DOMContentLoaded', () => {
  const { fmtDate } = WEBO;
  const $ = id => document.getElementById(id);
  const msg = (text, ok) => {
    $('results-message').textContent = text;
    $('results-message').classList.toggle('success', !!ok);
  };
  const money = n => 'EGP ' + Number(n).toLocaleString('en-US');
  let current = null;

  const CLASS_KEY = { 'Economy': 'economy', 'Business': 'business', 'First Class': 'first' };

  const fill = (dl, rows) =>
    dl.replaceChildren(
      ...rows.flatMap(([k, v, cls]) => {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = k;
        dd.textContent = v;
        if (cls) dd.className = cls;
        return [dt, dd];
      })
    );

  function show(raw) {
    current = raw;
    const view = ADAPTERS.toBookingView(raw);
    const f = view.flight || {};
    const live = view.status === 'Confirmed' || view.status === 'confirmed';

    const route = f.from && f.to ? `${f.from} → ${f.to}` : '—';
    const time = f.dep && f.arr ? `${f.dep} → ${f.arr}` : '—';

    fill($('booking-details'), [
      ['Booking Reference', view.reference],
      ['Status', view.status, 'status'],
      ['Passenger', view.passengerName],
      ['Email', view.email],
      ['Route', route],
      ['Flight', f.airline ? `${f.airline} ${f.no || ''}` : '—'],
      ['Date', f.date ? fmtDate(f.date) : 'Flexible'],
      ['Time', time],
      ['Class', view.seatClass],
      ['Passengers', String(view.passengers)],
      ['Total', money((f.price || 0) * view.passengers)],
    ]);

    fill($('eticket-details'), [
      ['Passenger', view.passengerName],
      ['Reference', view.reference],
      ['Flight', f.airline ? `${f.airline} ${f.no || ''}` : '—'],
      ['Seat', '—'],
      ['From', f.from || '—'],
      ['To', f.to || '—'],
      ['Date', f.date ? fmtDate(f.date) : 'Flexible'],
      ['Departure', f.dep || '—'],
      ['Boarding', 'Gate closes 45 min before departure'],
    ]);

    $('booking-results').hidden = false;
    $('booking-card').hidden = false;
    $('booking-actions').hidden = !live;
    $('eticket').hidden = !live;
    $('booking-results').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function lookup(ref) {
    try {
      const raw = await apiFetch(`/bookings/${encodeURIComponent(ref.trim().toUpperCase())}`);
      msg('Booking found.', true);
      show(raw);
    } catch (err) {
      $('booking-results').hidden = true;
      msg(err.status === 404 ? 'No booking found. Check your reference.' : err.message, false);
    }
  }

  $('booking-form').addEventListener('submit', e => {
    e.preventDefault();
    lookup($('reference').value);
  });

  $('btn-cancel').addEventListener('click', async () => {
    if (!current || !confirm(`Cancel booking ${current.reference}?`)) return;
    try {
      const updated = await apiFetch(`/bookings/${encodeURIComponent(current.reference)}/cancel`, {
        method: 'PATCH',
      });
      msg('Booking cancelled.', true);
      show(updated);
    } catch (err) {
      msg(err.message, false);
    }
  });

  $('btn-change').addEventListener('click', () => {
    if (!current) return;
    const f = ADAPTERS.toFlightCard(current.flight || {});
    const q = new URLSearchParams({
      from: f.from || '',
      to: f.to || '',
      departure: f.date || '',
      passengers: current.passengers || 1,
      class: CLASS_KEY[current.seatClass] || 'economy',
      change: current.reference,
    });
    location.href = 'flight-results.html?' + q;
  });

  const P = new URLSearchParams(location.search);
  if (P.get('ref')) {
    $('reference').value = P.get('ref');
    lookup(P.get('ref'));
  }
});
