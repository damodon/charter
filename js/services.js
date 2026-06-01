// ════════════════════════════════════════
// SERVICES — master services list
// ════════════════════════════════════════

function serviceLogo(s, size=28) {
  if (!s.logo_url) return '<span style="color:var(--text-3);font-size:12px;">—</span>';
  return `<img src="${s.logo_url}" alt="${s.service_name}" height="${size}"
               style="max-width:80px;object-fit:contain;vertical-align:middle;"
               onerror="this.style.display='none'">`;
}

let servicesSort = { col: 'active', dir: 1 };

function sortServicesBy(col) {
  if (servicesSort.col === col) servicesSort.dir *= -1;
  else { servicesSort.col = col; servicesSort.dir = 1; }
  filterServices();
}

function renderServices() {
  filterServices();
}

function filterServices() {
  const q      = (document.getElementById('services-search')?.value || '').toLowerCase();
  const active = document.getElementById('services-filter-active')?.value || '';

  let services = DB.services.map(s => ({
    ...s,
    _count: DB.service_enrollments.filter(e => e.service_id === s.service_id && e.active).length,
  }));
  if (q)      services = services.filter(s => s.service_name.toLowerCase().includes(q) || (s.default_url||'').toLowerCase().includes(q));
  if (active) services = services.filter(s => String(s.active) === active);

  const { col, dir } = servicesSort;
  services.sort((a, b) => {
    let av, bv;
    if      (col === 'name')   { av = a.service_name.toLowerCase(); bv = b.service_name.toLowerCase(); }
    else if (col === 'url')    { av = (a.default_url||'').toLowerCase(); bv = (b.default_url||'').toLowerCase(); }
    else if (col === 'count')  { av = a._count;                     bv = b._count; }
    else if (col === 'active') { av = a.active ? 0 : 1;             bv = b.active ? 0 : 1; }
    if (av < bv) return -1 * dir;
    if (av > bv) return  1 * dir;
    return a.service_name.localeCompare(b.service_name);
  });

  const sortableCols = [
    { key: null,     label: 'Logo',               width: '8%' },
    { key: 'name',   label: 'Service Name',        width: '25%' },
    { key: 'url',    label: 'Default URL',          width: '32%' },
    { key: 'count',  label: 'Active Enrollments',  width: '20%' },
    { key: 'active', label: 'Status',              width: '15%' },
  ];
  document.getElementById('services-thead').innerHTML =
    '<colgroup>' + sortableCols.map(c => `<col style="width:${c.width}">`).join('') + '</colgroup>' +
    '<tr>' + sortableCols.map(c => {
      if (!c.key) return `<th>${c.label}</th>`;
      const isActive = servicesSort.col === c.key;
      const arrow    = isActive ? (servicesSort.dir === 1 ? ' ↑' : ' ↓') : ' ⇅';
      return `<th style="cursor:pointer;user-select:none;" onclick="sortServicesBy('${c.key}')">${c.label}<span style="color:${isActive?'var(--navy)':'var(--text-3)'};font-size:11px;">${arrow}</span></th>`;
    }).join('') + '</tr>';

  document.getElementById('services-tbody').innerHTML = services.map(s => `
    <tr style="cursor:pointer;" onclick="showServiceRecord('${s.service_id}')">
      <td>${serviceLogo(s)}</td>
      <td><strong style="font-weight:500;">${s.service_name}</strong></td>
      <td style="font-size:12px;color:var(--text-2);">${s.default_url}</td>
      <td><span class="badge badge-navy">${s._count} enrollment${s._count===1?'':'s'}</span></td>
      <td>${activeBadge(s.active)}</td>
    </tr>`).join('');
}

function editService(id) {
  const s = DB.services.find(x=>x.service_id===id);
  openModal('Edit Service', `
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Service Name</label><input class="form-input" id="svc-name" value="${s.service_name}"></div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Default URL</label><input class="form-input" id="svc-url" value="${s.default_url}"></div>
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Logo URL</label>
      <input class="form-input" id="svc-logo" value="${s.logo_url||''}" placeholder="https://" oninput="previewServiceLogo('svc-logo','svc-logo-preview')">
    </div>
    <div id="svc-logo-preview" style="margin-top:4px;min-height:36px;">${s.logo_url ? `<img src="${s.logo_url}" height="36" style="max-width:120px;object-fit:contain;" onerror="this.style.display='none'">` : ''}</div>`, ()=>{
    s.service_name = document.getElementById('svc-name').value;
    s.default_url  = document.getElementById('svc-url').value;
    s.logo_url     = document.getElementById('svc-logo').value.trim();
    closeModalDirect(); renderServices();
  });
}

