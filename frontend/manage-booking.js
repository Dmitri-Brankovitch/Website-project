// Customer booking lookup.
// Contract: GET /api/bookings?reference=XXXX returns an ARRAY (0 or 1 items), each booking has
// its flight populated in booking.flight. There is no last-name check on the server, so the UI
// looks up by reference only.
document.addEventListener('DOMContentLoaded', () => {
  const { fmtDate } = WEBO;
  const $ = id => document.getElementById(id);

  const form = $('booking-form');
  const input = $('reference');
  const submitBtn = form.querySelector('button[type="submit"]');
  const stateBox = $('lookup-state');
  const results = $('booking-results');

  const money = n => 'EGP ' + Number(n).toLocaleString('en-US');
  const isConfirmed = b => String(b.status || '').toLowerCase() === 'confirmed';

  let requestId = 0; // ignore responses from older searches

  const fill = (dl, rows) => dl.replaceChildren(...rows.flatMap(([k, v, cls]) => {
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = k;
    dd.textContent = v;
    if (cls) dd.className = cls;
    return [dt, dd];
  }));

  function render(b) {
    const f = b.flight;
    const live = isConfirmed(b);
    const total = f ? money(Number(f.price) * Number(b.passengers || 1)) : 'Unavailable';

    const rows = [
      ['Booking Reference', b.reference],
      ['Status', b.status, 'status'],
      ['Passenger', b.passengerName],
      ['Email', b.email]
    ];
    if (b.phone) rows.push(['Phone', b.phone]);
    if (f) {
      rows.push(
        ['Route', `${f.from} → ${f.to}`],
        ['Flight', `${f.airline} ${f.no}`],
        ['Date', f.date ? fmtDate(f.date) : 'Not available'],
        ['Time', `${f.dep} → ${f.arr}`]
      );
    } else {
      rows.push(['Flight', 'Flight details are no longer available']);
    }
    rows.push(['Class', b.seatClass], ['Passengers', b.passengers], ['Total', total]);
    if (b.createdAt) rows.push(['Booked on', b.createdAt]);
    fill($('booking-details'), rows);

    // E-ticket only for a confirmed booking whose flight still exists.
    const showTicket = live && !!f;
    if (showTicket) {
      fill($('eticket-details'), [
        ['Passenger', b.passengerName],
        ['Reference', b.reference],
        ['Flight', `${f.airline} ${f.no}`],
        ['From', f.from],
        ['To', f.to],
        ['Date', f.date ? fmtDate(f.date) : 'Not available'],
        ['Departure', f.dep],
        ['Boarding', 'Gate closes 45 min before departure']
      ]);
    }
    $('eticket').hidden = !showTicket;
    $('booking-card').hidden = false;
    results.hidden = false;
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function lookup(rawRef) {
    const reference = String(rawRef || '').trim().toUpperCase();
    results.hidden = true;

    if (!reference) {
      STATES.error(stateBox, 'Please enter your booking reference.');
      return;
    }

    const id = ++requestId;
    submitBtn.disabled = true;

    await STATES.run(
      stateBox,
      async () => ADAPTERS.toBookingViews(
        await apiFetch('/bookings?reference=' + encodeURIComponent(reference))
      ),
      {
        loadingMessage: 'Looking up your booking...',
        emptyMessage: 'No booking found. Check your reference and try again.',
        errorPrefix: 'Could not look up your booking.',
        // Runs on the first attempt AND when the user presses "Try again".
        onSuccess: views => { if (id === requestId) render(views[0]); }
      }
    );

    if (id !== requestId) return; // a newer search is running
    submitBtn.disabled = false;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    lookup(input.value);
  });

  // Arriving from a fresh booking: manage-booking.html?ref=XXXXXXXXXXXX
  const ref = new URLSearchParams(location.search).get('ref');
  if (ref) {
    input.value = ref.trim().toUpperCase();
    lookup(ref);
  }
});
