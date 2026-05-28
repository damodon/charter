// ════════════════════════════════════════
// REPORTS
// ════════════════════════════════════════

let _scStatus  = 'installed';
let _scResults = [];
let _scSortCol = 'store_name';
let _scSortDir = 'asc';

// Close all combo panels when clicking outside
document.addEventListener('click', e => {
  ['sc-client-wrap', 'sc-group-wrap', 'sc-services-wrap'].forEach(id => {
    const wrap = document.getElementById(id);
    if (wrap && !wrap.contains(e.target)) _closeCombo(id);
  });
});

// ── Page / report routing ──
function initReportsPage() {
  document.querySelectorAll('[id^="report-"]:not(#report-content)').forEach(el => el.style.display = 'none');
}

function showReport(key) {
  document.querySelectorAll('[id^="report-"]:not(#report-content)').forEach(el => el.style.display = 'none');
  document.getElementById('report-' + key).style.display = '';
  if (key === 'storecount') initStoreCountFilters();
}

// ── Generic combo helpers ──
function _openCombo(wrapId) {
  document.getElementById(wrapId.replace('wrap', 'panel')).style.display = '';
}
function _closeCombo(wrapId) {
  document.getElementById(wrapId.replace('wrap', 'panel')).style.display = 'none';
}

// ── Client multiselect ──
function onClientComboFocus() {
  const input = document.getElementById('sc-client-input');
  if (!input.dataset.searching) {
    input.dataset.searching = '1';
    input.value = '';
  }
  filterClientOptions();
  _openCombo('sc-client-wrap');
}

function filterClientOptions() {
  const q = document.getElementById('sc-client-input').value.toLowerCase();
  document.querySelectorAll('.sc-client-opt').forEach(opt => {
    opt.style.display = opt.dataset.name.toLowerCase().includes(q) ? '' : 'none';
  });
}

function updateClientDisplay() {
  const checked = [...document.querySelectorAll('.sc-client-cb:checked')];
  const input   = document.getElementById('sc-client-input');
  delete input.dataset.searching;
  if (!checked.length) {
    input.value       = '';
    input.placeholder = 'All clients';
  } else if (checked.length === 1) {
    input.value       = checked[0].dataset.name;
    input.placeholder = '';
  } else {
    input.value       = `${checked.length} selected`;
    input.placeholder = '';
  }
  refreshGroupOptions();
}

function getSelectedClientIds() {
  return [...document.querySelectorAll('.sc-client-cb:checked')].map(cb => cb.value);
}

// ── Group multiselect ──
function onGroupComboFocus() {
  const input = document.getElementById('sc-group-input');
  if (!input.dataset.searching) {
    input.dataset.searching = '1';
    input.value = '';
  }
  filterGroupOptions();
  _openCombo('sc-group-wrap');
}

function filterGroupOptions() {
  const q = document.getElementById('sc-group-input').value.toLowerCase();
  document.querySelectorAll('.sc-group-opt').forEach(opt => {
    opt.style.display = opt.dataset.name.toLowerCase().includes(q) ? '' : 'none';
  });
}

function updateGroupDisplay() {
  const checked = [...document.querySelectorAll('.sc-group-cb:checked')];
  const input   = document.getElementById('sc-group-input');
  delete input.dataset.searching;
  if (!checked.length) {
    input.value       = '';
    input.placeholder = 'All groups';
  } else if (checked.length === 1) {
    input.value       = checked[0].dataset.name;
    input.placeholder = '';
  } else {
    input.value       = `${checked.length} selected`;
    input.placeholder = '';
  }
}

function getSelectedGroupIds() {
  return [...document.querySelectorAll('.sc-group-cb:checked')].map(cb => cb.value);
}

function refreshGroupOptions() {
  const clientIds = getSelectedClientIds();
  const base      = clientIds.length
    ? DB.groups.filter(g => clientIds.includes(g.client_id))
    : DB.groups;
  const sorted = [...base].sort((a, b) => a.group_name.localeCompare(b.group_name));
  const optWrap = document.getElementById('sc-group-ms-options');
  if (!optWrap) return;
  optWrap.innerHTML = sorted.map(g => `
    <label class="rpt-ms-option sc-group-opt" data-name="${g.group_name}">
      <input type="checkbox" class="sc-group-cb" value="${g.group_id}"
             data-name="${g.group_name}" onchange="updateGroupDisplay()">
      ${g.group_name}
    </label>`).join('');
  updateGroupDisplay();
}

// ── Services multiselect ──
function onServiceComboFocus() {
  const input = document.getElementById('sc-services-input');
  if (!input.dataset.searching) {
    input.dataset.searching = '1';
    input.value = '';
  }
  filterServiceOptions();
  _openCombo('sc-services-wrap');
}

function filterServiceOptions() {
  const q = document.getElementById('sc-services-input').value.toLowerCase();
  document.querySelectorAll('.sc-svc-opt').forEach(opt => {
    opt.style.display = opt.dataset.name.toLowerCase().includes(q) ? '' : 'none';
  });
}

