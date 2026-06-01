// ════════════════════════════════════════
// CLIENTS — list and record
// ════════════════════════════════════════

let clientsPage = 1;
let clientsPerPage = 10;
let filteredClients = [];
let clientsSortCol = 'status';
let clientsSortDir = 'desc';

function sortClients(col) {
  if (clientsSortCol === col) {
    clientsSortDir = clientsSortDir === 'asc' ? 'desc' : 'asc';
  } else {
    clientsSortCol = col;
    clientsSortDir = ['active', 'pending', 'resigned'].includes(col) ? 'desc' : 'asc';
  }
  clientsPage = 1;
  renderClientsTable();
}
//testing this change
// ── Count helpers ──
function getClientCounts(client_id, service_id=null) {
  // All enrollments for this client (optionally filtered to a service)
  const allEnrollments = DB.service_enrollments.filter(e =>
    e.client_id === client_id && (!service_id || e.service_id === service_id)
  );

  // Unique store IDs that have any enrollment for this client/service
  const allStoreIds = [...new Set(allEnrollments.map(e => e.store_id))];

  const active = allStoreIds.filter(sid => {
    const storeEnrollments = allEnrollments.filter(e => e.store_id === sid);
    return storeEnrollments.some(e => e.active);
  });

  const pending = allStoreIds.filter(sid => {
    const storeEnrollments = allEnrollments.filter(e => e.store_id === sid);
    // All must be pending (active but no installed date)
    return storeEnrollments.length > 0 &&
      storeEnrollments.every(e => e.active && !e.installed_date);
  });

  const resigned = allStoreIds.filter(sid => {
    const storeEnrollments = allEnrollments.filter(e => e.store_id === sid);
    // All must be resigned (inactive with resigned date)
    return storeEnrollments.length > 0 &&
      storeEnrollments.every(e => !e.active && e.resigned_date);
  });

  return { total: active.length, pending: pending.length, resigned: resigned.length };
}

// Get unique services that have enrollments for a client
function getClientServices(client_id) {
  const serviceIds = [...new Set(
    DB.service_enrollments
      .filter(e => e.client_id === client_id)
      .map(e => e.service_id)
  )];
  return serviceIds.map(id => DB.services.find(s => s.service_id === id)).filter(Boolean);
}

// ── Clients List ──
let clientMetricsLoaded = false;

function getListServiceFilter() {
  const val = document.getElementById('client-list-service-filter').value;
  return val || null;
}

function loadClientMetrics() {
  clientMetricsLoaded = true;
  renderClientsTable();
}

function filterClients() {
  const q         = document.getElementById('client-search').value.toLowerCase();
  const type      = document.getElementById('client-filter-type').value;
  const active    = document.getElementById('client-filter-active')?.value || '';
  const serviceId = getListServiceFilter();

  filteredClients = DB.clients.filter(c => {
    const matchQ      = !q      || c.client_name.toLowerCase().includes(q);
    const matchType   = !type   || c.client_type === type;
    const matchActive = !active || String(c.active) === active;
    return matchQ && matchType && matchActive;
  });

  clientsPage = 1;
  renderClientsTable();
}

function renderClients() {
  // Populate service dropdown
  const sel = document.getElementById('client-list-service-filter');
  if (sel) {
    sel.innerHTML = '<option value="">All services</option>' +
      DB.services.filter(s => s.active).map(s =>
        `<option value="${s.service_id}">${s.service_name}</option>`
      ).join('');
  }
  clientMetricsLoaded = false;
  clientsSortCol = 'status';
  clientsSortDir = 'desc';
  filteredClients = [...DB.clients];
  renderClientsTable();
}

