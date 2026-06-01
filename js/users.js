// ════════════════════════════════════════
// USERS — list and record
// ════════════════════════════════════════

let usersPage = 1;
let usersPerPage = 10;
let filteredUsers = [];
let currentUserRecord = null;
let usersSort = { col: 'active', dir: 1 };

function sortUsersBy(col) {
  if (usersSort.col === col) usersSort.dir *= -1;
  else { usersSort.col = col; usersSort.dir = 1; }
  renderUsersTable();
}
let userStoresPending = null;

let _userProceedWarning = false;

function _setUserNotice(noticeId, cls, html) {
  const el = document.getElementById(noticeId);
  if (el) el.innerHTML = html
    ? `<div class="notice ${cls}" style="margin-bottom:12px;">${html}</div>`
    : '';
}

// Returns false if validation should halt (hard block, or warning not yet acknowledged).
// noticeId: element to render inline notice into ('nu-notice' or 'ue-notice').
// On first warning hit, renders amber notice and sets _userProceedWarning — caller must
// return without saving. On second call with same warning still present, proceeds.
function validateUserIdentity(display, firstName, lastName, email, excludeId, noticeId) {
  const others = DB.users.filter(u => u.user_id !== excludeId);

  if (others.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    _setUserNotice(noticeId, 'notice-rose', `Email <strong>${email}</strong> is already in use by another user.`);
    _userProceedWarning = false;
    return false;
  }

  const displayMatch = display && others.find(u => u.display_name.toLowerCase() === display.toLowerCase());
  const fullName     = (firstName + ' ' + lastName).trim().toLowerCase();
  const nameMatch    = fullName && others.find(u =>
    (u.first_name + ' ' + u.last_name).trim().toLowerCase() === fullName
  );

  if (displayMatch && nameMatch && displayMatch.user_id === nameMatch.user_id) {
    _setUserNotice(noticeId, 'notice-rose',
      `A user with display name <strong>${display}</strong> and name <strong>${firstName} ${lastName}</strong> already exists.`);
    _userProceedWarning = false;
    return false;
  }

  const warnings = [];
  if (displayMatch) warnings.push(`Display name <strong>${display}</strong> is already in use.`);
  if (nameMatch)    warnings.push(`The name <strong>${firstName} ${lastName}</strong> is already in use.`);

  if (warnings.length && !_userProceedWarning) {
    _setUserNotice(noticeId, 'notice-amber',
      warnings.join(' ') + ' Click Save again to proceed anyway.');
    _userProceedWarning = true;
    return false;
  }

  _setUserNotice(noticeId, '', '');
  _userProceedWarning = false;
  return true;
}

// ── Users List ──
function filterUsers() {
  const q      = document.getElementById('user-search').value.toLowerCase();
  const role   = document.getElementById('user-filter-role').value;
  const active = document.getElementById('user-filter-active').value;
  filteredUsers = DB.users.filter(u => {
    const matchQ      = !q || u.display_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchRole   = !role   || u.role_id === parseInt(role);
    const matchActive = active === '' || String(u.active) === active;
    return matchQ && matchRole && matchActive;
  });
  usersPage = 1;
  renderUsersTable();
}

function renderUsers() {
  filteredUsers = [...DB.users];
  const roleSelect = document.getElementById('user-filter-role');
  const currentVal = roleSelect.value;
  roleSelect.innerHTML = '<option value="">All roles</option>' +
    [...DB.role_definitions]
      .sort((a, b) => a.display_name.localeCompare(b.display_name))
      .map(r => `<option value="${r.role_id}"${String(r.role_id) === currentVal ? ' selected' : ''}>${r.display_name}</option>`)
      .join('');
  renderUsersTable();
}

