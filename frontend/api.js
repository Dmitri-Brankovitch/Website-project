async function apiFetch(path, options = {}) {
  const opts = { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } };
  if (opts.body && typeof opts.body !== 'string') opts.body = JSON.stringify(opts.body);

  let res;
  try {
    res = await fetch(API_BASE + path, opts);
  } catch (e) {
    const err = new Error('Cannot reach the server. Make sure it is running and open this page through http://localhost.');
    err.status = 0;
    throw err;
  }

  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch (e) { data = null; }
  }

  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}