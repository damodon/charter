// ════════════════════════════════════════
// CONFIGURABLES — banners, POS, dispense, software, roles
// ════════════════════════════════════════

const BEHAVIOUR_LABELS = {
  store_user:      { label: 'Store User',      bg: '#e3f2fd', color: '#1565c0' },
  account_manager: { label: 'Account Manager', bg: '#f3e5f5', color: '#6a1b9a' },
  group_user:      { label: 'Group User',       bg: '#e8eaf6', color: '#283593' },
  headoffice:      { label: 'Head Office',      bg: '#e8f5e9', color: '#2e7d32' },
  superadmin:      { label: 'Super Admin',      bg: '#fbe9e7', color: '#bf360c' },
};

function behaviourBadge(b) {
  const def = BEHAVIOUR_LABELS[b] || { label: b, bg: '#f5f5f5', color: '#616161' };
  return `<span style="background:${def.bg};color:${def.color};padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;">${def.label}</span>`;
}

function renderConfigurables() {
  // Banners
  document.getElementById('cfg-banners-tbody').innerHTML = DB.banners.map(b=>`
    <tr>
      <td>${b.banner_name}</td>
      <td>${activeBadge(b.active)}</td>
      <td style="display:flex;gap:6px;">
        <button class="btn btn-secondary btn-sm" onclick="editBanner(${b.banner_id})">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteBanner(${b.banner_id})">Delete</button>
      </td>
    </tr>`).join('');

  // POS Software
  document.getElementById('cfg-pos-tbody').innerHTML = DB.software.filter(s=>s.is_pos).map(s=>`
    <tr>
      <td>${s.software_name}</td>
      <td style="color:var(--text-2);">${getCompanyName(s.company_id)}</td>
      <td>${activeBadge(s.active)}</td>
      <td style="display:flex;gap:6px;">
        <button class="btn btn-secondary btn-sm" onclick="editSoftware(${s.software_id})">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteSoftware(${s.software_id})">Delete</button>
      </td>
    </tr>`).join('');

  // Dispense Software
  document.getElementById('cfg-dispense-tbody').innerHTML = DB.software.filter(s=>s.is_dispense).map(s=>`
    <tr>
      <td>${s.software_name}</td>
      <td style="color:var(--text-2);">${getCompanyName(s.company_id)}</td>
      <td>${activeBadge(s.active)}</td>
      <td style="display:flex;gap:6px;">
        <button class="btn btn-secondary btn-sm" onclick="editSoftware(${s.software_id})">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteSoftware(${s.software_id})">Delete</button>
      </td>
    </tr>`).join('');

  // Roles
  document.getElementById('cfg-roles-tbody').innerHTML = DB.role_definitions.map(r=>`
    <tr>
      <td><code style="background:var(--bg-2);padding:2px 6px;border-radius:4px;font-size:12px;">${r.code}</code></td>
      <td>${r.display_name}</td>
      <td>${behaviourBadge(r.behaviour)}</td>
      <td>${activeBadge(r.active)}</td>
      <td style="display:flex;gap:6px;">
        <button class="btn btn-secondary btn-sm" onclick="editRole(${r.role_id})">Edit</button>
        <button class="btn btn-${r.active?'secondary':'primary'} btn-sm" onclick="toggleRoleActive(${r.role_id})">${r.active?'Deactivate':'Activate'}</button>
        <button class="btn btn-danger btn-sm" onclick="deleteRole(${r.role_id})">Delete</button>
      </td>
    </tr>`).join('');

  // Charter Software (iExtract, Loyalty, Recast etc.) — separate from POS/Dispense
  document.getElementById('cfg-software-tbody').innerHTML = DB.charter_software.map(s=>`
    <tr>
      <td><strong style="font-weight:500;">${s.software_name}</strong></td>
      <td>${activeBadge(s.active)}</td>
      <td style="display:flex;gap:6px;">
        <button class="btn btn-secondary btn-sm" onclick="editCharterSoftware(${s.charter_software_id})">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteCharterSoftware(${s.charter_software_id})">Delete</button>
      </td>
    </tr>`).join('');
}