function renderClientsTable() {
  const serviceId = getListServiceFilter();

  // Sort
  const metricCols = ['active', 'pending', 'resigned'];
  const sorted = [...filteredClients].sort((a, b) => {
    const dir = clientsSortDir === 'asc' ? 1 : -1;
    if (clientsSortCol === 'name')   return dir * a.client_name.localeCompare(b.client_name);
    if (clientsSortCol === 'type')   return dir * a.client_type.localeCompare(b.client_type);
    if (clientsSortCol === 'status') { const diff = (a.active ? 1 : 0) - (b.active ? 1 : 0); return diff !== 0 ? dir * diff : a.client_name.localeCompare(b.client_name); }
    if (clientMetricsLoaded && metricCols.includes(clientsSortCol)) {
      const ca = getClientCounts(a.client_id, serviceId);
      const cb = getClientCounts(b.client_id, serviceId);
      if (clientsSortCol === 'active')   return dir * (ca.total   - cb.total);
      if (clientsSortCol === 'pending')  return dir * (ca.pending - cb.pending);
      if (clientsSortCol === 'resigned') return dir * (ca.resigned- cb.resigned);
    }
    return dir * a.client_name.localeCompare(b.client_name);
  });

  // Thead
  const cols = [
    { key: 'name',     label: 'Client Name' },
    { key: 'type',     label: 'Type' },
    { key: 'status',   label: 'Status' },
    { key: 'active',   label: 'Active Stores' },
    { key: 'pending',  label: 'Pending' },
    { key: 'resigned', label: 'Resigned' },
  ];
  const theadEl = document.getElementById('clients-thead');
  if (theadEl) {
    theadEl.innerHTML = '<tr>' + cols.map(col => {
      const isActive  = clientsSortCol === col.key;
      const dimmed    = metricCols.includes(col.key) && !clientMetricsLoaded;
      const indicator = isActive ? (clientsSortDir === 'asc' ? ' ↑' : ' ↓') : '';
      return `<th onclick="sortClients('${col.key}')" style="cursor:pointer;user-select:none;${isActive?'color:var(--navy);':''}${dimmed?'opacity:0.4;':''}">${col.label}${indicator}</th>`;
    }).join('') + '</tr>';
  }

  const total = sorted.length;
  const page  = sorted.slice((clientsPage-1)*clientsPerPage, clientsPage*clientsPerPage);

  const serviceLabel = serviceId
    ? (DB.services.find(s => s.service_id === serviceId) || {}).service_name
    : null;
  const subtitle = document.querySelector('#page-clients .page-subtitle');
  if (subtitle) subtitle.textContent = serviceLabel ? `Filtered by service: ${serviceLabel}` : '';

  document.getElementById('clients-tbody').innerHTML = page.map(c => {
    const typeLabel = c.client_type==='owner_group'
      ? '<span class="badge badge-amber">Owner Group</span>'
      : '<span class="badge badge-navy">Standard</span>';

    const metricCells = clientMetricsLoaded
      ? (() => {
          const counts = getClientCounts(c.client_id, serviceId);
          return `<td><strong style="font-weight:600;color:var(--navy);">${counts.total}</strong></td>
                  <td>${counts.pending}</td>
                  <td>${counts.resigned}</td>`;
        })()
      : `<td style="background:var(--bg);"></td>
         <td style="background:var(--bg);"></td>
         <td style="background:var(--bg);"></td>`;

    return `<tr style="cursor:pointer;" onclick="showClientRecord('${c.client_id}')">
      <td><strong style="font-weight:500;">${c.client_name}</strong></td>
      <td>${typeLabel}</td>
      <td>${activeBadge(c.active)}</td>
      ${metricCells}
    </tr>`;
  }).join('');

  // Append load metrics prompt row if not yet loaded
  if (!clientMetricsLoaded) {
    const tbody = document.getElementById('clients-tbody');
    tbody.innerHTML += `<tr style="pointer-events:none;">
      <td colspan="3"></td>
      <td colspan="3" style="padding:10px;text-align:center;">
        <div style="display:inline-flex;align-items:center;gap:10px;background:white;border:1px solid var(--border);border-radius:6px;padding:8px 16px;box-shadow:0 2px 8px rgba(0,0,0,0.06);pointer-events:all;">
          <span style="font-size:12px;color:var(--text-3);">Metrics hidden for performance</span>
          <button class="btn btn-primary btn-sm" onclick="loadClientMetrics()">Load Metrics</button>
        </div>
      </td>
    </tr>`;
  }

  renderPagination('clients-pagination', total, clientsPage, clientsPerPage, (p)=>{ clientsPage=p; renderClientsTable(); }, (pp)=>{ clientsPerPage=pp; clientsPage=1; renderClientsTable(); });
}

// ── Client Record ──
let currentClient = null;
let clientServiceFilter = null; // null = all services

