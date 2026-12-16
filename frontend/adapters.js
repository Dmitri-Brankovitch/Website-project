const ADAPTERS = (() => {
  const F = FIELDS.flight;
  const B = FIELDS.booking;
  const ID = FIELDS.id;

  const PALETTE = ['#172d50', '#8b2538', '#c83232', '#b88a00', '#2d6a4f', '#5a189a'];

  const toMin = t => {
    if (!t || typeof t !== 'string' || t.indexOf(':') === -1) return 0;
    const [h, m] = t.split(':');
    return (+h || 0) * 60 + (+m || 0);
  };

  const duration = (dep, arr) => {
    let d = toMin(arr) - toMin(dep);
    if (d <= 0) d += 1440;
    return d;
  };

  const hoursLabel = mins => `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;

  const slotOf = t => {
    const m = toMin(t);
    return m < 720 ? 'morning' : m < 1080 ? 'afternoon' : 'evening';
  };

  const initials = name => {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return parts.length === 1 ? parts[0].slice(0, 2).toUpperCase() : (parts[0][0] + parts[1][0]).toUpperCase();
  };

  const colorOf = name => {
    const s = String(name || '');
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h + s.charCodeAt(i)) % PALETTE.length;
    return PALETTE[h];
  };

  const dateOnly = v => {
    if (!v) return '';
    const d = new Date(v);
    return isNaN(d) ? '' : d.toISOString().slice(0, 10);
  };

  const dateTimeLabel = v => {
    if (!v) return '';
    const d = new Date(v);
    return isNaN(d) ? '' : d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  function toFlightCard(f) {
    const dep = f[F.departureTime];
    const arr = f[F.arrivalTime];
    const mins = duration(dep, arr);
    return {
      id: f[ID],
      airline: f[F.airline],
      no: f[F.flightNumber],
      logo: initials(f[F.airline]),
      color: colorOf(f[F.airline]),
      from: f[F.origin],
      to: f[F.destination],
      date: dateOnly(f[F.departureDate]),
      dep,
      arr,
      mins,
      durationLabel: hoursLabel(mins),
      stops: 0,
      price: f[F.price],
      seats: f[F.seatsAvailable],
      soldOut: !(f[F.seatsAvailable] > 0),
      slot: slotOf(dep),
      image: f[F.image] || ''
    };
  }

  function toFlightCards(list) {
    return (Array.isArray(list) ? list : []).map(toFlightCard);
  }

  function toFlightDetails(f) {
    return toFlightCard(f);
  }

  function toFlightPayload(form) {
    return {
      [F.flightNumber]: String(form.flightNumber || '').trim(),
      [F.airline]: String(form.airline || '').trim(),
      [F.origin]: String(form.origin || '').trim(),
      [F.destination]: String(form.destination || '').trim(),
      [F.departureDate]: form.departureDate,
      [F.departureTime]: form.departureTime,
      [F.arrivalTime]: form.arrivalTime,
      [F.price]: Number(form.price),
      [F.seatsAvailable]: Number(form.seatsAvailable),
      [F.image]: form.image || ''
    };
  }

  function toFlightForm(f) {
    return {
      flightNumber: f[F.flightNumber] || '',
      airline: f[F.airline] || '',
      origin: f[F.origin] || '',
      destination: f[F.destination] || '',
      departureDate: dateOnly(f[F.departureDate]),
      departureTime: f[F.departureTime] || '',
      arrivalTime: f[F.arrivalTime] || '',
      price: f[F.price] ?? '',
      seatsAvailable: f[F.seatsAvailable] ?? '',
      image: f[F.image] || ''
    };
  }

  function toBookingPayload(form) {
    const body = {
      [B.flight]: form.flightId,
      [B.passengerName]: String(form.passengerName || '').trim(),
      [B.email]: String(form.email || '').trim(),
      [B.passengers]: Number(form.passengers) || 1,
      [B.seatClass]: form.seatClass || 'Economy'
    };
    const phone = String(form.phone || '').trim();
    if (phone) body[B.phone] = phone;
    return body;
  }

  function toBookingView(b) {
    const fl = b[B.flight];
    const flight = fl && typeof fl === 'object' ? toFlightCard(fl) : null;
    return {
      reference: b[B.reference],
      passengerName: b[B.passengerName],
      email: b[B.email],
      phone: b[B.phone] || '',
      passengers: b[B.passengers],
      seatClass: b[B.seatClass],
      status: b[B.status],
      createdAt: dateTimeLabel(b[B.createdAt]),
      flight
    };
  }

  function toBookingViews(list) {
    return (Array.isArray(list) ? list : []).map(toBookingView);
  }

  return {
    toFlightCard,
    toFlightCards,
    toFlightDetails,
    toFlightPayload,
    toFlightForm,
    toBookingPayload,
    toBookingView,
    toBookingViews
  };
})();