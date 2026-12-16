
document.addEventListener('DOMContentLoaded', async () => {
  const { store, findCity, fmtDate } = WEBO;
  const $ = id => document.getElementById(id);

  const params = new URLSearchParams(location.search);
  const saved = store.get('search', {});

  const pick = (key, alternative) =>
    params.get(key) ??
    params.get(alternative) ??
    saved[key] ??
    '';

  const search = {
    from: pick('origin', 'from') || 'Cairo',
    to: pick('destination', 'to') || 'London',
    departure: pick('departure') || '',
    return: pick('return') || '',
    passengers: Math.max(1, Number(pick('passengers')) || 1),
    class: pick('class') || 'economy'
  };

  if (params.has('from') || params.has('origin')) {
    store.set('search', search);
  }

  const API_BASE =
    typeof window.API_BASE === 'string'
      ? window.API_BASE.replace(/\/$/, '')
      : '';

  const from = findCity(search.from);
  const to = findCity(search.to);

  // Search summary
  const setCity = (id, city) => {
    const element = $(id);
    if (!element) return;

    element.textContent = city.name + ' ';

    const code = document.createElement('span');
    code.textContent = city.code;
    element.appendChild(code);
  };

  setCity('from-city', from);
  setCity('to-city', to);

  $('departure-date').textContent =
    search.departure ? fmtDate(search.departure) : 'Flexible';

  $('return-date').textContent =
    search.return ? fmtDate(search.return) : 'Not selected';

  $('passenger-count').textContent =
    `${search.passengers} ${search.passengers > 1 ? 'Adults' : 'Adult'}`;

  const classNames = {
    economy: 'Economy',
    business: 'Business',
    first: 'First Class'
  };

  $('travel-class').textContent =
    classNames[search.class] || 'Economy';

  const flightList = $('flight-list');
  const resultsCount = $('results-count');
  const range = $('price-range');

  const money = price =>
    'EGP ' + Number(price).toLocaleString('en-US');

  const toMinutes = time => {
    if (!time || !/^\d{2}:\d{2}$/.test(time)) return null;

    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const escapeHTML = value =>
    String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);

  let flights = [];

  function showMessage(message) {
    resultsCount.textContent = message;
    flightList.innerHTML =
      `<p class="empty">${escapeHTML(message)}</p>`;
  }

  // Load all matching flights from API
  async function loadFlights() {
    flightList.innerHTML =
      '<p class="empty">Loading flights...</p>';

    try {
      const query = new URLSearchParams({
        origin: search.from,
        destination: search.to
      });

      const response = await fetch(
        `${API_BASE}/api/flights?${query.toString()}`
      );

      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error('API response is not an array.');
      }

      flights = data;

      if (flights.length === 0) {
        showMessage('No flights found matching your search.');
        return;
      }

      // Configure price filter
      const prices = flights
        .map(flight => Number(flight.price))
        .filter(Number.isFinite);

      if (prices.length > 0 && range) {
        const minPrice = Math.floor(Math.min(...prices));
        const maxPrice = Math.ceil(Math.max(...prices));

        range.min = minPrice;
        range.max = maxPrice;
        range.value = maxPrice;

        $('price-label').textContent =
          'Up to ' + money(maxPrice);
      }

      renderFlights();

    } catch (error) {
      console.error('Error loading flights:', error);

      showMessage(
        'Unable to load flights. Please check the server connection.'
      );
    }
  }

  function getSelectedAirlines() {
    return [
      ...document.querySelectorAll(
        '[data-filter="airline"]:checked'
      )
    ].map(input => input.value);
  }

  // Render every matching flight
  function renderFlights() {
    const selectedAirlines = getSelectedAirlines();
    const maxPrice = range ? Number(range.value) : Infinity;

    let filteredFlights = flights.filter(flight => {
      const price = Number(flight.price);

      const matchesAirline =
        selectedAirlines.length === 0 ||
        selectedAirlines.includes(flight.airline);

      const matchesPrice =
        Number.isFinite(price) && price <= maxPrice;

      return matchesAirline && matchesPrice;
    });

    const sort = $('sort')?.value || 'recommended';

    if (sort === 'price') {
      filteredFlights.sort(
        (a, b) => Number(a.price) - Number(b.price)
      );
    }

    if (sort === 'departure') {
      filteredFlights.sort(
        (a, b) =>
          (toMinutes(a.departureTime) ?? 0) -
          (toMinutes(b.departureTime) ?? 0)
      );
    }

    resultsCount.textContent =
      `We found ${filteredFlights.length} flight${filteredFlights.length === 1 ? '' : 's'} for your journey.`;

    if (filteredFlights.length === 0) {
      flightList.innerHTML =
        '<p class="empty">No flights match your filters. Try resetting them.</p>';
      return;
    }

    // No slice or limit: display all filtered flights
    flightList.innerHTML = filteredFlights.map(flight => {
      const id = encodeURIComponent(flight._id);
      const airline = escapeHTML(flight.airline);
      const flightNumber = escapeHTML(flight.flightNumber);
      const departureTime = escapeHTML(flight.departureTime);
      const arrivalTime = escapeHTML(flight.arrivalTime);
      const origin = escapeHTML(flight.origin);
      const destination = escapeHTML(flight.destination);
      const price = Number(flight.price);
      const seats = Number(flight.seatsAvailable);

      const logo = airline.charAt(0).toUpperCase();

      return `
        <article class="flight-card">
          <div class="flight-top">
            <div class="airline">
              <div class="airline-logo">${logo}</div>
              <div>
                <h3>${airline}</h3>
                <span>${flightNumber}</span>
              </div>
            </div>
          </div>

          <div class="flight-middle">
            <div class="flight-time">
              <h2>${departureTime}</h2>
              <strong>${origin}</strong>
            </div>

            <div class="flight-duration">
              <div class="flight-line"></div>
              <small>Flight</small>
            </div>

            <div class="flight-time">
              <h2>${arrivalTime}</h2>
              <strong>${destination}</strong>
            </div>
          </div>

          <div class="flight-bottom">
            <div class="flight-extra">
              <span>✓ ${Number.isFinite(seats) ? seats : 0} seats available</span>
              <span>✓ ${escapeHTML(flightNumber)}</span>
            </div>

            <div class="flight-price">
              <small>PER PASSENGER</small>
              <h2>${money(price)}</h2>

              <a
                class="btn btn--light btn--lg"
                href="flight-details.html?id=${id}"
              >
                View Details
              </a>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  // Airline filters
  document.querySelectorAll('[data-filter="airline"]')
    .forEach(input => {
      input.addEventListener('change', renderFlights);
    });

  if (range) {
    range.addEventListener('input', () => {
      if ($('price-label')) {
        $('price-label').textContent =
          'Up to ' + money(range.value);
      }

      renderFlights();
    });
  }

  $('sort')?.addEventListener('change', renderFlights);

  // Reset filters
  $('reset-filters')?.addEventListener('click', event => {
    event.preventDefault();

    document.querySelectorAll('[data-filter="airline"]')
      .forEach(input => {
        input.checked = false;
      });

    if (range) {
      range.value = range.max;
      $('price-label').textContent =
        'Up to ' + money(range.max);
    }

    if ($('sort')) {
      $('sort').value = 'recommended';
    }

    renderFlights();
  });

  await loadFlights();
});