function showClientRecord(client_id) {
  currentClient = DB.clients.find(c=>c.client_id===client_id);
  if (!currentClient) return;
  clientServiceFilter = null;
  showPage('client-record');
  populateClientRecord();
}

function populateClientRecord() {
  const c = currentClient;
  document.getElementById('client-record-name').textContent = c.client_name;
  const contactParts = [
    c.key_contact_name  || '',
    c.key_contact_phone || '',
    c.key_contact_email ? `<a href="mailto:${c.key_contact_email}" style="color:rgba(255,255,255,0.7);">${c.key_contact_email}</a>` : '',
  ].filter(Boolean);
  const contactHtml = contactParts.length
    ? `<div style="margin-top:6px;font-size:12px;color:rgba(255,255,255,0.65);">${contactParts.join(' · ')}</div>`
    : '';
  const addrLine1 = [c.address_num, c.address_name, c.address_type].filter(Boolean).join(' ');
  const addrLine2 = [c.address_suburb || c.address_city, c.address_state, c.address_postcode].filter(Boolean).join(' ');
  const addrFull  = [addrLine1, addrLine2].filter(Boolean).join(', ');
  const addressHtml = addrFull
    ? `<div style="margin-top:4px;font-size:12px;color:rgba(255,255,255,0.55);">${addrFull}</div>`
    : '';
  document.getElementById('client-record-meta').innerHTML =
    `<div class="record-hero-meta">
      <span class="record-hero-chip">${c.client_type === 'owner_group' ? 'Owner Group' : 'Standard Client'}</span>
      ${c.active
        ? '<span class="badge" style="background:rgba(22,163,74,0.25);color:#86EFAC;">Active</span>'
        : '<span class="badge" style="background:rgba(220,38,38,0.25);color:#FCA5A5;">Inactive</span>'}
    </div>${contactHtml}${addressHtml}`;

  // Build service dropdown from services that have enrollments for this client
  const clientServices = getClientServices(c.client_id);
  const serviceOptions = clientServices.map(s =>
    `<option value="${s.service_id}" ${clientServiceFilter===s.service_id?'selected':''}>${s.service_name}</option>`
  ).join('');
  document.getElementById('client-service-filter-select').innerHTML =
    `<option value="">All services</option>${serviceOptions}`;

  updateClientStatTiles();
  renderClientStores();
  renderClientGroups();
  renderClientUsers();
  renderClientSystems();
}

function updateClientStatTiles() {
  const counts = getClientCounts(currentClient.client_id, clientServiceFilter);
  const serviceLabel = clientServiceFilter
    ? (DB.services.find(s=>s.service_id===clientServiceFilter)||{service_name:''}).service_name
    : '';
  const subLabel = serviceLabel ? `<div style="font-size:11px;color:var(--navy-muted);margin-top:4px;">${serviceLabel}</div>` : '';

  document.getElementById('client-stat-tiles').innerHTML = `
    <div class="stat-tile"><div class="stat-label">Active Stores</div><div class="stat-value">${counts.total}</div>${subLabel}</div>
    <div class="stat-tile"><div class="stat-label">Pending</div><div class="stat-value">${counts.pending}</div>${subLabel}</div>
    <div class="stat-tile"><div class="stat-label">Resigned</div><div class="stat-value">${counts.resigned}</div>${subLabel}</div>`;
}

function onClientServiceFilterChange() {
  const val = document.getElementById('client-service-filter-select').value;
  clientServiceFilter = val ? parseInt(val) : null;
  updateClientStatTiles();
  renderClientStores();
}

