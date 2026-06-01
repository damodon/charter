// ════════════════════════════════════════
// GROUPS — list and record (primary + secondary)
// ════════════════════════════════════════

let groupsPage = 1;
let groupsPerPage = 10;
let filteredGroups = [];
let groupsSort = { col: 'active', dir: 1 };

function sortGroupsBy(col) {
  if (groupsSort.col === col) groupsSort.dir *= -1;
  else { groupsSort.col = col; groupsSort.dir = 1; }
  renderGroupsTable();
}

function buildAllGroups() {
  const primary   = DB.groups.map(g=>({...g, _type:'primary',   _id:'p_'+g.group_id}));
  const secondary = (DB.secondary_groups||[]).map(g=>({
    ...g,
    group_id:   g.secondary_group_id,
    group_name: g.secondary_group_name,
    _type:      'secondary',
    _id:        's_'+g.secondary_group_id
  }));
  return [...primary, ...secondary];
}

// ── Groups List ──
function renderGroups() {
  const sel = document.getElementById('group-filter-client');
  if (sel) {
    sel.innerHTML = '<option value="">All clients</option>' +
      DB.clients.map(c=>`<option value="${c.client_id}">${c.client_name}</option>`).join('');
  }
  filteredGroups = buildAllGroups();
  renderGroupsTable();
}

function filterGroups() {
  const q       = (document.getElementById('group-search').value||'').toLowerCase();
  const clientF = document.getElementById('group-filter-client').value;
  const typeF   = document.getElementById('group-filter-type').value;
  const activeF = document.getElementById('group-filter-active')?.value || '';
  filteredGroups = buildAllGroups().filter(g=>{
    if (q       && !g.group_name.toLowerCase().includes(q)) return false;
    if (clientF && g.client_id !== clientF)                 return false;
    if (typeF   && g._type !== typeF)                       return false;
    if (activeF && String(g.active) !== activeF)            return false;
    return true;
  });
  groupsPage = 1;
  renderGroupsTable();
}

function renderGroupsTable() {
  // Pre-compute store counts for sorting
  const withCounts = filteredGroups.map(g => ({
    ...g,
    _storeCount: g._type === 'primary'
      ? new Set(DB.service_enrollments.filter(e=>e.group_id===g.group_id&&e.active).map(e=>e.store_id)).size
      : (DB.secondary_group_stores||[]).filter(x=>x.secondary_group_id===g.secondary_group_id).length,
  }));

  // Sort
  const { col, dir } = groupsSort;
  withCounts.sort((a, b) => {
    let av, bv;
    if      (col === 'name')   { av = a.group_name.toLowerCase();      bv = b.group_name.toLowerCase(); }
    else if (col === 'client') { av = getClientName(a.client_id).toLowerCase(); bv = getClientName(b.client_id).toLowerCase(); }
    else if (col === 'count')  { av = a._storeCount;                   bv = b._storeCount; }
    else if (col === 'type')   { av = a._type;                         bv = b._type; }
    else if (col === 'active') { av = a.active ? 0 : 1;                bv = b.active ? 0 : 1; }
    if (av < bv) return -1 * dir;
    if (av > bv) return  1 * dir;
    return a.group_name.localeCompare(b.group_name);
  });

  // Render thead with sort indicators
  const cols = [
    { key: 'name',   label: 'Group Name',  width: '35%' },
    { key: 'client', label: 'Client',       width: '25%' },
    { key: 'count',  label: 'Store Count',  width: '12%' },
    { key: 'type',   label: 'Group Type',   width: '15%' },
    { key: 'active', label: 'Status',       width: '13%' },
  ];
  document.getElementById('groups-thead').innerHTML =
    '<colgroup>' + cols.map(c => `<col style="width:${c.width}">`).join('') + '</colgroup>' +
    '<tr>' + cols.map(c => {
      const isActive = groupsSort.col === c.key;
      const arrow    = isActive ? (groupsSort.dir === 1 ? ' ↑' : ' ↓') : ' ⇅';
      return `<th style="cursor:pointer;user-select:none;" onclick="sortGroupsBy('${c.key}')">${c.label}<span style="color:${isActive?'var(--navy)':'var(--text-3)'};font-size:11px;">${arrow}</span></th>`;
    }).join('') + '</tr>';

  const total = withCounts.length;
  const page  = withCounts.slice((groupsPage-1)*groupsPerPage, groupsPage*groupsPerPage);
  document.getElementById('groups-tbody').innerHTML = page.map(g => {
    const typeChip = g._type==='primary'
      ? '<span class="badge badge-navy">Primary</span>'
      : '<span class="badge badge-amber">Secondary</span>';
    return `<tr style="cursor:pointer;" onclick="showGroupRecord('${g._type}','${g._type==='primary'?g.group_id:g.secondary_group_id}')">
      <td><strong style="font-weight:500;">${g.group_name}</strong></td>
      <td>${getClientName(g.client_id)}</td>
      <td><strong style="font-weight:600;color:var(--navy);">${g._storeCount}</strong></td>
      <td>${typeChip}</td>
      <td>${activeBadge(g.active)}</td>
    </tr>`;
  }).join('');
  renderPagination('groups-pagination', total, groupsPage, groupsPerPage, (p)=>{ groupsPage=p; renderGroupsTable(); }, (pp)=>{ groupsPerPage=pp; groupsPage=1; renderGroupsTable(); });
}