function renderUsersTable() {
  const cols = [
    { key: 'name',   label: 'Name',   width: '22%' },
    { key: 'email',  label: 'Email',  width: '28%' },
    { key: 'role',   label: 'Role',   width: '15%' },
    { key: 'client', label: 'Client', width: '22%' },
    { key: 'active', label: 'Status', width: '13%' },
  ];

  const { col, dir } = usersSort;
  const sorted = [...filteredUsers].sort((a, b) => {
    let av, bv;
    if      (col === 'name')   { av = (a.display_name || '').toLowerCase();         bv = (b.display_name || '').toLowerCase(); }
    else if (col === 'email')  { av = (a.email || '').toLowerCase();                bv = (b.email || '').toLowerCase(); }
    else if (col === 'role')   { av = (DB.role_definitions.find(r=>r.role_id===a.role_id)?.display_name||'').toLowerCase(); bv = (DB.role_definitions.find(r=>r.role_id===b.role_id)?.display_name||'').toLowerCase(); }
    else if (col === 'client') { av = getClientName(a.client_id).toLowerCase();     bv = getClientName(b.client_id).toLowerCase(); }
    else if (col === 'active') { av = a.active ? 0 : 1;                             bv = b.active ? 0 : 1; }
    if (av < bv) return -1 * dir;
    if (av > bv) return  1 * dir;
    return (a.display_name || '').localeCompare(b.display_name || '');
  });

  document.getElementById('users-thead').innerHTML =
    '<colgroup>' + cols.map(c => `<col style="width:${c.width}">`).join('') + '</colgroup>' +
    '<tr>' + cols.map(c => {
      const isActive = usersSort.col === c.key;
      const arrow    = isActive ? (usersSort.dir === 1 ? ' ↑' : ' ↓') : ' ⇅';
      return `<th style="cursor:pointer;user-select:none;" onclick="sortUsersBy('${c.key}')">${c.label}<span style="color:${isActive?'var(--navy)':'var(--text-3)'};font-size:11px;">${arrow}</span></th>`;
    }).join('') + '</tr>';

  const total = sorted.length;
  const page  = sorted.slice((usersPage-1)*usersPerPage, usersPage*usersPerPage);
  document.getElementById('users-tbody').innerHTML = page.map(u => `
    <tr style="cursor:pointer;" onclick="showUserRecord('${u.user_id}')">
      <td>
        <strong style="font-weight:500;">${u.display_name}</strong>
        <div style="font-size:11px;color:var(--text-3);">${u.first_name} ${u.last_name}</div>
      </td>
      <td style="color:var(--text-2);font-size:13px;">${u.email}</td>
      <td>${roleBadge(u.role_id)}</td>
      <td style="color:var(--text-2);font-size:13px;">${u.client_id ? getClientName(u.client_id) : '—'}</td>
      <td>${activeBadge(u.active)}</td>
    </tr>`).join('');
  renderPagination('users-pagination', total, usersPage, usersPerPage, (p) => { usersPage = p; renderUsersTable(); }, (pp) => { usersPerPage = pp; usersPage = 1; renderUsersTable(); });
}

// ── User Record ──
function showUserRecord(user_id, initialTab = 'details') {
  currentUserRecord = DB.users.find(u => u.user_id === user_id);
  if (!currentUserRecord) return;
  showPage('user-record');
  populateUserRecord();
  if (initialTab !== 'details') {
    document.querySelectorAll('#page-user-record .tab-content').forEach(c => c.classList.remove('active'));
    document.querySelectorAll('#page-user-record .tab-btn').forEach(b => b.classList.remove('active'));
    const content = document.getElementById(`user-tab-${initialTab}`);
    const btn = [...document.querySelectorAll('#page-user-record .tab-btn')]
      .find(b => b.getAttribute('onclick') && b.getAttribute('onclick').includes(`'${initialTab}'`));
    if (content) content.classList.add('active');
    if (btn)     btn.classList.add('active');
  }
}

function populateUserRecord() {
  const u = currentUserRecord;
  const storeCount = (DB.user_store_access || []).filter(a => a.user_id === u.user_id).length;
  document.getElementById('user-record-name').textContent = u.display_name;
  document.getElementById('user-record-meta').innerHTML =
    roleBadge(u.role_id) +
    (u.client_id ? `<span class="record-hero-chip">${getClientName(u.client_id)}</span>` : '') +
    `<span class="record-hero-chip">${storeCount} store${storeCount !== 1 ? 's' : ''}</span>` +
    (u.active
      ? '<span class="badge" style="background:rgba(22,163,74,0.25);color:#86EFAC;">Active</span>'
      : '<span class="badge" style="background:rgba(220,38,38,0.25);color:#FCA5A5;">Inactive</span>');
  document.getElementById('user-hero-actions').innerHTML =
    `<button class="btn-white" onclick="toggleUserEdit(true)">Edit</button>`;

  document.getElementById('uv-display').textContent = u.display_name;
  document.getElementById('uv-email').textContent   = u.email;
  document.getElementById('uv-first').textContent   = u.first_name || '—';
  document.getElementById('uv-last').textContent    = u.last_name  || '—';
  document.getElementById('uv-phone').textContent   = u.phone      || '—';
  document.getElementById('uv-role').innerHTML      = roleBadge(u.role_id);
  document.getElementById('uv-client').textContent  = u.client_id ? getClientName(u.client_id) : '—';
  document.getElementById('uv-status').innerHTML    = activeBadge(u.active);

  toggleUserEdit(false);
  renderUserStores();
  renderUserGroups();
  renderUserServices();
}