function renderClientStores() {
  const q = (document.getElementById('client-store-search')||{value:''}).value.toLowerCase();
  const statusFilter = (document.getElementById('client-store-status-filter')||{value:''}).value;

  // Get all store IDs that have any enrollment for this client (optionally filtered by service)
  const allEnrollments = DB.service_enrollments.filter(e =>
    e.client_id === currentClient.client_id &&
    (!clientServiceFilter || e.service_id === clientServiceFilter)
  );
  const allStoreIds = [...new Set(allEnrollments.map(e => e.store_id))];

  let stores = allStoreIds.map(sid => DB.stores.find(p => p.store_id === sid)).filter(Boolean);

  // Apply search
  if (q) stores = stores.filter(p => p.store_name.toLowerCase().includes(q) || p.ch_code.toLowerCase().includes(q));

  // Apply status filter
  if (statusFilter) {
    stores = stores.filter(p => {
      const storeEnrollments = allEnrollments.filter(e => e.store_id === p.store_id);
      if (statusFilter === 'active')   return storeEnrollments.some(e => e.active);
      if (statusFilter === 'pending')  return storeEnrollments.every(e => e.active && !e.installed_date);
      if (statusFilter === 'resigned') return storeEnrollments.every(e => !e.active && e.resigned_date);
      return true;
    });
  }

  document.getElementById('client-stores-tbody').innerHTML = stores.length ? stores.map(p => {
    const storeEnrollments = allEnrollments.filter(e => e.store_id === p.store_id);
    const hasActive  = storeEnrollments.some(e => e.active && e.installed_date);
    const hasPending = storeEnrollments.some(e => e.active && !e.installed_date);
    const hasResigned= storeEnrollments.some(e => !e.active && e.resigned_date);
    const statusBadge = hasActive
      ? '<span class="badge badge-green">Active</span>'
      : hasPending
        ? '<span class="badge badge-amber">Pending</span>'
        : hasResigned
          ? '<span class="badge badge-red">Resigned</span>'
          : '<span class="badge badge-gray">—</span>';
    return `<tr style="cursor:pointer;" onclick="showStoreRecord('${p.store_id}')">
      <td class="td-mono">${p.ch_code}</td>
      <td>${p.store_name}</td>
      <td><span class="badge badge-gray">${p.state || p.state || getState(p.street_address)||'—'}</span></td>
      <td>${statusBadge}</td>
      <td>${activeBadge(p.active)}</td>
    </tr>`;
  }).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-3);">No stores found</td></tr>';
}

function exportClientStores() {
  const allEnrollments = DB.service_enrollments.filter(e =>
    e.client_id === currentClient.client_id &&
    (!clientServiceFilter || e.service_id === clientServiceFilter)
  );
  const stores = [...new Set(allEnrollments.map(e => e.store_id))]
    .map(sid => DB.stores.find(p => p.store_id === sid)).filter(Boolean)
    .sort((a, b) => a.store_name.localeCompare(b.store_name));

  const headers = ['CH Code', 'Store Name', 'Address', 'State', 'Phone', 'Enrollment Status', 'Active'];
  const rows = stores.map(p => {
    const enr = allEnrollments.filter(e => e.store_id === p.store_id);
    const status = enr.some(e => e.active && e.installed_date) ? 'Active'
                 : enr.some(e => e.active && !e.installed_date) ? 'Pending'
                 : enr.some(e => !e.active && e.resigned_date)  ? 'Resigned' : '—';
    return [p.ch_code, p.store_name, p.street_address||'', p.state||getState(p.street_address), p.phone||'', status, p.active?'Active':'Inactive'];
  });
  downloadCSV(`${currentClient.client_name} Stores.csv`, headers, rows);
}

function renderClientGroups() {
  const primary   = DB.groups.filter(g => g.client_id === currentClient.client_id);
  const secondary = (DB.secondary_groups || []).filter(g => g.client_id === currentClient.client_id);
  const all = [
    ...primary.map(g => ({ ...g, _type: 'primary' })),
    ...secondary.map(g => ({ ...g, group_id: g.secondary_group_id, group_name: g.secondary_group_name, _type: 'secondary' }))
  ];

  document.getElementById('client-groups-list').innerHTML = all.length ? all.map(g => {
    const typeChip = g._type === 'primary'
      ? '<span class="badge badge-navy">Primary</span>'
      : '<span class="badge badge-amber">Secondary</span>';
    const storeCount = g._type === 'primary'
      ? new Set(DB.service_enrollments.filter(e => e.group_id === g.group_id && e.active).map(e => e.store_id)).size
      : (DB.secondary_group_stores || []).filter(x => x.secondary_group_id === g.group_id).length;
    // Use the original DB id for each type to avoid cross-table ID collisions
    const dbId = g._type === 'primary' ? g.group_id : g.secondary_group_id;
    return `<div class="card" style="margin-bottom:10px;">
      <div class="card-body" style="padding:14px 20px;display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:16px;flex:1;cursor:pointer;" onclick="showGroupRecord('${g._type}','${dbId}','client')">
          <div style="flex:1;">
            <div style="font-weight:500;font-size:14px;">${g.group_name}</div>
            <div style="font-size:12px;color:var(--text-3);margin-top:4px;display:flex;gap:8px;align-items:center;">
              ${typeChip}
              ${activeBadge(g.active)}
              <span>${storeCount} store${storeCount !== 1 ? 's' : ''}</span>
            </div>
          </div>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </div>
        <div style="display:flex;gap:6px;margin-left:16px;">
          <button class="btn btn-secondary btn-sm" onclick="editClientGroup('${g._type}','${dbId}')">Edit</button>
        </div>
      </div>
    </div>`;
  }).join('') : '<div class="empty-state"><div class="empty-state-text">No groups for this client.</div></div>';
}