function deactivateService(id) {
  const s = DB.services.find(x=>x.service_id===id);
  const count = DB.service_enrollments.filter(e=>e.service_id===id&&e.active).length;
  const msg = count > 0
    ? `This service has ${count} active enrollment${count===1?'':'s'}. Deactivate anyway?`
    : `Deactivate ${s.service_name}?`;
  if (!confirm(msg)) return;
  s.active = false;
  renderServices();
}

function activateService(id) {
  const s = DB.services.find(x=>x.service_id===id);
  s.active = true;
  renderServices();
}

function previewServiceLogo(inputId, previewId) {
  const url = document.getElementById(inputId).value.trim();
  const el  = document.getElementById(previewId);
  el.innerHTML = url ? `<img src="${url}" height="36" style="max-width:120px;object-fit:contain;" onerror="this.style.display='none'">` : '';
}

function showAddServiceModal() {
  openModal('Add Service', `
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Service Name *</label><input class="form-input" id="nsvc-name"></div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Default URL</label><input class="form-input" id="nsvc-url" placeholder="https://"></div>
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Logo URL</label>
      <input class="form-input" id="nsvc-logo" placeholder="https://" oninput="previewServiceLogo('nsvc-logo','nsvc-logo-preview')">
    </div>
    <div id="nsvc-logo-preview" style="margin-top:4px;min-height:36px;"></div>`, ()=>{
    const name = document.getElementById('nsvc-name').value.trim();
    if (!name) return alert('Service name is required');
    const existing = DB.services.find(s=>s.service_name.toLowerCase()===name.toLowerCase());
    if (existing) {
      if (!existing.active && confirm(`A service named "${existing.service_name}" already exists but is inactive. Reactivate it instead?`)) {
        existing.active = true;
        closeModalDirect(); renderServices();
      }
      return;
    }
    DB.services.push({
      service_id:   genId(),
      service_name: name,
      default_url:  document.getElementById('nsvc-url').value,
      logo_url:     document.getElementById('nsvc-logo').value.trim(),
      active:       true,
    });
    closeModalDirect(); renderServices();
  });
}

// ════════════════════════════════════════
// SERVICE RECORD
// ════════════════════════════════════════

let currentService = null;