function toggleUserEdit(editing) {
  document.getElementById('user-details-view').style.display = editing ? 'none' : '';
  document.getElementById('user-details-edit').style.display = editing ? '' : 'none';
  document.getElementById('user-details-actions').innerHTML  = editing
    ? ''
    : `<button class="btn btn-primary btn-sm" onclick="toggleUserEdit(true)">Edit</button>`;
  if (!editing) { _setUserNotice('ue-notice', '', ''); _userProceedWarning = false; }
  if (editing) {
    const u = currentUserRecord;
    document.getElementById('ue-display').value = u.display_name;
    document.getElementById('ue-email').value   = u.email;
    document.getElementById('ue-first').value   = u.first_name || '';
    document.getElementById('ue-last').value    = u.last_name  || '';
    document.getElementById('ue-phone').value   = u.phone      || '';
    document.getElementById('ue-role').innerHTML = [...DB.role_definitions]
      .filter(r => r.active || r.role_id === u.role_id)
      .sort((a, b) => a.display_name.localeCompare(b.display_name))
      .map(r => `<option value="${r.role_id}"${r.role_id === u.role_id ? ' selected' : ''}>${r.display_name}</option>`)
      .join('');
    document.getElementById('ue-active').value  = String(u.active);
    const clientOptions = DB.clients.map(c =>
      `<option value="${c.client_id}" ${u.client_id === c.client_id ? 'selected' : ''}>${c.client_name}</option>`
    ).join('');
    document.getElementById('ue-client').innerHTML = `<option value="">— None —</option>${clientOptions}`;
  }
}

function saveUserEdit() {
  const u       = currentUserRecord;
  const display = document.getElementById('ue-display').value.trim();
  const email   = document.getElementById('ue-email').value.trim();
  const first   = document.getElementById('ue-first').value.trim();
  const last    = document.getElementById('ue-last').value.trim();
  if (!display || !email) return alert('Display name and email are required');
  if (!isValidEmail(email)) return alert('Please enter a valid email address.');
  if (!validateUserIdentity(display, first, last, email, u.user_id, 'ue-notice')) return;
  u.display_name = display;
  u.email        = email;
  u.first_name   = first;
  u.last_name    = last;
  u.phone        = document.getElementById('ue-phone').value;
  u.role_id      = parseInt(document.getElementById('ue-role').value);
  u.client_id    = document.getElementById('ue-client').value || null;
  u.active       = document.getElementById('ue-active').value === 'true';
  populateUserRecord();
}

// ── Stores Tab ──
function renderUserStores() {
  const accessIds = (DB.user_store_access || [])
    .filter(a => a.user_id === currentUserRecord.user_id)
    .map(a => a.store_id);
  const stores = accessIds
    .map(sid => DB.stores.find(p => p.store_id === sid))
    .filter(Boolean)
    .sort((a, b) => a.store_name.localeCompare(b.store_name));
  document.getElementById('user-stores-tbody').innerHTML = stores.length
    ? stores.map(p => `
        <tr style="cursor:pointer;" onclick="showStoreRecord('${p.store_id}')">
          <td class="td-mono">${p.ch_code}</td>
          <td>${p.store_name}</td>
          <td><span class="badge badge-gray">${p.state || getState(p.street_address) || '—'}</span></td>
          <td>${storeStatusBadge(p.status)}</td>
        </tr>`).join('')
    : '<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--text-3);">No stores assigned</td></tr>';
}

function downloadUserStoresCsv() {
  const u = currentUserRecord;
  const accessIds = (DB.user_store_access || [])
    .filter(a => a.user_id === u.user_id)
    .map(a => a.store_id);
  const stores = accessIds
    .map(sid => DB.stores.find(p => p.store_id === sid))
    .filter(Boolean)
    .sort((a, b) => a.store_name.localeCompare(b.store_name));
  const safeName = u.display_name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  downloadCSV(
    `store_access_${safeName}.csv`,
    ['CH Code', 'Store Name', 'State', 'Status'],
    stores.map(p => [
      p.ch_code,
      p.store_name,
      p.state || getState(p.street_address) || '',
      p.status || '',
    ])
  );
}