function editClientGroup(type, id) {
  const isPrimary = type === 'primary';
  const g = isPrimary
    ? DB.groups.find(x => x.group_id === parseInt(id))
    : (DB.secondary_groups || []).find(x => x.secondary_group_id === parseInt(id));
  if (!g) return;

  const currentName = isPrimary ? g.group_name : g.secondary_group_name;
  const currentType = isPrimary ? 'primary' : 'secondary';

  openModal('Edit Group', `
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Group Name *</label>
      <input class="form-input" id="eg-name" value="${currentName}">
    </div>
    <div class="form-group">
      <label class="form-label">Group Type</label>
      <select class="form-select" id="eg-type">
        <option value="primary" ${currentType === 'primary' ? 'selected' : ''}>Primary</option>
        <option value="secondary" ${currentType === 'secondary' ? 'selected' : ''}>Secondary</option>
      </select>
    </div>`, () => {
    const newName = document.getElementById('eg-name').value.trim();
    const newType = document.getElementById('eg-type').value;
    if (!newName) return alert('Group name is required');
    const dupe = groupNameExistsForClient(
      g.client_id, newName,
      isPrimary ? g.group_id : null,
      isPrimary ? null : g.secondary_group_id
    );
    if (dupe) return alert(`A group named "${dupe}" already exists for this client.`);

    if (isPrimary && newType === 'primary') {
      // Simple rename
      g.group_name = newName;
    } else if (!isPrimary && newType === 'secondary') {
      // Simple rename
      g.secondary_group_name = newName;
    } else if (isPrimary && newType === 'secondary') {
      // Convert primary → secondary
      const idx = DB.groups.findIndex(x => x.group_id === g.group_id);
      if (idx > -1) DB.groups.splice(idx, 1);
      if (!DB.secondary_groups) DB.secondary_groups = [];
      DB.secondary_groups.push({
        secondary_group_id: genId(),
        secondary_group_name: newName,
        client_id: g.client_id,
        visible_to_users: false,
        active: g.active
      });
    } else if (!isPrimary && newType === 'primary') {
      // Convert secondary → primary
      const idx = (DB.secondary_groups || []).findIndex(x => x.secondary_group_id === g.secondary_group_id);
      if (idx > -1) DB.secondary_groups.splice(idx, 1);
      DB.groups.push({
        group_id: genId(),
        group_name: newName,
        client_id: g.client_id,
        active: g.active
      });
    }

    closeModalDirect();
    renderClientGroups();
  });
}

function renderClientUsers() {
  const users = DB.users.filter(u=>u.client_id===currentClient.client_id && getUserBehaviour(u)!=='store_user' && getUserBehaviour(u)!=='superadmin');
  document.getElementById('client-users-tbody').innerHTML = users.length ? users.map(u=>`
    <tr>
      <td><strong style="font-weight:500;">${u.display_name}</strong></td>
      <td style="color:var(--text-2);">${u.email}</td>
      <td>${roleBadge(u.role_id)}</td>
      <td>${activeBadge(u.active)}</td>
    </tr>`).join('') : '<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--text-3);">No users assigned</td></tr>';
}