function updateServiceDisplay() {
  const checked = [...document.querySelectorAll('.sc-service-cb:checked')];
  const input   = document.getElementById('sc-services-input');
  delete input.dataset.searching;
  if (!checked.length) {
    input.value       = '';
    input.placeholder = 'Select services…';
  } else if (checked.length === 1) {
    input.value       = checked[0].dataset.name;
    input.placeholder = '';
  } else {
    input.value       = `${checked.length} selected`;
    input.placeholder = '';
  }
}

function getSelectedServiceIds() {
  return [...document.querySelectorAll('.sc-service-cb:checked')].map(cb => cb.value);
}

// ── Filter init ──
function initStoreCountFilters() {
  // Client multiselect
  const clientOptWrap = document.getElementById('sc-client-ms-options');
  const clients = DB.clients.filter(c => c.active)
    .sort((a, b) => a.client_name.localeCompare(b.client_name));
  clientOptWrap.innerHTML = clients.map(c => `
    <label class="rpt-ms-option sc-client-opt" data-name="${c.client_name}">
      <input type="checkbox" class="sc-client-cb" value="${c.client_id}"
             data-name="${c.client_name}" onchange="updateClientDisplay()">
      ${c.client_name}
    </label>`).join('');
  const clientInput = document.getElementById('sc-client-input');
  clientInput.value       = '';
  clientInput.placeholder = 'All clients';
  delete clientInput.dataset.searching;
  _closeCombo('sc-client-wrap');

  // Group multiselect (all groups, no client filter yet)
  refreshGroupOptions();
  const groupInput = document.getElementById('sc-group-input');
  groupInput.value       = '';
  groupInput.placeholder = 'All groups';
  delete groupInput.dataset.searching;
  _closeCombo('sc-group-wrap');

  // Services multiselect
  const svcOptWrap = document.getElementById('sc-services-ms-options');
  const services = DB.services.filter(s => s.active)
    .sort((a, b) => a.service_name.localeCompare(b.service_name));
  svcOptWrap.innerHTML = services.map(s => `
    <label class="rpt-ms-option sc-svc-opt" data-name="${s.service_name}">
      <input type="checkbox" class="sc-service-cb" value="${s.service_id}"
             data-name="${s.service_name}" onchange="updateServiceDisplay()">
      ${s.service_name}
    </label>`).join('');
  updateServiceDisplay();
  _closeCombo('sc-services-wrap');

  setReportStatus('installed');
  document.getElementById('sc-results-card').style.display = 'none';
  _scResults = [];
  _scSortCol = 'store_name';
  _scSortDir = 'asc';
}

// ── Status ──
function setReportStatus(status) {
  _scStatus = status;
  document.querySelectorAll('.report-status-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.status === status);
  });
  const hideDates = status === 'pending' || status === 'as_is';
  document.getElementById('sc-date-row').style.display = hideDates ? 'none' : '';
}

// ── Sort ──
function sortStoreCount(col) {
  if (_scSortCol === col) {
    _scSortDir = _scSortDir === 'asc' ? 'desc' : 'asc';
  } else {
    _scSortCol = col;
    _scSortDir = 'asc';
  }
  renderStoreCountResults();
}

// ── Run report ──
function runStoreCountReport() {
  const clientIds  = getSelectedClientIds();
  const groupIds   = getSelectedGroupIds();
  const fromVal    = document.getElementById('sc-from').value;
  const toVal      = document.getElementById('sc-to').value;
  const serviceIds = getSelectedServiceIds();

  if (!serviceIds.length) {
    alert('Please select at least one service.');
    return;
  }
  const needsDates = _scStatus !== 'pending' && _scStatus !== 'as_is';
  if (needsDates && (!fromVal || !toVal)) {
    alert('Please select a From and To date.');
    return;
  }

  const from = fromVal ? new Date(fromVal)              : null;
  const to   = toVal   ? new Date(toVal + 'T23:59:59') : null;

  function inRange(dateStr) {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return (!from || d >= from) && (!to || d <= to);
  }

  const rows = [];
  for (const enr of DB.service_enrollments) {
    if (!serviceIds.includes(enr.service_id))                    continue;
    if (clientIds.length && !clientIds.includes(enr.client_id)) continue;
    if (groupIds.length  && !groupIds.includes(enr.group_id))   continue;

    let dateVal = null;
    switch (_scStatus) {
      case 'installed':
        if (!inRange(enr.installed_date))                continue;
        dateVal = enr.installed_date; break;
      case 'notice_given':
        if (!inRange(enr.resignation_notification_date)) continue;
        dateVal = enr.resignation_notification_date; break;
      case 'resigned':
        if (!inRange(enr.resigned_date))                 continue;
        dateVal = enr.resigned_date; break;
      case 'pending':
        if (enr.installed_date)                          continue;
        break;
      case 'as_is':
        if (!enr.active)                                 continue;
        break;
    }

    const store = DB.stores.find(s => s.store_id === enr.store_id);
    if (!store) continue;

    rows.push({
      ch_code:      store.ch_code,
      store_name:   store.store_name,
      state:        store.state || getState(store.street_address) || '',
      phone:        store.phone || '',
      kia_id:       store.kia_id || '',
      client_name:  getClientName(enr.client_id),
      group_name:   enr.group_id ? getGroupName(enr.group_id) : '—',
      service_name: getServiceName(enr.service_id),
      date_val:     dateVal || '',
    });
  }

  _scResults = rows;
  _scSortCol = 'store_name';
  _scSortDir = 'asc';
  renderStoreCountResults();
}