function openUserStoresModal() {
  const assignedIds = new Set(
    (DB.user_store_access || [])
      .filter(a => a.user_id === currentUserRecord.user_id)
      .map(a => a.store_id)
  );
  const allStores = [...DB.stores].sort((a, b) => a.store_name.localeCompare(b.store_name));
  userStoresPending = { assigned: assignedIds, allStores };

  document.getElementById('modal-overlay').style.setProperty('--modal-width', '860px');
  document.getElementById('modal-title').textContent = 'Add / Remove Stores';
  document.getElementById('modal-body').innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;">
      <label class="form-label" style="margin:0;white-space:nowrap;">Filter by state:</label>
      <select class="filter-select" id="usm-state" onchange="renderUserStoresPanels()" style="width:auto;">
        <option value="">All states</option>
        <option>VIC</option><option>NSW</option><option>QLD</option>
        <option>SA</option><option>WA</option><option>TAS</option>
        <option>NT</option><option>ACT</option>
      </select>
    </div>
    <div class="store-transfer-wrap">
      <div class="store-transfer-panel">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <span class="store-panel-label" style="margin:0;">Available</span>
          <button class="btn btn-secondary btn-sm" onclick="addAllUserStores()">Add All</button>
        </div>
        <input class="form-input store-panel-search" id="usm-left-q" placeholder="Search name, CH code, KIA ID, phone…" oninput="renderUserStoresPanels()">
        <div class="store-panel-count" id="usm-left-count"></div>
        <div class="store-panel-list" id="usm-left"></div>
      </div>
      <div class="store-transfer-divider">⇄</div>
      <div class="store-transfer-panel">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <span class="store-panel-label" style="margin:0;">Assigned</span>
          <button class="btn btn-secondary btn-sm" onclick="removeAllUserStores()">Remove All</button>
        </div>
        <input class="form-input store-panel-search" id="usm-right-q" placeholder="Search name, CH code, KIA ID, phone…" oninput="renderUserStoresPanels()">
        <div class="store-panel-count" id="usm-right-count"></div>
        <div class="store-panel-list" id="usm-right"></div>
      </div>
    </div>`;

  modalConfirmFn = saveUserStores;
  document.getElementById('modal-overlay').classList.add('open');
  renderUserStoresPanels();
}

function matchesStateFilter(p, stateFilter) {
  if (!stateFilter) return true;
  return (p.state || getState(p.street_address)) === stateFilter;
}

function addAllUserStores() {
  if (!userStoresPending) return;
  const stateFilter = (document.getElementById('usm-state') || {}).value || '';
  const { assigned, allStores } = userStoresPending;
  allStores
    .filter(p => !assigned.has(p.store_id) && matchesStateFilter(p, stateFilter))
    .forEach(p => assigned.add(p.store_id));
  renderUserStoresPanels();
}

function removeAllUserStores() {
  if (!userStoresPending) return;
  const stateFilter = (document.getElementById('usm-state') || {}).value || '';
  const { assigned, allStores } = userStoresPending;
  allStores
    .filter(p => assigned.has(p.store_id) && matchesStateFilter(p, stateFilter))
    .forEach(p => assigned.delete(p.store_id));
  renderUserStoresPanels();
}

function renderUserStoresPanels() {
  if (!userStoresPending) return;
  const { assigned, allStores } = userStoresPending;
  const stateFilter = (document.getElementById('usm-state') || {}).value || '';
  const leftQ  = (document.getElementById('usm-left-q')  || {}).value || '';
  const rightQ = (document.getElementById('usm-right-q') || {}).value || '';

  const leftStores  = allStores.filter(p => !assigned.has(p.store_id) && matchesStateFilter(p, stateFilter) && storeMatchesQuery(p, leftQ));
  const rightStores = allStores.filter(p =>  assigned.has(p.store_id) && matchesStateFilter(p, stateFilter) && storeMatchesQuery(p, rightQ));

  const leftEl  = document.getElementById('usm-left');
  const rightEl = document.getElementById('usm-right');
  if (!leftEl || !rightEl) return;

  leftEl.innerHTML  = leftStores.length
    ? leftStores.map(p  => buildStoreCard(p, 'left',  'toggleUserStore')).join('')
    : '<div class="store-panel-empty">No stores available</div>';
  rightEl.innerHTML = rightStores.length
    ? rightStores.map(p => buildStoreCard(p, 'right', 'toggleUserStore')).join('')
    : '<div class="store-panel-empty">No stores assigned</div>';

  const leftCount  = document.getElementById('usm-left-count');
  const rightCount = document.getElementById('usm-right-count');
  if (leftCount)  leftCount.textContent  = `${leftStores.length} store${leftStores.length  !== 1 ? 's' : ''}`;
  if (rightCount) rightCount.textContent = `${rightStores.length} store${rightStores.length !== 1 ? 's' : ''}`;
}

function toggleUserStore(store_id, fromSide) {
  if (!userStoresPending) return;
  if (fromSide === 'left') {
    userStoresPending.assigned.add(store_id);
  } else {
    userStoresPending.assigned.delete(store_id);
  }
  renderUserStoresPanels();
}

function saveUserStores() {
  if (!DB.user_store_access) DB.user_store_access = [];
  const userId = currentUserRecord.user_id;
  const { assigned } = userStoresPending;
  DB.user_store_access = DB.user_store_access.filter(a => a.user_id !== userId);
  assigned.forEach(sid => {
    DB.user_store_access.push({ id: genId(), user_id: userId, store_id: sid });
  });
  document.getElementById('modal-overlay').style.removeProperty('--modal-width');
  userStoresPending = null;
  closeModalDirect();
  renderUserStores();
}

// ── Groups Tab ──
function renderUserGroups() {
  const u = currentUserRecord;
  const assignedIds = (DB.user_secondary_group_access || [])
    .filter(a => a.user_id === u.user_id).map(a => a.secondary_group_id);
  const groups = assignedIds
    .map(id => (DB.secondary_groups || []).find(g => g.secondary_group_id === id))
    .filter(Boolean)
    .sort((a, b) => a.secondary_group_name.localeCompare(b.secondary_group_name));

  document.getElementById('user-groups-tbody').innerHTML = groups.length
    ? groups.map(g => {
        const storeCount = (DB.secondary_group_stores || []).filter(x => x.secondary_group_id === g.secondary_group_id).length;
        return `<tr style="cursor:pointer;" onclick="showGroupRecord('secondary','${g.secondary_group_id}')">
          <td><strong style="font-weight:500;">${g.secondary_group_name}</strong></td>
          <td style="color:var(--text-2);font-size:13px;">${getClientName(g.client_id)}</td>
          <td><span class="badge badge-gray">${storeCount} store${storeCount !== 1 ? 's' : ''}</span></td>
        </tr>`;
      }).join('')
    : '<tr><td colspan="3" style="text-align:center;padding:24px;color:var(--text-3);">No groups assigned</td></tr>';
}

let userGroupsPending = null;

function openUserGroupsModal() {
  const u = currentUserRecord;
  const assignedIds = new Set(
    (DB.user_secondary_group_access || [])
      .filter(a => a.user_id === u.user_id).map(a => a.secondary_group_id)
  );
  const allGroups = (DB.secondary_groups || [])
    .filter(g => getUserBehaviour(u) === 'superadmin' || g.client_id === u.client_id)
    .sort((a, b) => a.secondary_group_name.localeCompare(b.secondary_group_name));

  if (!allGroups.length) {
    const hint = u.client_id
      ? 'No secondary groups exist for this client.'
      : 'Assign this user to a client first.';
    return alert(hint);
  }

  userGroupsPending = { assigned: assignedIds, allGroups };

  document.getElementById('modal-overlay').style.setProperty('--modal-width', '860px');
  document.getElementById('modal-title').textContent = 'Add / Remove Groups';
  document.getElementById('modal-body').innerHTML = `
    <div class="store-transfer-wrap">
      <div class="store-transfer-panel">
        <span class="store-panel-label">Available</span>
        <input class="form-input store-panel-search" id="ugm-left-q" placeholder="Search group name…" oninput="renderUserGroupsPanels()">
        <div class="store-panel-count" id="ugm-left-count"></div>
        <div class="store-panel-list" id="ugm-left"></div>
      </div>
      <div class="store-transfer-divider">⇄</div>
      <div class="store-transfer-panel">
        <span class="store-panel-label">Assigned</span>
        <input class="form-input store-panel-search" id="ugm-right-q" placeholder="Search group name…" oninput="renderUserGroupsPanels()">
        <div class="store-panel-count" id="ugm-right-count"></div>
        <div class="store-panel-list" id="ugm-right"></div>
      </div>
    </div>`;

  modalConfirmFn = saveUserGroups;
  document.getElementById('modal-overlay').classList.add('open');
  renderUserGroupsPanels();
}

function groupMatchesQuery(g, q) {
  if (!q) return true;
  const n = q.toLowerCase();
  return g.secondary_group_name.toLowerCase().includes(n) || getClientName(g.client_id).toLowerCase().includes(n);
}

function buildGroupCard(g, fromSide) {
  const storeCount = (DB.secondary_group_stores || []).filter(x => x.secondary_group_id === g.secondary_group_id).length;
  return `<div class="store-card" onclick="toggleUserGroup(${g.secondary_group_id},'${fromSide}')">
    <div class="store-card-top">
      <span class="store-card-ch">${getClientName(g.client_id)}</span>
    </div>
    <div class="store-card-name">${g.secondary_group_name}</div>
    <div class="store-card-meta">${storeCount} store${storeCount !== 1 ? 's' : ''}</div>
  </div>`;
}

function renderUserGroupsPanels() {
  if (!userGroupsPending) return;
  const { assigned, allGroups } = userGroupsPending;
  const leftQ  = (document.getElementById('ugm-left-q')  || {}).value || '';
  const rightQ = (document.getElementById('ugm-right-q') || {}).value || '';

  const leftGroups  = allGroups.filter(g => !assigned.has(g.secondary_group_id) && groupMatchesQuery(g, leftQ));
  const rightGroups = allGroups.filter(g =>  assigned.has(g.secondary_group_id) && groupMatchesQuery(g, rightQ));

  const leftEl  = document.getElementById('ugm-left');
  const rightEl = document.getElementById('ugm-right');
  if (!leftEl || !rightEl) return;

  leftEl.innerHTML  = leftGroups.length
    ? leftGroups.map(g  => buildGroupCard(g, 'left')).join('')
    : '<div class="store-panel-empty">No groups available</div>';
  rightEl.innerHTML = rightGroups.length
    ? rightGroups.map(g => buildGroupCard(g, 'right')).join('')
    : '<div class="store-panel-empty">No groups assigned</div>';

  const leftCount  = document.getElementById('ugm-left-count');
  const rightCount = document.getElementById('ugm-right-count');
  if (leftCount)  leftCount.textContent  = `${leftGroups.length} group${leftGroups.length  !== 1 ? 's' : ''}`;
  if (rightCount) rightCount.textContent = `${rightGroups.length} group${rightGroups.length !== 1 ? 's' : ''}`;
}

function toggleUserGroup(secondary_group_id, fromSide) {
  if (!userGroupsPending) return;
  if (fromSide === 'left') {
    userGroupsPending.assigned.add(secondary_group_id);
  } else {
    userGroupsPending.assigned.delete(secondary_group_id);
  }
  renderUserGroupsPanels();
}

function saveUserGroups() {
  if (!DB.user_secondary_group_access) DB.user_secondary_group_access = [];
  const userId = currentUserRecord.user_id;
  const { assigned } = userGroupsPending;
  DB.user_secondary_group_access = DB.user_secondary_group_access.filter(a => a.user_id !== userId);
  assigned.forEach(id => {
    DB.user_secondary_group_access.push({ id: genId(), user_id: userId, secondary_group_id: id });
  });
  document.getElementById('modal-overlay').style.removeProperty('--modal-width');
  userGroupsPending = null;
  closeModalDirect();
  renderUserGroups();
}

// ── Services Tab ──
function getAvailableServicesForUser(u) {
  if (getUserBehaviour(u) === 'superadmin') {
    return DB.services.filter(s => s.active);
  }
  if (getUserBehaviour(u) === 'store_user') {
    const storeIds = (DB.user_store_access || [])
      .filter(a => a.user_id === u.user_id).map(a => a.store_id);
    const serviceIds = [...new Set(
      DB.service_enrollments
        .filter(e => storeIds.includes(e.store_id) && e.active)
        .map(e => e.service_id)
    )];
    return DB.services.filter(s => s.active && serviceIds.includes(s.service_id));
  }
  if (u.client_id) {
    const serviceIds = DB.client_service_settings
      .filter(cs => cs.client_id === u.client_id).map(cs => cs.service_id);
    return DB.services.filter(s => s.active && serviceIds.includes(s.service_id));
  }
  return [];
}

function renderUserServices() {
  const u         = currentUserRecord;
  const available = getAvailableServicesForUser(u);
  const assigned  = new Set(
    (DB.user_service_access || [])
      .filter(a => a.user_id === u.user_id).map(a => a.service_id)
  );

  if (!available.length) {
    const hint = getUserBehaviour(u) === 'store_user'
      ? 'Assign this user to a store with active service enrollments first.'
      : u.client_id
        ? 'No services are configured for this client. Add services under the client\'s Services tab first.'
        : 'Assign this user to a client first.';
    document.getElementById('user-services-content').innerHTML =
      `<div style="padding:24px;text-align:center;color:var(--text-3);">${hint}</div>`;
    return;
  }

  document.getElementById('user-services-content').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;padding:20px;">
      ${available.map(s => `
        <label style="display:flex;align-items:center;gap:12px;cursor:pointer;padding:12px 16px;border:1px solid var(--border);border-radius:var(--radius);transition:background 0.1s;" onmouseover="this.style.background='var(--bg)'" onmouseout="this.style.background=''">
          <input type="checkbox" id="usc-${s.service_id}" ${assigned.has(s.service_id) ? 'checked' : ''} style="width:16px;height:16px;cursor:pointer;accent-color:var(--navy);">
          <span style="font-weight:500;font-size:14px;">${s.service_name}</span>
        </label>`).join('')}
      <div style="margin-top:8px;">
        <button class="btn btn-primary" onclick="saveUserServices()">Save</button>
      </div>
    </div>`;
}