function renderClientSystems() {
  const settings = DB.client_service_settings.filter(cs => cs.client_id === currentClient.client_id);
  document.getElementById('client-services-tbody').innerHTML = settings.length
    ? settings.map(cs => {
        const s = DB.services.find(x => x.service_id === cs.service_id);
        if (!s) return '';
        const locked = !!cs.custom_url;
        return `<tr>
          <td><strong style="font-weight:500;">${s.service_name}</strong></td>
          <td style="font-size:12px;color:var(--text-2);">${s.default_url}</td>
          <td>
            <div style="display:flex;flex-direction:column;gap:4px;">
              <div style="display:flex;gap:6px;align-items:center;">
                <input class="form-input" id="url-${cs.service_id}" style="font-size:12px;min-width:300px;${locked?'background:var(--bg-2);cursor:default;':''}" placeholder="Uses default" value="${cs.custom_url||''}" ${locked?'readonly':''}>
                <button class="btn btn-secondary btn-sm" onclick="${locked?`clearClientServiceUrl('${currentClient.client_id}',${cs.service_id},this)`:`saveClientServiceUrl('${currentClient.client_id}',${cs.service_id},this)`}">${locked?'Clear':'Save'}</button>
              </div>
              <span id="url-msg-${cs.service_id}" style="font-size:11px;color:#2e7d32;display:none;">Restored to default URL</span>
            </div>
          </td>
          <td><button class="btn btn-danger btn-sm" onclick="removeClientSystem(${s.service_id})">Remove</button></td>
        </tr>`;
      }).join('')
    : '<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--text-3);">No services configured. Add a service to enable enrollments.</td></tr>';
}

function showAddClientSystemModal() {
  const existing  = DB.client_service_settings.filter(cs => cs.client_id === currentClient.client_id).map(cs => cs.service_id);
  const available = DB.services.filter(s => s.active && !existing.includes(s.service_id));
  if (!available.length) { alert('All active services have already been added to this client.'); return; }
  const options = available.map(s => `<option value="${s.service_id}">${s.service_name}</option>`).join('');
  openModal('Add System', `
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Service *</label>
      <select class="form-select" id="ns-service">${options}</select>
    </div>
    <div class="form-group"><label class="form-label">Custom URL <span style="font-weight:400;color:var(--text-3);">(optional)</span></label>
      <input class="form-input" id="ns-url" placeholder="Leave blank to use the service default">
    </div>`, () => {
    const serviceId = parseInt(document.getElementById('ns-service').value);
    const customUrl = document.getElementById('ns-url').value.trim();
    DB.client_service_settings.push({ id: genId(), client_id: currentClient.client_id, service_id: serviceId, custom_url: customUrl });
    closeModalDirect(); renderClientSystems();
  });
}

function removeClientSystem(service_id) {
  const active = DB.service_enrollments.filter(e => e.client_id === currentClient.client_id && e.service_id === service_id && e.active);
  if (active.length) {
    alert(`Cannot remove — ${active.length} active enrollment${active.length > 1 ? 's' : ''} exist for this service under this client. Resign them first.`);
    return;
  }
  if (!confirm(`Remove ${getServiceName(service_id)} from ${currentClient.client_name}? This will prevent new enrollments for this service.`)) return;
  const idx = DB.client_service_settings.findIndex(cs => cs.client_id === currentClient.client_id && cs.service_id === service_id);
  if (idx > -1) DB.client_service_settings.splice(idx, 1);
  renderClientSystems();
}

function saveClientServiceUrl(client_id, service_id, btn) {
  const input = document.getElementById('url-' + service_id);
  const url   = input.value.trim();
  if (!url) { alert('Please enter a URL, or use Clear to restore the service default.'); return; }
  try { new URL(url); } catch (_) { alert('Please enter a valid URL including the protocol (e.g. https://example.com).'); return; }
  let setting = DB.client_service_settings.find(cs => cs.client_id === client_id && cs.service_id === service_id);
  if (setting) setting.custom_url = url;
  else DB.client_service_settings.push({ id: genId(), client_id, service_id, custom_url: url });
  input.readOnly = true;
  input.style.background = 'var(--bg-2)';
  input.style.cursor = 'default';
  btn.textContent = 'Clear';
  btn.onclick = function() { clearClientServiceUrl(client_id, service_id, this); };
}

function clearClientServiceUrl(client_id, service_id, btn) {
  const input   = document.getElementById('url-' + service_id);
  const msg     = document.getElementById('url-msg-' + service_id);
  const setting = DB.client_service_settings.find(cs => cs.client_id === client_id && cs.service_id === service_id);
  if (setting) setting.custom_url = '';
  input.value    = '';
  input.readOnly = false;
  input.style.background = '';
  input.style.cursor     = '';
  btn.textContent = 'Save';
  btn.onclick = function() { saveClientServiceUrl(client_id, service_id, this); };
  if (msg) { msg.style.display = 'block'; setTimeout(() => { msg.style.display = 'none'; }, 2500); }
}