function editBanner(id) {
  const b = DB.banners.find(x=>x.banner_id===id);
  openModal('Edit Banner', `
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Banner Name</label><input class="form-input" id="ban-name" value="${b.banner_name}"></div>
    <div class="form-group"><label class="form-label">Status</label>
      <select class="form-select" id="ban-active">
        <option value="true" ${b.active?'selected':''}>Active</option>
        <option value="false" ${!b.active?'selected':''}>Inactive</option>
      </select>
    </div>`, ()=>{
    b.banner_name = document.getElementById('ban-name').value;
    b.active      = document.getElementById('ban-active').value==='true';
    closeModalDirect(); renderConfigurables();
  });
}

function deleteBanner(id) {
  const used = DB.stores.filter(p=>p.banner_id===id).length;
  if (used > 0 && !confirm(`This banner is used by ${used} store(s). Delete anyway?`)) return;
  const idx = DB.banners.findIndex(b=>b.banner_id===id);
  if (idx>-1) DB.banners.splice(idx,1);
  renderConfigurables();
}

function editSoftware(id) {
  const s = DB.software.find(x=>x.software_id===id);
  openModal('Edit Software', `
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Software Name</label><input class="form-input" id="sw-name" value="${s.software_name}"></div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Status</label>
      <select class="form-select" id="sw-active">
        <option value="true" ${s.active?'selected':''}>Active</option>
        <option value="false" ${!s.active?'selected':''}>Inactive</option>
      </select>
    </div>
    <div style="display:flex;gap:16px;">
      <label style="display:flex;align-items:center;gap:6px;font-size:13px;"><input type="checkbox" id="sw-dispense" ${s.is_dispense?'checked':''}> Dispense</label>
      <label style="display:flex;align-items:center;gap:6px;font-size:13px;"><input type="checkbox" id="sw-pos" ${s.is_pos?'checked':''}> POS</label>
    </div>`, ()=>{
    s.software_name = document.getElementById('sw-name').value;
    s.active        = document.getElementById('sw-active').value==='true';
    s.is_dispense   = document.getElementById('sw-dispense').checked;
    s.is_pos        = document.getElementById('sw-pos').checked;
    closeModalDirect(); renderConfigurables();
  });
}

function deleteSoftware(id) {
  const usedDisp = DB.stores.filter(p=>p.dispense_software_id===id).length;
  const usedPos  = DB.stores.filter(p=>p.pos_software_id===id).length;
  const total    = usedDisp + usedPos;
  if (total > 0 && !confirm(`This software is used by ${total} store(s). Delete anyway?`)) return;
  const idx = DB.software.findIndex(s=>s.software_id===id);
  if (idx>-1) DB.software.splice(idx,1);
  renderConfigurables();
}

function showAddConfigModal(type) {
  const companyOptions = DB.software_companies.map(c=>`<option value="${c.company_id}">${c.company_name}</option>`).join('');
  if (type==='banner') {
    openModal('Add Banner', `<div class="form-group"><label class="form-label">Banner Name *</label><input class="form-input" id="nb-name"></div>`, ()=>{
      const name = document.getElementById('nb-name').value;
      if (!name) return;
      DB.banners.push({banner_id:genId(),banner_name:name,active:true});
      closeModalDirect(); renderConfigurables();
    });
  } else if (type==='software') {
    openModal('Add Software', `
      <div class="form-group"><label class="form-label">Software Name *</label><input class="form-input" id="ncsw-name" placeholder="e.g. Recast"></div>`, ()=>{
      const name = document.getElementById('ncsw-name').value;
      if (!name) return;
      DB.charter_software.push({charter_software_id:genId(),software_name:name,active:true});
      closeModalDirect(); renderConfigurables();
    });
  } else {
    const isDisp = type==='dispense';
    const isPos  = type==='pos';
    const label  = type==='pos' ? 'POS' : 'Dispense';
    openModal(`Add ${label} Software`, `
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Software Name *</label><input class="form-input" id="nsw-name"></div>
      <div class="form-group"><label class="form-label">Company</label><select class="form-select" id="nsw-company">${companyOptions}</select></div>`, ()=>{
      const name = document.getElementById('nsw-name').value;
      if (!name) return;
      DB.software.push({software_id:genId(),company_id:parseInt(document.getElementById('nsw-company').value),software_name:name,is_dispense:isDisp,is_pos:isPos,active:true});
      closeModalDirect(); renderConfigurables();
    });
  }
}