// ── Group Record ──
let currentGroup = null, currentGroupType = null, groupReturnContext = 'groups';

function showGroupRecord(type, id, returnTo) {
  currentGroupType   = type;
  groupReturnContext = returnTo || 'groups';
  if (type==='primary') {
    currentGroup = DB.groups.find(g=>g.group_id===id);
  } else {
    currentGroup = (DB.secondary_groups||[]).find(g=>g.secondary_group_id===parseInt(id));
  }
  if (!currentGroup) return;
  showPage('group-record');
  populateGroupRecord();
}

function populateGroupRecord() {
  const g         = currentGroup;
  const isPrimary = currentGroupType==='primary';
  const name      = isPrimary ? g.group_name : g.secondary_group_name;

  // Context-aware back button
  const backBtn = document.querySelector('#page-group-record .back-btn');
  if (backBtn) {
    if (groupReturnContext === 'client') {
      backBtn.textContent = '← Back to ' + getClientName(g.client_id);
      backBtn.onclick = () => showPage('client-record');
    } else {
      backBtn.textContent = '← Back to Groups';
      backBtn.onclick = () => showPage('groups');
    }
  }

  document.getElementById('group-record-name').textContent = name;
  document.getElementById('group-record-meta').innerHTML   =
    `<span class="record-hero-chip">${getClientName(g.client_id)}</span>` +
    `<span class="record-hero-chip">${isPrimary ? 'Primary Group' : 'Secondary Group'}</span>`;

  // Wire up Edit button
  const editBtn = document.getElementById('group-edit-btn');
  if (editBtn) editBtn.onclick = () => editCurrentGroup();

  const storeIds = isPrimary
    ? [...new Set(DB.service_enrollments.filter(e=>e.group_id===g.group_id&&e.active).map(e=>e.store_id))]
    : (DB.secondary_group_stores||[]).filter(x=>x.secondary_group_id===g.secondary_group_id).map(x=>x.store_id);
  const stores = storeIds.map(sid=>DB.stores.find(p=>p.store_id===sid)).filter(Boolean);

  document.getElementById('group-stat-tiles').innerHTML = `
    <div class="stat-tile"><div class="stat-label">Total Stores</div><div class="stat-value">${stores.length}</div></div>`;

  document.getElementById('group-stores-tbody').innerHTML = stores.length ? stores.map(p=>`
    <tr style="cursor:pointer;" onclick="showStoreRecord('${p.store_id}')">
      <td class="td-mono">${p.ch_code}</td>
      <td>${p.store_name}</td>
      <td><span class="badge badge-gray">${p.state || getState(p.street_address)||'—'}</span></td>
      <td>${activeBadge(p.active)}</td>
    </tr>`).join('') : '<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--text-3);">No stores in this group</td></tr>';

  let users = [];
  if (isPrimary) {
    const accessIds = (DB.user_store_access||[]).filter(a=>storeIds.includes(a.store_id)).map(a=>a.user_id);
    users = DB.users.filter(u=>['account_manager','group_user'].includes(getUserBehaviour(u))&&u.client_id===g.client_id&&accessIds.includes(u.user_id));
  } else {
    const accessIds = (DB.user_secondary_group_access||[]).filter(a=>a.secondary_group_id===g.secondary_group_id).map(a=>a.user_id);
    users = DB.users.filter(u=>accessIds.includes(u.user_id));
  }
  document.getElementById('group-users-tbody').innerHTML = users.length ? users.map(u=>`
    <tr style="cursor:pointer;" onclick="showUserRecord('${u.user_id}')">
      <td><strong style="font-weight:500;">${u.display_name}</strong></td>
      <td style="color:var(--text-2);">${u.email}</td>
      <td>${roleBadge(u.role_id)}</td>
      <td>${activeBadge(u.active)}</td>
    </tr>`).join('') : '<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--text-3);">No users assigned</td></tr>';
}