function toggleClientEdit() {
  const c = currentClient;
  openModal('Edit Client', `
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Client Name *</label>
      <input class="form-input" id="ec-name" value="${c.client_name}">
    </div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Type</label>
      <select class="form-select" id="ec-type">
        <option value="standard" ${c.client_type==='standard'?'selected':''}>Standard</option>
        <option value="owner_group" ${c.client_type==='owner_group'?'selected':''}>Owner Group</option>
      </select>
    </div>
    <div class="form-group" style="margin-bottom:16px;"><label class="form-label">Status</label>
      <select class="form-select" id="ec-active">
        <option value="true" ${c.active?'selected':''}>Active</option>
        <option value="false" ${!c.active?'selected':''}>Inactive</option>
      </select>
    </div>
    <div style="border-top:1px solid var(--border);margin-bottom:12px;padding-top:12px;font-size:12px;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;">Key Contact</div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Name</label>
      <input class="form-input" id="ec-kc-name" value="${c.key_contact_name||''}">
    </div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Phone</label>
      <input class="form-input" id="ec-kc-phone" value="${c.key_contact_phone||''}" oninput="this.value=this.value.replace(/[^0-9\\s]/g,'')">
    </div>
    <div class="form-group" style="margin-bottom:16px;"><label class="form-label">Email</label>
      <input class="form-input" id="ec-kc-email" value="${c.key_contact_email||''}">
    </div>
    <div style="border-top:1px solid var(--border);margin-bottom:12px;padding-top:12px;font-size:12px;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;">Address</div>
    <div style="display:grid;grid-template-columns:80px 1fr 80px;gap:8px;margin-bottom:12px;">
      <div><label class="form-label">No.</label><input class="form-input" id="ec-addr-num" value="${c.address_num||''}"></div>
      <div><label class="form-label">Street Name</label><input class="form-input" id="ec-addr-name" value="${c.address_name||''}"></div>
      <div><label class="form-label">Type</label><input class="form-input" id="ec-addr-type" value="${c.address_type||''}" placeholder="St"></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
      <div><label class="form-label">Suburb</label><input class="form-input" id="ec-addr-suburb" value="${c.address_suburb||''}"></div>
      <div><label class="form-label">City</label><input class="form-input" id="ec-addr-city" value="${c.address_city||''}"></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 80px;gap:8px;">
      <div><label class="form-label">State</label><input class="form-input" id="ec-addr-state" value="${c.address_state||''}"></div>
      <div><label class="form-label">Postcode</label><input class="form-input" id="ec-addr-postcode" value="${c.address_postcode||''}"></div>
    </div>`, () => {
    const name  = document.getElementById('ec-name').value.trim();
    const email = document.getElementById('ec-kc-email').value.trim();
    if (!name) return alert('Client name is required.');
    const dupe = clientNameExists(name, c.client_id);
    if (dupe) return alert(`A client named "${dupe}" already exists.`);
    if (email && !isValidEmail(email)) return alert('Please enter a valid email address.');
    c.client_name       = name;
    c.client_type       = document.getElementById('ec-type').value;
    c.active            = document.getElementById('ec-active').value === 'true';
    c.key_contact_name  = document.getElementById('ec-kc-name').value.trim();
    c.key_contact_phone = document.getElementById('ec-kc-phone').value.trim();
    c.key_contact_email = email;
    c.address_num       = document.getElementById('ec-addr-num').value.trim();
    c.address_name      = document.getElementById('ec-addr-name').value.trim();
    c.address_type      = document.getElementById('ec-addr-type').value.trim();
    c.address_suburb    = document.getElementById('ec-addr-suburb').value.trim();
    c.address_city      = document.getElementById('ec-addr-city').value.trim();
    c.address_postcode  = document.getElementById('ec-addr-postcode').value.trim();
    c.address_state     = document.getElementById('ec-addr-state').value.trim();
    closeModalDirect();
    populateClientRecord();
  });
}

