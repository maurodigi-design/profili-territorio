/* Motore minimo della dashboard: carica i CSV di data/, calcola i valori derivati,
   gestisce i filtri e ridisegna la pagina. Sostituisce il runtime di Claude. */
(function () {
  'use strict';
  // Colori delle serie (tema chiaro "Atlante")
  var COLORS = ['#2f7bd8', '#7b5bd9', '#e8673c', '#2bb38a', '#d99a14', '#e2789c', '#0f7a3d', '#c0392b'];
  // Valori iniziali dei filtri
  var DEFAULTS = { regione: null, provincia: null, cp: 'tutte', gruppo: null, livello: '5 cifre', skill: 'Monitoraggio', tipo_area: 'Hard skill', area: null };
  // Filtri che restano nell'indirizzo, così una vista si può condividere
  var URL_KEYS = ['regione', 'provincia', 'cp', 'livello'];

  var store = {}, calcs = {}, calcMemo = {}, fns = [], pending = false;
  var params = Object.assign({}, DEFAULTS);

  try {
    var q = new URLSearchParams(location.search);
    URL_KEYS.forEach(function (k) { if (q.get(k)) params[k] = q.get(k); });
  } catch (e) { /* indirizzo senza parametri */ }

  function writeUrl() {
    try {
      var q = new URLSearchParams();
      URL_KEYS.forEach(function (k) { if (params[k] != null && params[k] !== DEFAULTS[k]) q.set(k, params[k]); });
      var s = q.toString();
      history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
    } catch (e) { /* ignorato */ }
  }

  function postHeight() {
    try {
      var h = Math.ceil(document.documentElement.scrollHeight);
      if (window.parent !== window) window.parent.postMessage({ type: 'digivis-dashboard-height', height: h }, '*');
    } catch (e) { /* ignorato */ }
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      fns.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
      postHeight();
    });
  }

  function load(id) {
    if (store[id]) return;
    store[id] = { status: 'loading', data: [], columns: [] };
    // I dati sono compressi (.csv.gz): si decomprimono nel browser.
    // Se il server li ha gia' decompressi, si leggono cosi' come arrivano.
    fetch('data/' + encodeURIComponent(id) + '.csv.gz')
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(function (buf) {
        var b = new Uint8Array(buf);
        if (b.length > 1 && b[0] === 0x1f && b[1] === 0x8b) {
          var s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
          return new Response(s).text();
        }
        return new TextDecoder('utf-8').decode(b);
      })
      .then(function (txt) {
        var rows = d3.csvParse(txt);
        store[id] = { status: 'ok', data: rows, columns: rows.columns };
        schedule();
      })
      .catch(function (e) {
        console.error('Dati non caricati: ' + id, e);
        store[id] = { status: 'error', data: [], columns: [], message: String(e) };
        schedule();
      });
  }

  function result(s) {
    return { status: s.status, data: s.data, columns: s.columns || [], message: s.message || '', refreshing: false, meta: [] };
  }

  function data(id) {
    var c = calcs[id];
    if (c) {
      var ins = c.inputs.map(data);
      var bad = ins.filter(function (x) { return x.status !== 'ok'; })[0];
      if (bad) return result({ status: bad.status, data: null });
      var m = calcMemo[id];
      var same = m && m.ins.length === ins.length && m.ins.every(function (d, i) { return d === ins[i].data; });
      if (!same) {
        var out;
        try { out = c.fn.apply(null, ins.map(function (x) { return x.data; })); }
        catch (e) { console.error(e); return result({ status: 'error', data: null, message: String(e) }); }
        m = calcMemo[id] = { ins: ins.map(function (x) { return x.data; }), out: out };
      }
      return result({ status: 'ok', data: m.out });
    }
    load(id);
    return result(store[id]);
  }

  window.dash = {
    colors: COLORS,
    data: data,
    calc: function (id, def) { calcs[id] = def; },
    loader: function () {},
    onData: function (fn) { fns.push(fn); try { fn(); } catch (e) { console.error(e); } },
    params: function () { return Object.assign({}, params); },
    setParams: function (o) { Object.assign(params, o); writeUrl(); schedule(); },
    resetParams: function () { params = Object.assign({}, DEFAULTS); writeUrl(); schedule(); },
    setLink: function (name) {
      try { history.replaceState(null, '', location.pathname + location.search + (name ? '#' + name : '')); } catch (e) { /* ignorato */ }
    },
    refresh: function () {},
    draw: function () {},
  };

  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (Math.abs(window.innerWidth - lastW) > 2) { lastW = window.innerWidth; schedule(); } else { postHeight(); }
  });
  window.addEventListener('load', postHeight);
  if ('ResizeObserver' in window) {
    document.addEventListener('DOMContentLoaded', function () { new ResizeObserver(postHeight).observe(document.body); });
  }
})();