function exportGroupStores() {
  const g = currentGroup;
  const isPrimary = currentGroupType === 'primary';
  const storeIds = isPrimary
    ? [...new Set(DB.service_enrollments.filter(e=>e.group_id===g.group_id&&e.active).map(e=>e.store_id))]
    : (DB.secondary_group_stores||[]).filter(x=>x.secondary_group_id===g.secondary_group_id).map(x=>x.store_id);
  const stores = storeIds.map(sid=>DB.stores.find(p=>p.store_id===sid)).filter(Boolean)
    .sort((a,b)=>a.store_name.localeCompare(b.store_name));

  const headers = ['CH Code', 'Store Name', 'Address', 'State', 'Phone', 'Active'];
  const rows = stores.map(p=>[p.ch_code, p.store_name, p.street_address||'', p.state||getState(p.street_address), p.phone||'', p.active?'Active':'Inactive']);
  downloadCSV(`${g.group_name} Stores.csv`, headers, rows);
}

// ── Edit Group (from Group View Screen) ──
function editCurrentGroup() {
  const g         = currentGroup;
  const isPrimary = currentGroupType === 'primary';
  const currentName = isPrimary ? g.group_name : g.secondary_group_name;

  openModal('Edit Group', `
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Group Name *</label>
      <input class="form-input" id="eg-name" value="${currentName}">
    </div>
    <div class="form-group">
      <label class="form-label">Group Type</label>
      <select class="form-select" id="eg-type">
        <option value="primary" ${isPrimary ? 'selected' : ''}>Primary</option>
        <option value="secondary" ${!isPrimary ? 'selected' : ''}>Secondary</option>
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
      g.group_name = newName;
    } else if (!isPrimary && newType === 'secondary') {
      g.secondary_group_name = newName;
    } else if (isPrimary && newType === 'secondary') {
      const idx = DB.groups.findIndex(x => x.group_id === g.group_id);
      if (idx > -1) DB.groups.splice(idx, 1);
      if (!DB.secondary_groups) DB.secondary_groups = [];
      const newId = genId();
      DB.secondary_groups.push({
        secondary_group_id:   newId,
        secondary_group_name: newName,
        client_id:            g.client_id,
        visible_to_users:     false,
        active:               g.active
      });
      currentGroupType = 'secondary';
      currentGroup     = DB.secondary_groups.find(x => x.secondary_group_id === newId);
    } else if (!isPrimary && newType === 'primary') {
      const idx = (DB.secondary_groups || []).findIndex(x => x.secondary_group_id === g.secondary_group_id);
      if (idx > -1) DB.secondary_groups.splice(idx, 1);
      const newId = genId();
      DB.groups.push({
        group_id:   newId,
        group_name: newName,
        client_id:  g.client_id,
        active:     g.active
      });
      currentGroupType = 'primary';
      currentGroup     = DB.groups.find(x => x.group_id === newId);
    }

    closeModalDirect();
    populateGroupRecord();
  });
}

// ── Add / Remove Stores modal ──
let groupStoresPending = null;

function openGroupStoresModal() {
  const g         = currentGroup;
  const isPrimary = currentGroupType === 'primary';

  // Current assigned store IDs
  const assignedIds = isPrimary
    ? [...new Set(DB.service_enrollments.filter(e => e.group_id === g.group_id && e.active).map(e => e.store_id))]
    : (DB.secondary_group_stores || []).filter(x => x.secondary_group_id === g.secondary_group_id).map(x => x.store_id);

  // Available pool
  let availableStores;
  if (isPrimary) {
    // Only stores enrolled with this client that have no group_id yet
    const eligibleIds = [...new Set(
      DB.service_enrollments
        .filter(e => e.client_id === g.client_id && e.active && !e.group_id)
        .map(e => e.store_id)
    )];
    availableStores = eligibleIds.map(sid => DB.stores.find(p => p.store_id === sid)).filter(Boolean);
  } else {
    // All stores enrolled with this client
    const eligibleIds = [...new Set(
      DB.service_enrollments
        .filter(e => e.client_id === g.client_id && e.active)
        .map(e => e.store_id)
    )];
    availableStores = eligibleIds.map(sid => DB.stores.find(p => p.store_id === sid)).filter(Boolean);
  }

  // All stores that can appear in either panel
  const assignedStores = assignedIds.map(sid => DB.stores.find(p => p.store_id === sid)).filter(Boolean);
  const allStores = [...availableStores, ...assignedStores.filter(p => !availableStores.find(a => a.store_id === p.store_id))];

  // Working state — mutated as user clicks, saved on confirm
  groupStoresPending = { assigned: new Set(assignedIds), allStores };

  // Set wide modal
  document.getElementById('modal-overlay').style.setProperty('--modal-width', '860px');
  document.getElementById('modal-title').textContent = 'Add / Remove Stores';
  document.getElementById('modal-body').innerHTML = `
    <div class="store-transfer-wrap">
      <div class="store-transfer-panel">
        <span class="store-panel-label">Available</span>
        <input class="form-input store-panel-search" id="gsm-left-q" placeholder="Search name, CH code, KIA ID, phone…" oninput="renderGroupStoresPanels()">
        <div class="store-panel-count" id="gsm-left-count"></div>
        <div class="store-panel-list" id="gsm-left"></div>
      </div>
      <div class="store-transfer-divider">⇄</div>
      <div class="store-transfer-panel">
        <span class="store-panel-label">Assigned</span>
        <input class="form-input store-panel-search" id="gsm-right-q" placeholder="Search name, CH code, KIA ID, phone…" oninput="renderGroupStoresPanels()">
        <div class="store-panel-count" id="gsm-right-count"></div>
        <div class="store-panel-list" id="gsm-right"></div>
      </div>
    </div>`;

  modalConfirmFn = saveGroupStores;
  document.getElementById('modal-overlay').classList.add('open');
  renderGroupStoresPanels();
}

function storeMatchesQuery(p, q) {
  if (!q) return true;
  const n = q.toLowerCase();
  return (p.store_name || '').toLowerCase().includes(n)
    || (p.ch_code || '').toLowerCase().includes(n)
    || String(p.kia_id || '').includes(n)
    || (p.phone || '').replace(/\s/g, '').includes(n.replace(/\s/g, ''));
}

function buildStoreCard(p, fromSide, toggleFn='toggleGroupStore') {
  const state = p.state || p.state || getState(p.street_address) || '—';
  const phone = p.phone || '—';
  const kia   = p.kia_id || '—';
  return `<div class="store-card" onclick="${toggleFn}('${p.store_id}','${fromSide}')">
    <div class="store-card-top">
      <span class="store-card-ch">${p.ch_code}</span>
      <span class="store-card-state">${state}</span>
    </div>
    <div class="store-card-name">${p.store_name}</div>
    <div class="store-card-meta">KIA: ${kia} · ${phone}</div>
  </div>`;
}

function renderGroupStoresPanels() {
  if (!groupStoresPending) return;
  const { assigned, allStores } = groupStoresPending;
  const leftQ  = (document.getElementById('gsm-left-q')  || {}).value || '';
  const rightQ = (document.getElementById('gsm-right-q') || {}).value || '';

  const leftStores  = allStores.filter(p => !assigned.has(p.store_id) && storeMatchesQuery(p, leftQ));
  const rightStores = allStores.filter(p =>  assigned.has(p.store_id) && storeMatchesQuery(p, rightQ));

  const leftEl  = document.getElementById('gsm-left');
  const rightEl = document.getElementById('gsm-right');
  if (!leftEl || !rightEl) return;

  leftEl.innerHTML  = leftStores.length
    ? leftStores.map(p => buildStoreCard(p, 'left')).join('')
    : '<div class="store-panel-empty">No stores available</div>';
  rightEl.innerHTML = rightStores.length
    ? rightStores.map(p => buildStoreCard(p, 'right')).join('')
    : '<div class="store-panel-empty">No stores assigned</div>';

  const leftCount  = document.getElementById('gsm-left-count');
  const rightCount = document.getElementById('gsm-right-count');
  if (leftCount)  leftCount.textContent  = `${leftStores.length} store${leftStores.length !== 1 ? 's' : ''}`;
  if (rightCount) rightCount.textContent = `${rightStores.length} store${rightStores.length !== 1 ? 's' : ''}`;
}

function toggleGroupStore(store_id, fromSide) {
  if (!groupStoresPending) return;
  if (fromSide === 'left') {
    groupStoresPending.assigned.add(store_id);
  } else {
    groupStoresPending.assigned.delete(store_id);
  }
  renderGroupStoresPanels();
}

function saveGroupStores() {
  const g         = currentGroup;
  const isPrimary = currentGroupType === 'primary';
  const { assigned } = groupStoresPending;

  if (isPrimary) {
    const originalIds = new Set(
      DB.service_enrollments.filter(e => e.group_id === g.group_id && e.active).map(e => e.store_id)
    );
    // Add newly assigned stores — set group_id on their enrollments
    assigned.forEach(sid => {
      if (!originalIds.has(sid)) {
        DB.service_enrollments
          .filter(e => e.store_id === sid && e.client_id === g.client_id && e.active && !e.group_id)
          .forEach(e => { e.group_id = g.group_id; });
      }
    });
    // Remove unassigned stores — null out group_id
    originalIds.forEach(sid => {
      if (!assigned.has(sid)) {
        DB.service_enrollments
          .filter(e => e.store_id === sid && e.group_id === g.group_id)
          .forEach(e => { e.group_id = null; });
      }
    });
  } else {
    // Secondary: rebuild join table entries for this group
    // Only allow stores with an active enrollment for this client
    const activeStoreIds = new Set(
      DB.service_enrollments
        .filter(e => e.client_id === g.client_id && e.active)
        .map(e => e.store_id)
    );
    if (!DB.secondary_group_stores) DB.secondary_group_stores = [];
    DB.secondary_group_stores = DB.secondary_group_stores
      .filter(x => x.secondary_group_id !== g.secondary_group_id);
    assigned.forEach(sid => {
      if (activeStoreIds.has(sid)) {
        DB.secondary_group_stores.push({
          id:                 genId(),
          secondary_group_id: g.secondary_group_id,
          store_id:           sid,
          client_id:          g.client_id
        });
      }
    });
  }

  // Reset modal width and close
  document.getElementById('modal-overlay').style.removeProperty('--modal-width');
  groupStoresPending = null;
  closeModalDirect();
  populateGroupRecord();
}

// ── Add Group modal (from Groups nav page) ──
function showAddGroupDirectModal() {
  const clientOpts = DB.clients.map(c=>`<option value="${c.client_id}">${c.client_name}</option>`).join('');
  openModal('Add Group', `
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Group Name *</label><input class="form-input" id="ngd-name"></div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Client *</label><select class="form-select" id="ngd-client">${clientOpts}</select></div>
    <div class="form-group"><label class="form-label">Group Type</label>
      <select class="form-select" id="ngd-type"><option value="primary">Primary</option><option value="secondary">Secondary</option></select>
    </div>`, ()=>{
    const name = document.getElementById('ngd-name').value.trim();
    if (!name) return alert('Group name required');
    const cid  = document.getElementById('ngd-client').value;
    const dupe = groupNameExistsForClient(cid, name);
    if (dupe) return alert(`A group named "${dupe}" already exists for this client.`);
    const type = document.getElementById('ngd-type').value;
    if (type==='primary') {
      DB.groups.push({group_id:genId(), client_id:cid, group_name:name, active:true});
    } else {
      if (!DB.secondary_groups) DB.secondary_groups = [];
      DB.secondary_groups.push({secondary_group_id:genId(), secondary_group_name:name, client_id:cid, visible_to_users:false, active:true});
    }
    closeModalDirect(); renderGroups();
  });
}
