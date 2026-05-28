// ════════════════════════════════════════
// SERVICES — master services list
// ════════════════════════════════════════

function serviceLogo(s, size=28) {
  if (!s.logo_url) return '<span style="color:var(--text-3);font-size:12px;">—</span>';
  return `<img src="${s.logo_url}" alt="${s.service_name}" height="${size}"
               style="max-width:80px;object-fit:contain;vertical-align:middle;"
               onerror="this.style.display='none'">`;
}

function renderServices() {
  document.getElementById('services-tbody').innerHTML = [...DB.services].sort((a,b)=>a.service_name.localeCompare(b.service_name)).map(s=>{
    const count = DB.service_enrollments.filter(e=>e.service_id===s.service_id&&e.active).length;
    return `<tr style="cursor:pointer;" onclick="showServiceRecord('${s.service_id}')">
      <td>${serviceLogo(s)}</td>
      <td><strong style="font-weight:500;">${s.service_name}</strong></td>
      <td style="font-size:12px;color:var(--text-2);">${s.default_url}</td>
      <td><span class="badge badge-navy">${count} enrollment${count===1?'':'s'}</span></td>
      <td>${activeBadge(s.active)}</td>
    </tr>`;
  }).join('');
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
  const s = currentService;
  const name = document.getElementById('sre-name').value.trim();
  if (!name) return alert('Service name is required');
  s.service_name = name;
  s.default_url  = document.getElementById('sre-url').value.trim();
  s.logo_url     = document.getElementById('sre-logo').value.trim();
  s.active       = document.getElementById('sre-active').value === 'true';
  populateServiceRecord();
  renderServices();
  showToast('Saved');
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
        ...primary.map(g => ({ id: g.group_id, name: g.group_name })),
        ...secondary.map(g => ({ id: g.secondary_group_id, name: g.secondary_group_name })),
      ].sort((a,b) => a.name.localeCompare(b.name));
    }
    groupSelect.innerHTML = '<option value="">No group filter</option>' +
      groups.map(g => `<option value="${g.id}">${g.name}</option>`).join('');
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
      users = users.filter(u =>
        (u.group_ids || []).includes(groupId) || (u.secondary_group_ids || []).includes(groupId)
      );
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
