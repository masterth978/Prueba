/**
 * Panel de Accesos - Nebula
 * Gestiona clientes y expiraciones para el archivo accesos.js
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'nebula_accesos_panel_v1';

  var DEMO_DATA = {
    version: 1,
    clients: [
      {
        id: 'NBL-28F5D1DE87664B7D9A58302A3FA160FE',
        expires: 1800864120046
      }
    ]
  };

  var state = {
    version: 1,
    clients: []
  };

  // ---------- Utilities ----------
  function uid() {
    var bytes = new Uint8Array(16);
    if (window.crypto && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    var hex = '';
    for (var j = 0; j < bytes.length; j++) {
      var h = bytes[j].toString(16).toUpperCase();
      hex += h.length === 1 ? '0' + h : h;
    }
    return 'NBL-' + hex;
  }

  function isExpired(ts) {
    return Number(ts) <= Date.now();
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatDate(ts) {
    var n = Number(ts);
    if (!isFinite(n) || n <= 0) return '—';
    var d = new Date(n);
    if (isNaN(d.getTime())) return '—';
    var months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    return pad(d.getDate()) + ' ' + months[d.getMonth()] + ' ' + d.getFullYear() + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function relativeTime(ts) {
    var n = Number(ts);
    if (!isFinite(n)) return '';
    var diff = n - Date.now();
    var abs = Math.abs(diff);
    var minute = 60 * 1000;
    var hour = 60 * minute;
    var day = 24 * hour;
    var label;
    var value;

    if (abs < hour) {
      value = Math.max(1, Math.round(abs / minute));
      label = value === 1 ? 'minuto' : 'minutos';
    } else if (abs < day) {
      value = Math.round(abs / hour);
      label = value === 1 ? 'hora' : 'horas';
    } else {
      value = Math.round(abs / day);
      label = value === 1 ? 'día' : 'días';
    }

    if (diff >= 0) {
      return 'en ' + value + ' ' + label;
    }
    return 'hace ' + value + ' ' + label;
  }

  function toLocalInputValue(ts) {
    var d = new Date(Number(ts));
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function fromLocalInputValue(value) {
    if (!value) return NaN;
    var d = new Date(value);
    var t = d.getTime();
    return isNaN(t) ? NaN : t;
  }

  function normalizeId(id) {
    return String(id || '').trim();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeData(data) {
    if (!data || typeof data !== 'object') throw new Error('Formato inválido.');
    var clientsRaw = data.clients;
    if (!Array.isArray(clientsRaw)) throw new Error('El campo "clients" debe ser una lista.');

    var seen = {};
    var clients = [];
    for (var i = 0; i < clientsRaw.length; i++) {
      var c = clientsRaw[i] || {};
      var id = normalizeId(c.id);
      var expires = Number(c.expires);
      if (!id) throw new Error('Hay un cliente sin ID (posición ' + (i + 1) + ').');
      if (!isFinite(expires) || expires <= 0) throw new Error('La fecha de expiración es inválida para: ' + id);
      if (seen[id]) throw new Error('ID duplicado: ' + id);
      seen[id] = true;
      clients.push({ id: id, expires: Math.round(expires) });
    }

    var version = Number(data.version);
    if (!isFinite(version) || version < 1) version = 1;

    return { version: Math.floor(version), clients: clients };
  }

  // ---------- Persistence ----------
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state = clone(DEMO_DATA);
        return;
      }
      state = normalizeData(JSON.parse(raw));
    } catch (e) {
      state = clone(DEMO_DATA);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // ignore storage errors (private mode/quota)
    }
  }

  // ---------- Parsing / Export ----------
  function parseInput(text) {
    var trimmed = String(text || '').trim();
    if (!trimmed) throw new Error('Pega el contenido del archivo o un JSON.');

    // Try to extract object assigned to NEBULA_ACCESOS
    var m = trimmed.match(/NEBULA_ACCESOS\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
    var jsonText = m ? m[1] : trimmed;

    // Remove trailing semicolon if any
    jsonText = jsonText.replace(/;\s*$/, '').trim();

    var data;
    try {
      data = JSON.parse(jsonText);
    } catch (e) {
      throw new Error('No se pudo leer el formato. Asegúrate de pegar un JSON válido o el contenido de accesos.js.');
    }
    return normalizeData(data);
  }

  function buildExportObject() {
    return {
      version: Number(state.version) || 1,
      clients: state.clients.map(function (c) {
        return { id: c.id, expires: Number(c.expires) };
      })
    };
  }

  function toJsString() {
    var obj = buildExportObject();
    return 'const NEBULA_ACCESOS = ' + JSON.stringify(obj, null, 2) + ';\n';
  }

  function toJsonString() {
    return JSON.stringify(buildExportObject(), null, 2);
  }

  // ---------- DOM refs ----------
  var tbody = document.getElementById('clients-tbody');
  var emptyState = document.getElementById('empty-state');
  var statTotal = document.getElementById('stat-total');
  var statActive = document.getElementById('stat-active');
  var statExpired = document.getElementById('stat-expired');
  var versionInput = document.getElementById('version-input');
  var form = document.getElementById('add-form');
  var idInput = document.getElementById('client-id');
  var expiresInput = document.getElementById('client-expires');
  var formError = document.getElementById('form-error');
  var searchInput = document.getElementById('search-input');
  var filterStatus = document.getElementById('filter-status');
  var importText = document.getElementById('import-text');
  var exportText = document.getElementById('export-text');
  var toastEl = document.getElementById('toast');

  // ---------- UI ----------
  var toastTimer = null;
  function showToast(message, type) {
    toastEl.textContent = message;
    toastEl.className = 'toast show' + (type ? ' toast-' + type : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2600);
  }

  function setFormError(msg) {
    formError.textContent = msg || '';
  }

  function getFilteredClients() {
    var q = normalizeId(searchInput.value).toLowerCase();
    var filter = filterStatus.value;
    return state.clients.filter(function (c) {
      if (q && c.id.toLowerCase().indexOf(q) === -1) return false;
      var expired = isExpired(c.expires);
      if (filter === 'active' && expired) return false;
      if (filter === 'expired' && !expired) return false;
      return true;
    });
  }

  function renderStats() {
    var total = state.clients.length;
    var expired = 0;
    for (var i = 0; i < state.clients.length; i++) {
      if (isExpired(state.clients[i].expires)) expired++;
    }
    statTotal.textContent = String(total);
    statActive.textContent = String(total - expired);
    statExpired.textContent = String(expired);
    versionInput.value = String(state.version || 1);
  }

  function renderTable() {
    var items = getFilteredClients();
    tbody.innerHTML = '';

    if (items.length === 0) {
      emptyState.classList.add('show');
      return;
    }
    emptyState.classList.remove('show');

    for (var i = 0; i < items.length; i++) {
      var c = items[i];
      var expired = isExpired(c.expires);
      var tr = document.createElement('tr');

      var tdId = document.createElement('td');
      tdId.innerHTML =
        '<div class="client-id-wrap">' +
          '<span class="client-id">' + escapeHtml(c.id) + '</span>' +
          '<span class="client-sub">timestamp: ' + escapeHtml(String(c.expires)) + '</span>' +
        '</div>';

      var tdDate = document.createElement('td');
      tdDate.innerHTML =
        '<span class="date-main">' + escapeHtml(formatDate(c.expires)) + '</span>' +
        '<span class="date-sub">' + escapeHtml(relativeTime(c.expires)) + '</span>';

      var tdStatus = document.createElement('td');
      tdStatus.innerHTML = expired
        ? '<span class="badge badge-expired">Vencido</span>'
        : '<span class="badge badge-ok">Activo</span>';

      var tdActions = document.createElement('td');
      tdActions.className = 'td-actions';
      tdActions.innerHTML =
        '<button type="button" class="btn btn-icon" data-action="copy" data-id="' + escapeHtml(c.id) + '" title="Copiar ID" aria-label="Copiar ID">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>' +
        '</button>' +
        '<button type="button" class="btn btn-icon" data-action="edit" data-id="' + escapeHtml(c.id) + '" title="Editar" aria-label="Editar">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>' +
        '</button>' +
        '<button type="button" class="btn btn-icon btn-icon-danger" data-action="delete" data-id="' + escapeHtml(c.id) + '" title="Eliminar" aria-label="Eliminar">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
        '</button>';

      tr.appendChild(tdId);
      tr.appendChild(tdDate);
      tr.appendChild(tdStatus);
      tr.appendChild(tdActions);
      tbody.appendChild(tr);
    }
  }

  function renderExport() {
    exportText.value = toJsString();
  }

  function renderAll() {
    renderStats();
    renderTable();
    renderExport();
  }

  // ---------- Actions ----------
  function addClient(id, expires) {
    var cleanId = normalizeId(id);
    if (!cleanId) {
      setFormError('El ID del cliente es obligatorio.');
      return false;
    }
    if (!/^[-A-Za-z0-9_:.]+$/.test(cleanId)) {
      setFormError('El ID contiene caracteres no válidos. Usa letras, números, guiones o guiones bajos.');
      return false;
    }
    for (var i = 0; i < state.clients.length; i++) {
      if (state.clients[i].id === cleanId) {
        setFormError('Ya existe un cliente con ese ID.');
        return false;
      }
    }
    var ts = Number(expires);
    if (!isFinite(ts) || ts <= 0) {
      setFormError('Selecciona una fecha y hora de expiración válida.');
      return false;
    }

    state.clients.push({ id: cleanId, expires: Math.round(ts) });
    // Sort by expiration descending (newest/furthest first)
    state.clients.sort(function (a, b) { return b.expires - a.expires; });
    saveState();
    renderAll();
    setFormError('');
    return true;
  }

  function removeClient(id) {
    var idx = -1;
    for (var i = 0; i < state.clients.length; i++) {
      if (state.clients[i].id === id) { idx = i; break; }
    }
    if (idx === -1) return;
    var ok = window.confirm('¿Eliminar el cliente "' + id + '"?');
    if (!ok) return;
    state.clients.splice(idx, 1);
    saveState();
    renderAll();
    showToast('Cliente eliminado.', 'ok');
  }

  function editClient(id) {
    var client = null;
    for (var i = 0; i < state.clients.length; i++) {
      if (state.clients[i].id === id) { client = state.clients[i]; break; }
    }
    if (!client) return;

    var newId = window.prompt('ID del cliente:', client.id);
    if (newId === null) return;
    newId = normalizeId(newId);
    if (!newId) { showToast('El ID no puede estar vacío.', 'error'); return; }
    if (!/^[-A-Za-z0-9_:.]+$/.test(newId)) { showToast('ID con caracteres no válidos.', 'error'); return; }
    for (var j = 0; j < state.clients.length; j++) {
      if (state.clients[j].id === newId && state.clients[j].id !== id) {
        showToast('Ya existe otro cliente con ese ID.', 'error');
        return;
      }
    }

    var currentLocal = toLocalInputValue(client.expires);
    var newDateStr = window.prompt('Expiración (formato: YYYY-MM-DDTHH:MM):', currentLocal);
    if (newDateStr === null) return;
    var newTs = fromLocalInputValue(newDateStr);
    if (!isFinite(newTs) || newTs <= 0) { showToast('Fecha inválida.', 'error'); return; }

    client.id = newId;
    client.expires = Math.round(newTs);
    state.clients.sort(function (a, b) { return b.expires - a.expires; });
    saveState();
    renderAll();
    showToast('Cliente actualizado.', 'ok');
  }

  async function copyToClipboard(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label + ' copiado.', 'ok');
    } catch (e) {
      // Fallback
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast(label + ' copiado.', 'ok');
      } catch (err) {
        showToast('No se pudo copiar.', 'error');
      }
      document.body.removeChild(ta);
    }
  }

  function downloadJs() {
    var content = toJsString();
    var blob = new Blob([content], { type: 'application/javascript;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'accesos.js';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Archivo accesos.js descargado.', 'ok');
  }

  function applyImport() {
    var text = importText.value;
    try {
      state = parseInput(text);
      saveState();
      renderAll();
      showToast('Datos importados correctamente.', 'ok');
    } catch (e) {
      showToast(e.message || 'Error al importar.', 'error');
    }
  }

  function loadDemo() {
    var ok = window.confirm('Esto reemplazará la lista actual por los datos de ejemplo. ¿Continuar?');
    if (!ok) return;
    state = clone(DEMO_DATA);
    saveState();
    renderAll();
    showToast('Datos de ejemplo cargados.', 'ok');
  }

  // ---------- Events ----------
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var id = idInput.value;
    var expires = fromLocalInputValue(expiresInput.value);
    var ok = addClient(id, expires);
    if (ok) {
      idInput.value = '';
      expiresInput.value = '';
      idInput.focus();
      showToast('Cliente agregado.', 'ok');
    }
  });

  document.getElementById('btn-generate-id').addEventListener('click', function () {
    idInput.value = uid();
    setFormError('');
    idInput.focus();
  });

  document.getElementById('btn-clear-form').addEventListener('click', function () {
    idInput.value = '';
    expiresInput.value = '';
    setFormError('');
    idInput.focus();
  });

  document.getElementById('btn-reset-demo').addEventListener('click', loadDemo);

  document.querySelectorAll('[data-days]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var days = Number(btn.getAttribute('data-days'));
      var base = Date.now() + days * 24 * 60 * 60 * 1000;
      expiresInput.value = toLocalInputValue(base);
      setFormError('');
    });
  });

  versionInput.addEventListener('change', function () {
    var v = Math.floor(Number(versionInput.value));
    if (!isFinite(v) || v < 1) v = 1;
    state.version = v;
    versionInput.value = String(v);
    saveState();
    renderExport();
  });

  searchInput.addEventListener('input', renderTable);
  filterStatus.addEventListener('change', renderTable);

  tbody.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action]');
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    var id = btn.getAttribute('data-id');
    if (action === 'delete') removeClient(id);
    else if (action === 'edit') editClient(id);
    else if (action === 'copy') copyToClipboard(id, 'ID');
  });

  document.getElementById('btn-parse').addEventListener('click', applyImport);

  document.getElementById('file-input').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      importText.value = String(reader.result || '');
      applyImport();
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('btn-copy-js').addEventListener('click', function () {
    copyToClipboard(toJsString(), 'JS');
  });

  document.getElementById('btn-copy-json').addEventListener('click', function () {
    copyToClipboard(toJsonString(), 'JSON');
  });

  document.getElementById('btn-download').addEventListener('click', downloadJs);

  // ---------- Init ----------
  loadState();
  // Default expiration: +30 days
  expiresInput.value = toLocalInputValue(Date.now() + 30 * 24 * 60 * 60 * 1000);
  renderAll();
})();