function saveUserServices() {
  const u         = currentUserRecord;
  const available = getAvailableServicesForUser(u);
  if (!DB.user_service_access) DB.user_service_access = [];
  DB.user_service_access = DB.user_service_access.filter(a => a.user_id !== u.user_id);
  available.forEach(s => {
    const el = document.getElementById(`usc-${s.service_id}`);
    if (el && el.checked) {
      DB.user_service_access.push({ id: genId(), user_id: u.user_id, service_id: s.service_id });
    }
  });
  renderUserServices();
  showToast('Saved');
}

// ── Add User ──
function showAddUserModal() {
  _userProceedWarning = false;
  const clientOptions = sortedOptions(DB.clients, 'client_id', 'client_name', '', 30);
  openModal('Add User', `
    <div id="nu-notice"></div>
    <div class="form-grid">
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Display Name *</label><input class="form-input" id="nu-display"></div>
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Email *</label><input class="form-input" id="nu-email"></div>
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">First Name</label><input class="form-input" id="nu-first"></div>
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Last Name</label><input class="form-input" id="nu-last"></div>
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Phone</label><input class="form-input" id="nu-phone" oninput="this.value=this.value.replace(/[^0-9\\s]/g,'')"></div>
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Role</label>
        <select class="form-select" id="nu-role">
          ${[...DB.role_definitions].filter(r => r.active).sort((a, b) => a.display_name.localeCompare(b.display_name)).map(r => `<option value="${r.role_id}">${r.display_name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label class="form-label">Client</label>
        <select class="form-select" id="nu-client"><option value="">— None —</option>${clientOptions}</select>
      </div>
    </div>`, () => {
    const display = document.getElementById('nu-display').value.trim();
    const email   = document.getElementById('nu-email').value.trim();
    const first   = document.getElementById('nu-first').value.trim();
    const last    = document.getElementById('nu-last').value.trim();
    if (!display || !email) return alert('Display name and email are required');
    if (!isValidEmail(email)) return alert('Please enter a valid email address.');
    if (!validateUserIdentity(display, first, last, email, null, 'nu-notice')) return;
    const userId = genGuid();
    DB.users.push({
      user_id:      userId,
      display_name: display,
      first_name:   first,
      last_name:    last,
      email,
      phone:        document.getElementById('nu-phone').value,
      role_id:      parseInt(document.getElementById('nu-role').value),
      client_id:    document.getElementById('nu-client').value || null,
      active:       true,
    });
    closeModalDirect();
    showUserRecord(userId);
  });
}