// ── Add Client modal ──
function showAddClientModal() {
  openModal('Add Client', `
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Client Name *</label>
      <input class="form-input" id="nc-name">
    </div>
    <div class="form-group" style="margin-bottom:16px;"><label class="form-label">Type</label>
      <select class="form-select" id="nc-type"><option value="standard">Standard</option><option value="owner_group">Owner Group</option></select>
    </div>
    <div style="border-top:1px solid var(--border);margin-bottom:12px;padding-top:12px;font-size:12px;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;">Key Contact</div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Name</label>
      <input class="form-input" id="nc-kc-name">
    </div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Phone</label>
      <input class="form-input" id="nc-kc-phone" oninput="this.value=this.value.replace(/[^0-9\\s]/g,'')">
    </div>
    <div class="form-group" style="margin-bottom:16px;"><label class="form-label">Email</label>
      <input class="form-input" id="nc-kc-email">
    </div>
    <div style="border-top:1px solid var(--border);margin-bottom:12px;padding-top:12px;font-size:12px;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;">Address</div>
    <div style="display:grid;grid-template-columns:80px 1fr 80px;gap:8px;margin-bottom:12px;">
      <div><label class="form-label">No.</label><input class="form-input" id="nc-addr-num"></div>
      <div><label class="form-label">Street Name</label><input class="form-input" id="nc-addr-name"></div>
      <div><label class="form-label">Type</label><input class="form-input" id="nc-addr-type" placeholder="St"></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
      <div><label class="form-label">Suburb</label><input class="form-input" id="nc-addr-suburb"></div>
      <div><label class="form-label">City</label><input class="form-input" id="nc-addr-city"></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 80px;gap:8px;">
      <div><label class="form-label">State</label><input class="form-input" id="nc-addr-state"></div>
      <div><label class="form-label">Postcode</label><input class="form-input" id="nc-addr-postcode"></div>
    </div>`, () => {
    const name  = document.getElementById('nc-name').value.trim();
    const email = document.getElementById('nc-kc-email').value.trim();
    if (!name) return alert('Client name is required.');
    const dupe = clientNameExists(name);
    if (dupe) return alert(`A client named "${dupe}" already exists.`);
    if (email && !isValidEmail(email)) return alert('Please enter a valid email address.');
    DB.clients.push({
      client_id:         genGuid(),
      client_name:       name,
      client_type:       document.getElementById('nc-type').value,
      active:            true,
      key_contact_name:  document.getElementById('nc-kc-name').value.trim(),
      key_contact_phone: document.getElementById('nc-kc-phone').value.trim(),
      key_contact_email: email,
      address_num:       document.getElementById('nc-addr-num').value.trim(),
      address_name:      document.getElementById('nc-addr-name').value.trim(),
      address_type:      document.getElementById('nc-addr-type').value.trim(),
      address_suburb:    document.getElementById('nc-addr-suburb').value.trim(),
      address_city:      document.getElementById('nc-addr-city').value.trim(),
      address_postcode:  document.getElementById('nc-addr-postcode').value.trim(),
      address_state:     document.getElementById('nc-addr-state').value.trim(),
    });
    closeModalDirect(); renderClients();
  });
}

function showAddGroupModal() {
  openModal('Add Group', `
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Group Name *</label>
      <input class="form-input" id="ng-name">
    </div>
    <div class="form-group">
      <label class="form-label">Group Type</label>
      <select class="form-select" id="ng-type">
        <option value="primary">Primary</option>
        <option value="secondary">Secondary</option>
      </select>
    </div>`, () => {
    const name = document.getElementById('ng-name').value.trim();
    if (!name) return alert('Group name is required');
    const dupe = groupNameExistsForClient(currentClient.client_id, name);
    if (dupe) return alert(`A group named "${dupe}" already exists for this client.`);
    const type = document.getElementById('ng-type').value;
    if (type === 'primary') {
      DB.groups.push({ group_id: genId(), client_id: currentClient.client_id, group_name: name, active: true });
    } else {
      if (!DB.secondary_groups) DB.secondary_groups = [];
      DB.secondary_groups.push({ secondary_group_id: genId(), secondary_group_name: name, client_id: currentClient.client_id, visible_to_users: false, active: true });
    }
    closeModalDirect();
    renderClientGroups();
  });
}