function editCharterSoftware(id) {
  const s = DB.charter_software.find(x=>x.charter_software_id===id);
  openModal('Edit Software', `
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Software Name</label><input class="form-input" id="csw-name" value="${s.software_name}"></div>
    <div class="form-group"><label class="form-label">Status</label>
      <select class="form-select" id="csw-active">
        <option value="true" ${s.active?'selected':''}>Active</option>
        <option value="false" ${!s.active?'selected':''}>Inactive</option>
      </select>
    </div>`, ()=>{
    s.software_name = document.getElementById('csw-name').value;
    s.active        = document.getElementById('csw-active').value==='true';
    closeModalDirect(); renderConfigurables();
  });
}

function deleteCharterSoftware(id) {
  const used = (DB.store_software||[]).filter(s=>s.charter_software_id===id&&s.active).length;
  if (used > 0 && !confirm(`This software is active on ${used} store(s). Delete anyway?`)) return;
  const idx = DB.charter_software.findIndex(s=>s.charter_software_id===id);
  if (idx>-1) DB.charter_software.splice(idx,1);
  renderConfigurables();
}

// ── Roles ──

function showAddRoleModal() {
  openModal('Add Role', `
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Code <span style="color:var(--text-2);font-weight:400;">(immutable — used by integrations)</span></label>
      <input class="form-input" id="nr-code" placeholder="e.g. STATE" style="text-transform:uppercase;">
    </div>
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Display Name *</label>
      <input class="form-input" id="nr-display" placeholder="e.g. State Manager">
    </div>
    <div class="form-group">
      <label class="form-label">Behaviour</label>
      <div style="padding:8px 10px;background:var(--bg-2);border-radius:6px;">${behaviourBadge('account_manager')}</div>
    </div>`, ()=>{
    const code    = document.getElementById('nr-code').value.trim().toUpperCase();
    const display = document.getElementById('nr-display').value.trim();
    if (!code || !display) return;
    if (DB.role_definitions.some(r => r.code === code)) {
      alert(`A role with code "${code}" already exists.`);
      return;
    }
    DB.role_definitions.push({ role_id: genId(), code, display_name: display, behaviour: 'account_manager', active: true });
    closeModalDirect(); renderConfigurables();
  });
}

function editRole(id) {
  const r = DB.role_definitions.find(x=>x.role_id===id);
  openModal('Edit Role', `
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Code</label>
      <div style="padding:8px 10px;background:var(--bg-2);border-radius:6px;font-family:monospace;font-size:13px;color:var(--text-2);">${r.code}</div>
    </div>
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Display Name *</label>
      <input class="form-input" id="er-display" value="${r.display_name}">
    </div>
    <div class="form-group">
      <label class="form-label">Behaviour</label>
      <div style="padding:8px 10px;background:var(--bg-2);border-radius:6px;font-size:13px;color:var(--text-2);">${behaviourBadge(r.behaviour)}</div>
    </div>`, ()=>{
    const display = document.getElementById('er-display').value.trim();
    if (!display) return;
    r.display_name = display;
    closeModalDirect(); renderConfigurables();
  });
}

function toggleRoleActive(id) {
  const r = DB.role_definitions.find(x=>x.role_id===id);
  if (r.active) {
    const assigned = DB.users.filter(u=>u.role_id===r.role_id).length;
    const msg = assigned > 0
      ? `Deactivating will prevent new users being assigned this role. ${assigned} existing user(s) will be unaffected. Continue?`
      : 'Deactivate this role?';
    if (!confirm(msg)) return;
  }
  r.active = !r.active;
  renderConfigurables();
}

function deleteRole(id) {
  const r = DB.role_definitions.find(x=>x.role_id===id);
  const assigned = DB.users.filter(u=>u.role_id===r.role_id).length;
  if (assigned > 0) {
    alert(`Cannot delete role "${r.display_name}" — ${assigned} user(s) are currently assigned to it. Deactivate it instead.`);
    return;
  }
  if (!confirm(`Delete role "${r.display_name}"?`)) return;
  const idx = DB.role_definitions.findIndex(x=>x.role_id===id);
  if (idx>-1) DB.role_definitions.splice(idx,1);
  renderConfigurables();
}