function showServiceRecord(id) {
  currentService = DB.services.find(s => s.service_id === id);
  if (!currentService) return;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-service-record').classList.add('active');
  // Reset to Details tab
  document.querySelectorAll('[id^="sr-tab-"]').forEach(c => c.classList.remove('active'));
  document.getElementById('sr-tab-details').classList.add('active');
  document.querySelectorAll('#page-service-record .tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('#page-service-record .tab-btn').classList.add('active');
  populateServiceRecord();
}

function populateServiceRecord() {
  const s = currentService;
  const count = DB.service_enrollments.filter(e => e.service_id === s.service_id && e.active).length;
  document.getElementById('sr-name').textContent = s.service_name;
  document.getElementById('sr-meta').textContent = `${count} active enrollment${count !== 1 ? 's' : ''}`;
  document.getElementById('sr-hero-logo').innerHTML = serviceLogo(s, 36);
  document.getElementById('srv-name').textContent = s.service_name;
  document.getElementById('srv-url').textContent = s.default_url || '—';
  document.getElementById('srv-logo-url').textContent = s.logo_url || '—';
  document.getElementById('srv-status').innerHTML = activeBadge(s.active);
  document.getElementById('sre-name').value = s.service_name;
  document.getElementById('sre-url').value = s.default_url || '';
  document.getElementById('sre-logo').value = s.logo_url || '';
  document.getElementById('sre-logo-preview').innerHTML = s.logo_url
    ? `<img src="${s.logo_url}" height="36" style="max-width:120px;object-fit:contain;" onerror="this.style.display='none'">`
    : '';
  document.getElementById('sre-active').value = s.active ? 'true' : 'false';
  document.getElementById('sr-details-actions').innerHTML =
    `<button class="btn btn-secondary btn-sm" onclick="toggleServiceEdit(true)">Edit</button>`;
  toggleServiceEdit(false);
}

function toggleServiceEdit(editing) {
  document.getElementById('sr-details-view').style.display = editing ? 'none' : '';
  document.getElementById('sr-details-edit').style.display = editing ? '' : 'none';
}

function saveServiceDetails() {
  const s       = currentService;
  const name    = document.getElementById('sre-name').value.trim();
  if (!name) return alert('Service name is required');
  const newActive = document.getElementById('sre-active').value === 'true';

  const applyDetails = () => {
    s.service_name = name;
    s.default_url  = document.getElementById('sre-url').value.trim();
    s.logo_url     = document.getElementById('sre-logo').value.trim();
    s.active       = newActive;
    populateServiceRecord();
    renderServices();
    showToast('Saved');
  };

  if (s.active && !newActive) {
    const storeCount = DB.service_enrollments.filter(e => e.service_id === s.service_id && e.active).length;
    if (storeCount > 0) {
      alert(`Cannot deactivate ${s.service_name} — there ${storeCount === 1 ? 'is' : 'are'} ${storeCount} active store enrollment${storeCount !== 1 ? 's' : ''}. Please cancel all active enrollments first.`);
      return;
    }
    applyDetails();
  } else {
    applyDetails();
  }
}

function renderUserAllocationTab() {
  const roleSelect   = document.getElementById('ua-role');
  const clientSelect = document.getElementById('ua-client');

  roleSelect.innerHTML = '<option value="">— Select role —</option>' +
    DB.role_definitions.filter(r => r.active)
      .sort((a,b) => a.display_name.localeCompare(b.display_name))
      .map(r => `<option value="${r.role_id}">${r.display_name}</option>`)
      .join('');

  clientSelect.innerHTML = '<option value="">All clients</option>' +
    DB.clients.filter(c => c.active)
      .sort((a,b) => a.client_name.localeCompare(b.client_name))
      .map(c => `<option value="${c.client_id}">${c.client_name}</option>`)
      .join('');

  document.getElementById('ua-group-wrap').style.display = 'none';
  document.getElementById('ua-preview').textContent = '';
}

function onAllocationRoleChange() {
  const roleId   = parseInt(document.getElementById('ua-role').value) || null;
  const clientId = document.getElementById('ua-client').value || null;
  const groupWrap = document.getElementById('ua-group-wrap');

  if (!roleId) {
    groupWrap.style.display = 'none';
    updateAllocationPreview();
    return;
  }

  const def = DB.role_definitions.find(r => r.role_id === roleId);
  const behaviour = def ? def.behaviour : '';

  if (behaviour === 'account_manager' || behaviour === 'group_user') {
    groupWrap.style.display = '';
    const groupSelect = document.getElementById('ua-group');
    let groups = [];
    if (clientId) {
      const primary   = DB.groups.filter(g => g.client_id === clientId);
      const secondary = (DB.secondary_groups || []).filter(g => g.client_id === clientId);
      groups = [
        ...primary.map(g => ({ id: `p-${g.group_id}`, name: g.group_name })),
        ...secondary.map(g => ({ id: `s-${g.secondary_group_id}`, name: g.secondary_group_name })),
      ].sort((a,b) => a.name.localeCompare(b.name));
    }
    groupSelect.innerHTML = '<option value="">No group filter</option>' +
      groups.map(g => `<option value="${g.id}">${g.name}</option>`).join('');  // values are prefixed p-/s-
  } else {
    groupWrap.style.display = 'none';
  }

  updateAllocationPreview();
}

function _getAllocationTargetUsers() {
  const roleId   = parseInt(document.getElementById('ua-role').value) || null;
  const clientId = document.getElementById('ua-client').value || null;
  const groupId  = document.getElementById('ua-group') ? (document.getElementById('ua-group').value || null) : null;

  let users = DB.users.filter(u => u.active);

  if (roleId) {
    users = users.filter(u => u.role_id === roleId);
  }

  const def = roleId ? DB.role_definitions.find(r => r.role_id === roleId) : null;
  const behaviour = def ? def.behaviour : '';

  if (behaviour === 'store_user') {
    // Scope by stores actively enrolled in this service for the selected client
    const enrolledStoreIds = new Set(
      DB.service_enrollments
        .filter(e => e.service_id === currentService.service_id && e.active && (!clientId || e.client_id === clientId))
        .map(e => e.store_id)
    );
    const linkedUserIds = new Set(
      DB.user_store_access
        .filter(a => enrolledStoreIds.has(a.store_id))
        .map(a => a.user_id)
    );
    users = users.filter(u => linkedUserIds.has(u.user_id));
  } else {
    if (clientId) {
      users = users.filter(u => u.client_id === clientId);
    }
    if (groupId) {
      if (groupId.startsWith('p-')) {
        const gId = groupId.slice(2);
        const g = DB.groups.find(x => x.group_id === gId);
        if (g) {
          const storeIds = new Set(DB.service_enrollments.filter(e => e.group_id === gId && e.active).map(e => e.store_id));
          const accessIds = new Set(DB.user_store_access.filter(a => storeIds.has(a.store_id)).map(a => a.user_id));
          users = users.filter(u => u.client_id === g.client_id && accessIds.has(u.user_id));
        } else {
          users = [];
        }
      } else if (groupId.startsWith('s-')) {
        const sgId = parseInt(groupId.slice(2));
        const accessIds = new Set(DB.user_secondary_group_access.filter(a => a.secondary_group_id === sgId).map(a => a.user_id));
        users = users.filter(u => accessIds.has(u.user_id));
      }
    }
  }

  return users;
}

function updateAllocationPreview() {
  const users     = _getAllocationTargetUsers();
  const serviceId = currentService.service_id;
  const withAccess    = users.filter(u => DB.user_service_access.some(a => a.user_id === u.user_id && a.service_id === serviceId)).length;
  const withoutAccess = users.length - withAccess;
  document.getElementById('ua-preview').textContent =
    `${users.length} user${users.length !== 1 ? 's' : ''} match — ${withAccess} already have access, ${withoutAccess} do not.`;
}

function grantServiceAccess() {
  const users     = _getAllocationTargetUsers();
  const serviceId = currentService.service_id;
  const n = users.length;
  showConfirmToast(`This will add access to <strong>${currentService.service_name}</strong> for ${n} user${n !== 1 ? 's' : ''}. Proceed?`, () => {
    let added = 0;
    users.forEach(u => {
      const existing = DB.user_service_access.find(a => a.user_id === u.user_id && a.service_id === serviceId);
      if (!existing) {
        DB.user_service_access.push({ id: genId(), user_id: u.user_id, service_id: serviceId });
        added++;
      }
    });
    updateAllocationPreview();
    showToast(`Granted to ${added} user${added !== 1 ? 's' : ''}`);
  });
}

function removeServiceAccess() {
  const users     = _getAllocationTargetUsers();
  const serviceId = currentService.service_id;
  const n = users.length;
  showConfirmToast(`This will remove access to <strong>${currentService.service_name}</strong> for ${n} user${n !== 1 ? 's' : ''}. Proceed?`, () => {
    let removed = 0;
    users.forEach(u => {
      const idx = DB.user_service_access.findIndex(a => a.user_id === u.user_id && a.service_id === serviceId);
      if (idx !== -1) { DB.user_service_access.splice(idx, 1); removed++; }
    });
    updateAllocationPreview();
    showToast(`Removed from ${removed} user${removed !== 1 ? 's' : ''}`);
  });
}

// ════════════════════════════════════════
// STORE ALLOCATION
// ════════════════════════════════════════

function renderStoreAllocationTab() {
  const clientSelect = document.getElementById('sa-client');
  const activeClientIds = new Set(
    DB.service_enrollments
      .filter(e => e.service_id === currentService.service_id && e.active)
      .map(e => e.client_id)
  );
  clientSelect.innerHTML = '<option value="">— Select client —</option><option value="ALL">All Clients</option>' +
    DB.clients.filter(c => c.active && activeClientIds.has(c.client_id))
      .sort((a,b) => a.client_name.localeCompare(b.client_name))
      .map(c => `<option value="${c.client_id}">${c.client_name}</option>`)
      .join('');
  document.getElementById('sa-group').innerHTML = '<option value="">— No group filter —</option>';
  document.getElementById('sa-preview').textContent = '';
  document.getElementById('sa-remove-btn').disabled = true;
}

function onStoreAllocClientChange() {
  const clientId    = document.getElementById('sa-client').value || null;
  const groupSelect = document.getElementById('sa-group');

  if (!clientId) {
    groupSelect.innerHTML = '<option value="">— No group filter —</option>';
    document.getElementById('sa-remove-btn').disabled = true;
    document.getElementById('sa-preview').textContent = '';
    return;
  }
  if (clientId === 'ALL') {
    groupSelect.innerHTML = '<option value="">— No group filter —</option>';
    groupSelect.disabled = true;
    updateStoreAllocPreview();
    return;
  }
  groupSelect.disabled = false;

  const primary   = DB.groups.filter(g => g.client_id === clientId && g.active);
  const secondary = (DB.secondary_groups || []).filter(g => g.client_id === clientId && g.active);
  const groups = [
    ...primary.map(g => ({ id: `p-${g.group_id}`, name: `${g.group_name} (Primary)` })),
    ...secondary.map(g => ({ id: `s-${g.secondary_group_id}`, name: `${g.secondary_group_name} (Secondary)` })),
  ].sort((a,b) => a.name.localeCompare(b.name));

  groupSelect.innerHTML = '<option value="">— No group filter —</option>' +
    groups.map(g => `<option value="${g.id}">${g.name}</option>`).join('');

  updateStoreAllocPreview();
}

function _getGroupStoreIds(groupValue) {
  if (groupValue.startsWith('p-')) {
    const gId = groupValue.slice(2);
    return new Set(DB.service_enrollments.filter(e => e.group_id === gId && e.active).map(e => e.store_id));
  } else {
    const sgId = parseInt(groupValue.slice(2));
    return new Set((DB.secondary_group_stores || []).filter(x => x.secondary_group_id === sgId).map(x => x.store_id));
  }
}

function updateStoreAllocPreview() {
  const clientId   = document.getElementById('sa-client').value || null;
  const groupValue = document.getElementById('sa-group').value || null;
  const serviceId  = currentService.service_id;
  const preview    = document.getElementById('sa-preview');
  const removeBtn  = document.getElementById('sa-remove-btn');

  if (!clientId) {
    preview.textContent = '';
    removeBtn.disabled = true;
    return;
  }

  if (clientId === 'ALL') {
    const count = DB.service_enrollments.filter(e => e.service_id === serviceId && e.active).length;
    preview.textContent = `${count} active enrollment${count !== 1 ? 's' : ''} across all clients.`;
    removeBtn.disabled = count === 0;
    return;
  }

  const enrolledStoreIds = new Set(
    DB.service_enrollments.filter(e => e.service_id === serviceId && e.client_id === clientId && e.active).map(e => e.store_id)
  );

  if (groupValue) {
    const groupStoreIds = _getGroupStoreIds(groupValue);
    const count = [...groupStoreIds].filter(sid => enrolledStoreIds.has(sid)).length;
    preview.textContent = `${count} store${count !== 1 ? 's' : ''} in this group are enrolled — ${count} will be resigned.`;
    removeBtn.disabled = count === 0;
  } else {
    const count = enrolledStoreIds.size;
    preview.textContent = `${count} store${count !== 1 ? 's' : ''} enrolled for this client.`;
    removeBtn.disabled = count === 0;
  }
}


function removeEnrollments() {
  const clientId   = document.getElementById('sa-client').value;
  const groupValue = document.getElementById('sa-group').value || null;
  if (!clientId) return;

  const serviceId   = currentService.service_id;
  let enrollments   = clientId === 'ALL'
    ? DB.service_enrollments.filter(e => e.service_id === serviceId && e.active)
    : DB.service_enrollments.filter(e => e.service_id === serviceId && e.client_id === clientId && e.active);

  if (groupValue) {
    const groupStoreIds = _getGroupStoreIds(groupValue);
    enrollments = enrollments.filter(e => groupStoreIds.has(e.store_id));
  }

  const n = enrollments.length;
  showConfirmToast(`This will remove <strong>${n} store enrollment${n !== 1 ? 's' : ''}</strong> from ${currentService.service_name}. Proceed?`, () => {
    enrollments.forEach(e => { e.active = false; });
    populateServiceRecord();
    updateStoreAllocPreview();
    showToast(`Removed ${n} enrollment${n !== 1 ? 's' : ''}`);
  });
}
