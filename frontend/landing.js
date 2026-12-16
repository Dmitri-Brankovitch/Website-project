
document.addEventListener('DOMContentLoaded', async () => {
  const flightsContainer = document.getElementById('cheapest-flights');

  if (!flightsContainer) return;

  const API_BASE =
    typeof window.API_BASE === 'string' ? window.API_BASE : '';

  const escapeHTML = value =>
    String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);

  const formatPrice = price =>
    'EGP ' + Number(price).toLocaleString('en-US');

  try {
    const response = await fetch(`${API_BASE}/api/flights`);

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const flights = await response.json();

    if (!Array.isArray(flights)) {
      throw new Error('Invalid flights response');
    }

    if (flights.length === 0) {
      flightsContainer.innerHTML =
        '<p>No flights available right now.</p>';
      return;
    }

    // Display the cheapest 10 flights in the existing section.
    const selectedFlights = [...flights]
      .sort((a, b) => Number(a.price) - Number(b.price))
      .slice(0, 10);

    flightsContainer.innerHTML = selectedFlights.map(flight => {
      const destination = escapeHTML(flight.destination);
      const airline = escapeHTML(flight.airline);
      const price = Number(flight.price);
      const image = escapeHTML(
        flight.image || 'images/hero.jpg'
      );

      return `
        <a class="stamp" href="flight-results.html?origin=${encodeURIComponent(flight.origin || '')}&destination=${encodeURIComponent(flight.destination || '')}">
          <img src="${image}" alt="${destination}" loading="lazy">
          <span>
            <strong>${destination}</strong>
            <small>${airline}</small>
            <strong>${formatPrice(price)}</strong>
          </span>
        </a>
      `;
    }).join('');

  } catch (error) {
    console.error('Unable to load flights:', error);

    flightsContainer.innerHTML =
      '<p>Unable to load flights right now. Please try again later.</p>';
  }
});
