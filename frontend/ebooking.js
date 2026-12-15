document.addEventListener('DOMContentLoaded', () => {
  const { cities, store } = WEBO;
  const form = document.getElementById('search-form');
  const from = form.from, to = form.to, dep = form.departure, ret = form.return;
  const today = new Date().toISOString().slice(0, 10);
  dep.min = ret.min = today;

  // City autocomplete
  document.querySelectorAll('[data-city-input]').forEach(input => {
    const list = input.parentElement.querySelector('.city-suggestions');
    const render = () => {
      const q = input.value.trim().toLowerCase();
      const hits = cities.filter(c => !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().startsWith(q)).slice(0, 8);
      list.replaceChildren(...hits.map(c => {
        const li = document.createElement('li');
        li.textContent = `${c.name} (${c.code})`;
        li.addEventListener('mousedown', e => { e.preventDefault(); input.value = c.name; list.classList.remove('show'); });
        return li;
      }));
      list.classList.toggle('show', hits.length > 0);
    };
    input.addEventListener('input', render);
    input.addEventListener('focus', render);
    input.addEventListener('blur', () => list.classList.remove('show'));
  });

  // Prefill: URL (?to=Venice from the home page) > last saved search
  const P = new URLSearchParams(location.search);
  const saved = store.get('search', {});
  from.value = P.get('from') || saved.from || '';
  to.value = P.get('to') || '';
  if (saved.departure >= today) dep.value = saved.departure;
  form.passengers.value = saved.passengers || '1';
  form.class.value = saved.class || 'economy';

  // Trip type: no return date for one-way
  const syncTrip = () => {
    const oneWay = form.trip.value === 'oneway';
    ret.disabled = oneWay;
    if (oneWay) ret.value = '';
  };
  form.querySelectorAll('[name=trip]').forEach(r => r.addEventListener('change', syncTrip));
  dep.addEventListener('change', () => { ret.min = dep.value || today; });
  syncTrip();

  // Popular destination cards fill the "To" field
  document.querySelectorAll('[data-city]').forEach(card => card.addEventListener('click', () => {
    to.value = card.dataset.city;
    setTimeout(() => (from.value ? dep : from).focus({ preventScroll: true }), 400);
  }));

  form.addEventListener('submit', e => {
    to.setCustomValidity(WEBO.findCity(from.value).code === WEBO.findCity(to.value).code ? 'Departure and destination must differ.' : '');
    if (ret.value && ret.value < dep.value) { e.preventDefault(); ret.setCustomValidity('Return must be after departure.'); ret.reportValidity(); return; }
    ret.setCustomValidity('');
    if (!form.checkValidity()) return;
    store.set('search', Object.fromEntries(new FormData(form)));
  });
  to.addEventListener('input', () => to.setCustomValidity(''));
});