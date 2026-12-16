/* WEBO shared layer: theme, navbar, footer, storage helpers, city data. Load in <head> (no defer). */
(function () {
  const THEME_KEY = 'webo.theme';
  const root = document.documentElement;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('webo.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('webo.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  try { const t = localStorage.getItem(THEME_KEY); if (t) root.dataset.theme = t; } catch (e) {}

  const cities = [
    ['Cairo','CAI','Cairo Airport'],['Alexandria','HBE','Borg El Arab Airport'],['London','LHR','Heathrow Airport'],
    ['Dubai','DXB','Dubai International'],['Istanbul','IST','Istanbul Airport'],['Paris','CDG','Charles de Gaulle'],
    ['Rome','FCO','Fiumicino Airport'],['Jeddah','JED','King Abdulaziz Airport'],['Amsterdam','AMS','Schiphol Airport'],
    ['Venice','VCE','Marco Polo Airport'],['Bangkok','BKK','Suvarnabhumi Airport'],['Amman','AMM','Queen Alia Airport'],
    ['San Francisco','SFO','San Francisco Intl'],['Austin','AUS','Austin-Bergstrom'],['Zurich','ZRH','Zurich Airport'],
    ['Sfax','SFA','Sfax–Thyna Airport'],['Maldives','MLE','Velana Airport'],['Frankfurt','FRA','Frankfurt Airport']
  ].map(([name, code, airport]) => ({ name, code, airport }));

  function findCity(text) {
    const q = String(text || '').trim().toLowerCase();
    const c = cities.find(c => c.name.toLowerCase() === q || c.code.toLowerCase() === q);
    if (c) return c;
    const clean = String(text || '').replace(/[^a-z ]/gi, '').trim();
    return { name: clean || 'Unknown', code: clean.replace(/ /g, '').slice(0, 3).toUpperCase() || '---', airport: 'Airport' };
  }
  const fmtDate = iso => {
    const d = new Date(iso + 'T00:00:00');
    return isNaN(d) ? 'Not selected' : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const LINKS = [
    ['Home', 'index.html'], ['About us', 'index.html#about'], ['Book a Flight', 'ebooking.html'],
    ['Manage Booking', 'manage-booking.html'], ['Manage Flights', 'manage-flights.html'], ['Contact us', 'index.html#contact'], ['Location', 'index.html#location']
  ];
  const page = () => location.pathname.split('/').pop() || 'index.html';

  function markActive(nav) {
    nav.querySelectorAll('.nav__links a').forEach(a => {
      const [file, hash] = a.getAttribute('href').split('#');
      const on = file === page() && (page() !== 'index.html' || '#' + (hash || 'home') === (location.hash || '#home'));
      on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
  }

  function buildNav() {
    const host = document.getElementById('site-header');
    if (!host) return;
    host.outerHTML = `
    <header class="nav">
      <a href="index.html" class="logo" aria-label="WEBO home"><img src="images/logo.png" alt="WEBO" width="36" height="36"></a>
      <nav class="nav__links" aria-label="Main">${LINKS.map(([t, h]) => `<a href="${h}">${t}</a>`).join('')}</nav>
      <div class="nav__actions">
        <button type="button" class="theme-btn" id="theme-btn" title="Switch theme" aria-label="Toggle dark / light mode">
          <span class="icon-moon" aria-hidden="true">☾</span><span class="icon-sun" aria-hidden="true">☀</span>
        </button>
        <a href="ebooking.html" class="btn btn--light">e-ticket Booking</a>
      </div>
    </header>`;
    const nav = document.querySelector('.nav');
    markActive(nav);
    window.addEventListener('hashchange', () => markActive(nav));
    document.getElementById('theme-btn').addEventListener('click', () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      root.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }

  function buildFooter() {
    const host = document.getElementById('site-footer');
    if (!host) return;
    host.outerHTML = `
    <footer class="footer${document.querySelector('.cta') ? '' : ' footer--flat'}">
      <div class="footer__card">
        <a href="index.html" class="logo"><img src="images/logo2.png" alt="WEBO" width="36" height="36"></a>
        <ul><li><a href="index.html">Home</a></li><li><a href="ebooking.html">Book a Flight</a></li><li><a href="manage-booking.html">Manage Booking</a></li><li><a href="manage-flights.html">Manage Flights</a></li></ul>
        <ul><li><a href="index.html#contact">Contact Us</a></li><li><a href="index.html#location">Locations</a></li><li><a href="#">Privacy policy</a></li></ul>
        <div class="footer__contact"><h4>Contact Info</h4><p>📞 +201012345678</p><p>📍 Alexandria, Egypt</p><p>✉ support@webo.com</p></div>
      </div>
      <div class="footer__bar">
        <p>© 2026 Web team project developers Alex University. All Rights Reserved.</p>
        <div class="social"><a href="#" aria-label="LinkedIn">in</a><a href="#" aria-label="Instagram">ig</a><a href="#" aria-label="Facebook">f</a></div>
      </div>
    </footer>`;
  }

  window.WEBO = { store, cities, findCity, fmtDate };
  document.addEventListener('DOMContentLoaded', () => { buildNav(); buildFooter(); });
})();