function renderStoreCountResults() {
  const statusLabels = { installed:'Installed', notice_given:'Notice Given', resigned:'Resigned', pending:'Pending', as_is:'As Is' };
  const dateHeaders  = { installed:'Installed Date', notice_given:'Notice Date', resigned:'Resigned Date' };
  const showDate     = _scStatus !== 'pending' && _scStatus !== 'as_is';

  // Apply sort
  const rows = [..._scResults].sort((a, b) => {
    const dir = _scSortDir === 'asc' ? 1 : -1;
    const av  = a[_scSortCol] || '', bv = b[_scSortCol] || '';
    return dir * av.localeCompare(bv, undefined, { numeric: true });
  });

  // Summary
  const bySvc = {};
  for (const r of rows) bySvc[r.service_name] = (bySvc[r.service_name] || 0) + 1;
  document.getElementById('sc-results-label').textContent =
    `${rows.length} store${rows.length !== 1 ? 's' : ''} — ${statusLabels[_scStatus]}`;
  document.getElementById('sc-summary').innerHTML = Object.entries(bySvc)
    .map(([name, count]) => `<span class="record-hero-chip"><strong>${count}</strong>&nbsp;${name}</span>`)
    .join('');

  // Thead
  const cols = [
    { key: 'ch_code',      label: 'CH Code' },
    { key: 'store_name',   label: 'Store Name' },
    { key: 'state',        label: 'State' },
    { key: 'phone',        label: 'Phone' },
    { key: 'kia_id',       label: 'KIA ID' },
    { key: 'client_name',  label: 'Client' },
    { key: 'group_name',   label: 'Group' },
    { key: 'service_name', label: 'Service' },
    ...(showDate ? [{ key: 'date_val', label: dateHeaders[_scStatus] || 'Date' }] : []),
  ];
  const theadEl = document.getElementById('sc-results-thead');
  if (theadEl) {
    theadEl.innerHTML = '<tr>' + cols.map(col => {
      const isActive  = _scSortCol === col.key;
      const indicator = isActive ? (_scSortDir === 'asc' ? ' ↑' : ' ↓') : '';
      return `<th onclick="sortStoreCount('${col.key}')" style="cursor:pointer;user-select:none;${isActive ? 'color:var(--navy);' : ''}">${col.label}${indicator}</th>`;
    }).join('') + '</tr>';
  }

  // Rows
  document.getElementById('sc-results-tbody').innerHTML = rows.length
    ? rows.map(r => `<tr>
        <td class="td-mono">${r.ch_code}</td>
        <td>${r.store_name}</td>
        <td><span class="badge badge-gray">${r.state}</span></td>
        <td class="td-mono">${formatPhone(r.phone)}</td>
        <td class="td-mono">${r.kia_id || '—'}</td>
        <td>${truncateLabel(r.client_name, 30)}</td>
        <td>${truncateLabel(r.group_name, 30)}</td>
        <td>${r.service_name}</td>
        ${showDate ? `<td>${r.date_val}</td>` : ''}
      </tr>`).join('')
    : `<tr><td colspan="${cols.length}" style="text-align:center;padding:24px;color:var(--text-3);">No results match the selected filters.</td></tr>`;

  document.getElementById('sc-results-card').style.display = '';
}

function clearStoreCountReport() {
  initStoreCountFilters();
}

function exportStoreCountCsv() {
  if (!_scResults.length) return;
  const showDate    = _scStatus !== 'pending' && _scStatus !== 'as_is';
  const dateHeaders = { installed:'Installed Date', notice_given:'Notice Date', resigned:'Resigned Date' };
  const headers     = ['CH Code', 'Store Name', 'State', 'Phone', 'KIA ID', 'Client', 'Group', 'Service'];
  if (showDate) headers.push(dateHeaders[_scStatus] || 'Date');
  downloadCSV(
    `store_count_${_scStatus}_${new Date().toISOString().slice(0, 10)}.csv`,
    headers,
    _scResults.map(r => {
      const row = [r.ch_code, r.store_name, r.state, r.phone, r.kia_id, r.client_name, r.group_name, r.service_name];
      if (showDate) row.push(r.date_val);
      return row;
    })
  );
}
