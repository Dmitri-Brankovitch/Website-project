const STATES = (() => {
  let styled = false;

  function injectStyle() {
    if (styled) return;
    styled = true;
    const s = document.createElement('style');
    s.textContent = `
      .state-box{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:32px 20px;margin:16px 0;text-align:center;border:1px dashed currentColor;border-radius:12px;opacity:.85}
      .state-box p{margin:0;font-size:1rem}
      .state-box.state-error{border-style:solid;border-color:#c0392b;color:#c0392b;opacity:1}
      .state-box button{padding:8px 18px;border:1px solid currentColor;border-radius:8px;background:transparent;color:inherit;cursor:pointer;font:inherit}
      .state-spinner{width:28px;height:28px;border:3px solid currentColor;border-right-color:transparent;border-radius:50%;animation:state-spin .8s linear infinite}
      @keyframes state-spin{to{transform:rotate(360deg)}}
    `;
    document.head.appendChild(s);
  }

  function box(kind, message) {
    injectStyle();
    const el = document.createElement('div');
    el.className = 'state-box state-' + kind;
    el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    return el;
  }

  function show(container, el) {
    container.replaceChildren(el);
    return el;
  }

  function loading(container, message = 'Loading...') {
    const el = box('loading');
    const spin = document.createElement('div');
    spin.className = 'state-spinner';
    const p = document.createElement('p');
    p.textContent = message;
    el.append(spin, p);
    return show(container, el);
  }

  function empty(container, message = 'Nothing found.') {
    const el = box('empty');
    const p = document.createElement('p');
    p.textContent = message;
    el.append(p);
    return show(container, el);
  }

  function error(container, message = 'Something went wrong.', onRetry) {
    const el = box('error');
    const p = document.createElement('p');
    p.textContent = message;
    el.append(p);
    if (typeof onRetry === 'function') {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = 'Try again';
      b.addEventListener('click', onRetry);
      el.append(b);
    }
    return show(container, el);
  }

  function clear(container) {
    container.replaceChildren();
  }

  async function run(container, task, options = {}) {
    const { loadingMessage, emptyMessage, errorPrefix } = options;
    loading(container, loadingMessage);
    try {
      const data = await task();
      if (Array.isArray(data) && data.length === 0) {
        empty(container, emptyMessage);
        return data;
      }
      clear(container);
      if (typeof options.onSuccess === 'function') options.onSuccess(data);
      return data;
    } catch (e) {
      const msg = e.status === 404 ? e.message : (errorPrefix ? errorPrefix + ' ' : '') + e.message;
      error(container, msg, () => run(container, task, options));
      return null;
    }
  }

  return { loading, empty, error, clear, run };
})();