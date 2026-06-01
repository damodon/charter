// ════════════════════════════════════════
// STORES — list, record, all tabs
// ════════════════════════════════════════

function dataDateBadge(dateStr) {
  if (!dateStr) return '<span style="color:var(--text-3);">—</span>';
  const today = new Date(); today.setHours(0,0,0,0);
  const days = Math.floor((today - new Date(dateStr)) / 86400000);
  const cls = days <= 2 ? 'badge-green' : days <= 5 ? 'badge-amber' : 'badge-red';
  return `<span class="badge ${cls}">${dateStr}</span>`;
}

let storesPage = 1;
let storesPerPage = 10;
let filteredStores = [];

// ── Stores List ──
function filterStores() {
  const q           = document.getElementById('store-search').value.toLowerCase();
  const qNoSpace    = q.replace(/\s/g,'');
  const state       = document.getElementById('store-filter-state').value;
  const activeFilter= document.getElementById('store-filter-active').value;
  const sort        = document.getElementById('store-sort').value;

  filteredStores = DB.stores.filter(p => {
    const phone    = (p.phone||'').replace(/\s/g,'');
    const matchQ   = !q || p.store_name.toLowerCase().includes(q) || p.ch_code.toLowerCase().includes(q) || p.store_id.toLowerCase().includes(q) || (p.kia_id||'').includes(q) || phone.includes(qNoSpace);
    const matchState  = !state || p.state || getState(p.street_address)===state;
    const matchActive = activeFilter==='' || p.status===activeFilter;
    return matchQ && matchState && matchActive;
  });

  filteredStores.sort((a,b)=>{
    if (sort==='ch_code') return a.ch_code.localeCompare(b.ch_code);
    if (sort==='state')   return a.state || getState(a.street_address).localeCompare(b.state || getState(b.street_address));
    return a.store_name.localeCompare(b.store_name);
  });

  storesPage = 1;
  renderStoresTable();
}

function renderStores() {
  clearInterval(storeClockInterval);
  filteredStores = [...DB.stores].sort((a,b)=>a.store_name.localeCompare(b.store_name));
  renderStoresTable();
}

function renderStoresTable() {
  const total = filteredStores.length;
  const page  = filteredStores.slice((storesPage-1)*storesPerPage, storesPage*storesPerPage);
  document.getElementById('stores-count-label').textContent = `${total} store${total!==1?'s':''} total`;
  document.getElementById('stores-tbody').innerHTML = page.map(p => {
    const state   = p.state || p.state || getState(p.street_address);
    const posName = p.pos_software_id ? getSoftwareName(p.pos_software_id) : '—';
    return `<tr onclick="showStoreRecord('${p.store_id}')" style="cursor:pointer;">
      <td class="td-mono">${p.ch_code}</td>
      <td><strong style="font-weight:500;">${p.store_name}</strong></td>
      <td class="td-mono">${p.kia_id||'—'}</td>
      <td class="td-mono">${formatPhone(p.phone)}</td>
      <td>${posName}</td>
      <td><span class="badge badge-gray">${state||'—'}</span></td>
      <td style="font-size:12px;color:var(--text-2);">${getLocalTime(state)}</td>
      <td>${storeStatusBadge(p.status)}</td>
    </tr>`;
  }).join('');
  renderPagination('stores-pagination', total, storesPage, storesPerPage, (p)=>{ storesPage=p; renderStoresTable(); }, (pp)=>{ storesPerPage=pp; storesPage=1; renderStoresTable(); });
}

// ── Store Record ──
let currentStore = null;
let storeClockInterval = null;

function stateTimezone(state) {
  const tz = {
    NSW: 'Australia/Sydney',
    ACT: 'Australia/Sydney',
    VIC: 'Australia/Melbourne',
    TAS: 'Australia/Hobart',
    QLD: 'Australia/Brisbane',
    SA:  'Australia/Adelaide',
    WA:  'Australia/Perth',
    NT:  'Australia/Darwin',
  };
  return tz[state] || null;
}

function startStoreClock(state) {
  clearInterval(storeClockInterval);
  const tz  = stateTimezone(state);
  const el  = document.getElementById('store-local-time');
  if (!el || !tz) return;
  const fmt = new Intl.DateTimeFormat('en-AU', { timeZone: tz, hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
  const tick = () => { if (el) el.textContent = fmt.format(new Date()); };
  tick();
  storeClockInterval = setInterval(tick, 1000);
}

function showStoreRecord(store_id) {
  currentStore = DB.stores.find(p=>p.store_id===store_id);
  if (!currentStore) return;
  showPage('store-record');
  populateStoreRecord();
}

function copyField(value, isEmpty=false, copyValue=null) {
  if (isEmpty || value === '—') return `<span style="color:var(--text-3);">—</span>`;
  const toCopy = copyValue || value;
  const escaped = toCopy.replace(/'/g, "\\'");
  return `<span style="display:inline-flex;align-items:center;gap:6px;">
    <span>${value}</span>
    <button onclick="copyToClipboard('${escaped}', this)" title="Copy" style="background:none;border:none;cursor:pointer;color:var(--text-3);padding:2px 4px;border-radius:4px;line-height:1;font-size:12px;transition:color 0.15s;" onmouseover="this.style.color='var(--navy)'" onmouseout="this.style.color='var(--text-3)'">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
    </button>
  </span>`;
}

function copyToClipboard(value, btn) {
  navigator.clipboard.writeText(value).then(()=>{
    const orig = btn.innerHTML;
    btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#16A34A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    btn.style.color = '#16A34A';
    setTimeout(()=>{ btn.innerHTML = orig; btn.style.color = 'var(--text-3)'; }, 1500);
  });
}

function formatPhone(raw) {
  if (!raw) return '—';
  const d = raw.replace(/\s/g, '');
  if (d.startsWith('04') && d.length === 10) return `${d.slice(0,4)} ${d.slice(4,7)} ${d.slice(7)}`;
  if (/^0[2378]/.test(d) && d.length === 10) return `${d.slice(0,2)} ${d.slice(2,6)} ${d.slice(6)}`;
  return d; // return as-is if format not recognised
}

function stripPhone(val) {
  return (val||'').replace(/\s/g,'');
}

function populateStoreRecord() {
  const p     = currentStore;
  const state = p.state || p.state || getState(p.street_address);

  document.getElementById('store-record-name').textContent = p.store_name;
  document.getElementById('store-record-meta').innerHTML =
    `<span class="record-hero-chip">${p.ch_code}</span>` +
    `<span class="record-hero-chip">${p.kia_id ? 'KIA: '+p.kia_id : 'No KIA ID'}</span>` +
    `<span class="record-hero-chip">${state||'—'}</span>` +
    (p.status === 'active'
      ? '<span class="badge" style="background:rgba(22,163,74,0.25);color:#86EFAC;">Active</span>'
      : p.status === 'closed'
        ? '<span class="badge" style="background:rgba(220,38,38,0.25);color:#FCA5A5;">Closed</span>'
        : '<span class="badge" style="background:rgba(107,114,128,0.25);color:#D1D5DB;">Inactive</span>') +
    (stateTimezone(state) ? `<span class="record-hero-chip" id="store-local-time"></span>` : '');
  document.getElementById('store-hero-actions').innerHTML = `<button class="btn btn-secondary btn-sm" onclick="showAddHeaderNoteModal()">+ Add Notice</button>`;
  startStoreClock(state);

  document.getElementById('sv-store-id').innerHTML  = copyField(p.store_id);
  document.getElementById('sv-ch-code').innerHTML   = copyField(p.ch_code);
  document.getElementById('sv-name').innerHTML      = copyField(p.store_name);
  document.getElementById('sv-kia').innerHTML       = copyField(p.kia_id||'—', !p.kia_id);
  document.getElementById('sv-phone').innerHTML     = p.phone ? copyField(formatPhone(p.phone), false, p.phone) : `<span style="color:var(--text-3);">—</span>`;
  document.getElementById('sv-email').innerHTML     = copyField(p.email||'—', !p.email);
  document.getElementById('sv-address').innerHTML   = copyField(p.street_address||'—', !p.street_address);
  document.getElementById('sv-banner').textContent  = getBannerName(p.banner_id);
  document.getElementById('sv-active').innerHTML    = storeStatusBadge(p.status);
  document.getElementById('sv-dispense').textContent  = p.dispense_software_id ? getSoftwareName(p.dispense_software_id) : '—';
  document.getElementById('sv-pos').textContent       = p.pos_software_id ? getSoftwareName(p.pos_software_id) : '—';
  const sd = DB.store_data.find(d=>d.store_id===p.store_id);
  document.getElementById('sv-last-sales').innerHTML    = dataDateBadge(sd?.last_sales_date);
  document.getElementById('sv-last-stock').innerHTML    = dataDateBadge(sd?.last_stock_date);
  document.getElementById('sv-last-dispense').innerHTML = dataDateBadge(sd?.last_dispense_date);
  document.getElementById('sv-last-invoice').innerHTML  = dataDateBadge(sd?.last_invoice_date);
  document.getElementById('sv-updated').textContent   = `${p.updated_at} by ${p.updated_by}`;

  renderStoreHeaderNotes();
  renderStoreServices();
  renderStoreSoftware();
  renderStoreUsers();
  renderStoreNotes();
}

function toggleStoreEdit(editing) {
  document.getElementById('store-details-view').style.display = editing ? 'none' : 'block';
  document.getElementById('store-details-edit').style.display = editing ? 'block' : 'none';
  document.getElementById('store-details-actions').innerHTML = editing
    ? `<button class="btn btn-primary btn-sm" onclick="saveStoreEdit()">Save</button><button class="btn btn-secondary btn-sm" onclick="toggleStoreEdit(false)">Cancel</button>`
    : `<button class="btn btn-primary btn-sm" id="store-edit-btn" onclick="toggleStoreEdit(true)">Edit</button>`;
  if (editing) {
    const p = currentStore;
    document.getElementById('ei-name').value          = p.store_name;
    document.getElementById('ei-kia').value           = p.kia_id||'';
    document.getElementById('ei-phone').value         = p.phone||'';
    document.getElementById('ei-email').value         = p.email||'';
    document.getElementById('ei-street-number').value = p.street_number||'';
    document.getElementById('ei-street-name').value   = p.street_name||'';
    document.getElementById('ei-suburb').value        = p.suburb||'';
    document.getElementById('ei-state').value         = p.state||'';
    document.getElementById('ei-postcode').value      = p.postcode||'';
    document.getElementById('ei-active').value        = p.status;
    populateBannerSelect('ei-banner', p.banner_id);
    populateSoftwareSelect('ei-dispense', true, false, p.dispense_software_id);
    populateSoftwareSelect('ei-pos', false, true, p.pos_software_id);
  }
}

function buildStreetAddress(streetNumber, streetName, suburb, state, postcode) {
  const parts = [
    [streetNumber, streetName].filter(Boolean).join(' '),
    suburb,
    [state, postcode].filter(Boolean).join(' ')
  ].filter(Boolean);
  return parts.join(', ');
}

function parseAddress() {
  const raw = document.getElementById('ei-parse-input').value.trim();
  if (!raw) return;
  const p = parseAddressString(raw);
  document.getElementById('ei-street-number').value = p.streetNumber;
  document.getElementById('ei-street-name').value   = p.streetName;
  document.getElementById('ei-suburb').value        = p.suburb;
  document.getElementById('ei-state').value         = p.state;
  document.getElementById('ei-postcode').value      = p.postcode;
}

function saveStoreEdit() {
  const name         = document.getElementById('ei-name').value.trim();
  const phone        = stripPhone(document.getElementById('ei-phone').value);
  const email        = (document.getElementById('ei-email').value || '').trim();
  const kia_id       = (document.getElementById('ei-kia').value || '').trim();
  const streetName   = document.getElementById('ei-street-name').value.trim();
  const suburb       = document.getElementById('ei-suburb').value.trim();
  const state        = document.getElementById('ei-state').value;
  const streetAddress = buildStreetAddress(
    document.getElementById('ei-street-number').value.trim(),
    streetName, suburb, state,
    document.getElementById('ei-postcode').value.trim()
  );

  if (!phone)                           return alert('Phone number is required');
  if (email && !isValidEmail(email))    return alert('Please enter a valid email address.');
  if (!streetName || !suburb || !state) return alert('Street name, suburb and state are required');

  // Block deactivation if active service enrollments exist
  const newStatus = document.getElementById('ei-active').value;
  if (currentStore.status === 'active' && newStatus !== 'active') {
    const activeEnrollments = DB.service_enrollments.filter(e => e.store_id === currentStore.store_id && e.active);
    if (activeEnrollments.length) {
      openModal('Resign Services First', `
        <div class="notice notice-rose" style="margin-bottom:14px;">
          This store has ${activeEnrollments.length} active service${activeEnrollments.length > 1 ? 's' : ''} that must be resigned before it can be set to inactive.
        </div>
        <div class="field-section-title">Active services</div>
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">
          ${activeEnrollments.map(e => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border:1px solid var(--border);border-radius:var(--radius);font-size:13px;">
              <span style="font-weight:500;">${getServiceName(e.service_id)}</span>
              <span class="badge badge-green">Active</span>
            </div>`).join('')}
        </div>
        <p style="font-size:12px;color:var(--text-2);">Go to the Services tab on this record to resign these enrollments first.</p>`,
        null);
      return;
    }
  }

  const { hardBlock, softConflicts } = checkStoreDuplicates(
    { streetAddress, kia_id, phone, email, name },
    currentStore.store_id
  );
  if (hardBlock)            return showHardBlockModal(hardBlock.type, hardBlock.match);
  if (softConflicts.length) return showSoftWarningModal(softConflicts, doSaveStoreEdit);
  doSaveStoreEdit();
}

function doSaveStoreEdit() {
  const p = currentStore;
  p.store_name    = document.getElementById('ei-name').value;
  p.kia_id        = document.getElementById('ei-kia').value;
  p.phone         = stripPhone(document.getElementById('ei-phone').value);
  p.email         = document.getElementById('ei-email').value;
  p.street_number = document.getElementById('ei-street-number').value;
  p.street_name   = document.getElementById('ei-street-name').value;
  p.suburb        = document.getElementById('ei-suburb').value;
  p.state         = document.getElementById('ei-state').value;
  p.postcode      = document.getElementById('ei-postcode').value;
  p.street_address = buildStreetAddress(p.street_number, p.street_name, p.suburb, p.state, p.postcode);
  p.status        = document.getElementById('ei-active').value;
  p.active        = p.status === 'active';
  p.banner_id     = parseInt(document.getElementById('ei-banner').value)||null;
  p.dispense_software_id = parseInt(document.getElementById('ei-dispense').value)||null;
  p.pos_software_id = parseInt(document.getElementById('ei-pos').value)||null;
  p.updated_at    = new Date().toISOString().split('T')[0];
  p.updated_by    = currentUser.display_name;
  const parseInput = document.getElementById('ei-parse-input');
  if (parseInput) parseInput.value = '';
  closeModalDirect();
  toggleStoreEdit(false);
  populateStoreRecord();
}

// ── Services Tab ──
function renderStoreServices() {
  const enrollments = DB.service_enrollments
    .filter(e=>e.store_id===currentStore.store_id)
    .sort((a,b)=> {
      if (a.active !== b.active) return a.active ? -1 : 1;
      const ca = getClientName(a.client_id), cb = getClientName(b.client_id);
      if (ca !== cb) return ca.localeCompare(cb);
      const ga = a.group_id ? getGroupName(a.group_id) : '', gb = b.group_id ? getGroupName(b.group_id) : '';
      if (ga !== gb) return ga.localeCompare(gb);
      return getServiceName(a.service_id).localeCompare(getServiceName(b.service_id));
    });
  document.getElementById('store-services-tbody').innerHTML = enrollments.length ? enrollments.map(e=>{
    const resigned  = !e.active && e.resigned_date;
    const pending   = !e.installed_date && !resigned;
    const hasNotice = e.resignation_notification_date && !resigned;
    const rowClass  = resigned ? 'class="td-struck"' : '';
    const statusBadge = resigned
      ? '<span class="badge badge-red">Resigned</span>'
      : pending
        ? '<span class="badge badge-amber">Pending</span>'
        : hasNotice
          ? '<span class="badge badge-orange">Notice Given</span>'
          : '<span class="badge badge-green">Active</span>';
    return `<tr ${rowClass}>
      <td><strong style="font-weight:500;">${getServiceName(e.service_id)}</strong></td>
      <td>${getClientName(e.client_id)}</td>
      <td>${e.group_id ? getGroupName(e.group_id) : '—'}</td>
      <td class="td-mono">${e.client_store_id||'—'}</td>
      <td>${e.installed_date||'—'}</td>
      <td>${e.resignation_notification_date ? `<span style="color:var(--amber);font-weight:500;">${e.resignation_notification_date}</span>` : '—'}</td>
      <td>${e.resigned_date||'—'}</td>
      <td>${statusBadge}</td>
      <td><button class="btn btn-secondary btn-sm" onclick="showEditEnrollmentModal(${e.enrollment_id})">Edit</button></td>
    </tr>`;
  }).join('') : '<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--text-3);">No service enrollments</td></tr>';
}

function showEditEnrollmentModal(enrollment_id) {
  const e = DB.service_enrollments.find(x=>x.enrollment_id===enrollment_id);
  const resigned = !e.active && e.resigned_date;

  // Build group options for current client (client is read-only)
  const groupOptions = '<option value="">— None —</option>' +
    DB.groups.filter(g=>g.client_id===e.client_id).map(g=>`<option value="${g.group_id}" ${g.group_id===e.group_id?'selected':''}>${g.group_name}</option>`).join('');

  // Danger Zone — changes based on state
  const dangerActions = resigned ? `
    <div style="border-top:1px solid var(--border);margin-top:16px;padding-top:16px;">
      <div style="font-size:11px;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:10px;">Actions</div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-secondary btn-sm" onclick="applyReactivate(${e.enrollment_id})">Reactivate</button>
        <button class="btn btn-danger btn-sm" onclick="deleteEnrollment(${e.enrollment_id})">Remove record</button>
      </div>
    </div>` : `
    <div style="border-top:1px solid var(--border);margin-top:16px;padding-top:16px;">
      <div style="font-size:11px;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:10px;">Actions</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${!e.resignation_notification_date ? `<button class="btn btn-amber btn-sm" onclick="applyResignNotice(${e.enrollment_id})">Add Resignation Notice</button>` : ''}
        <button class="btn btn-danger btn-sm" onclick="applyResign(${e.enrollment_id})">Resign Enrollment</button>
        <button class="btn btn-danger btn-sm" onclick="deleteEnrollment(${e.enrollment_id})">Remove record</button>
      </div>
    </div>`;

  const currentStatus = resigned ? '<span class="badge badge-red">Resigned</span>'
    : !e.installed_date ? '<span class="badge badge-amber">Pending</span>'
    : e.resignation_notification_date ? '<span class="badge badge-orange">Notice Given</span>'
    : '<span class="badge badge-green">Active</span>';

  openModal(`Edit Enrollment — ${getServiceName(e.service_id)}`, `
    <div class="form-grid">
      <div class="form-group" style="margin-bottom:12px;">
        <label class="form-label">Service</label>
        <div style="font-size:14px;font-weight:500;color:var(--text-1);padding:6px 0;">${getServiceName(e.service_id)}</div>
      </div>
      <div class="form-group" style="margin-bottom:12px;">
        <label class="form-label">Client</label>
        <div style="font-size:14px;font-weight:500;color:var(--text-1);padding:6px 0;">${getClientName(e.client_id)}</div>
      </div>
      <div class="form-group" style="margin-bottom:12px;">
        <label class="form-label">Status</label>
        <div style="padding:6px 0;">${currentStatus}</div>
      </div>
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Group</label>
        <select class="form-select" id="ee-group">${groupOptions}</select>
      </div>
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Client Store ID</label>
        <input class="form-input" id="ee-csi" value="${e.client_store_id||''}">
      </div>
      <div class="form-group" style="margin-bottom:12px;">
        <label class="form-label">Installed Date</label>
        <div style="display:flex;gap:6px;align-items:center;">
          <input class="form-input" type="date" id="ee-installed" value="${e.installed_date||''}" style="flex:1;">
          ${e.installed_date ? `<button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('ee-installed').value=''">Clear</button>` : ''}
        </div>
      </div>
      <div class="form-group" style="margin-bottom:12px;">
        <label class="form-label">Resignation Notice Date</label>
        <div style="display:flex;gap:6px;align-items:center;">
          <input class="form-input" type="date" id="ee-notice" value="${e.resignation_notification_date||''}" style="flex:1;">
          ${e.resignation_notification_date ? `<button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('ee-notice').value=''">Clear</button>` : ''}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Resigned Date</label>
        <input class="form-input" type="date" id="ee-resigned" value="${e.resigned_date||''}">
      </div>
    </div>
    ${dangerActions}`, ()=>{
    const editCsi = (document.getElementById('ee-csi').value || '').trim();
    if (editCsi) {
      const csiDupe = DB.service_enrollments.find(x =>
        x.client_id === e.client_id && x.service_id === e.service_id &&
        (x.client_store_id || '').trim() === editCsi && x.enrollment_id !== e.enrollment_id
      );
      if (csiDupe) {
        const dupStore = DB.stores.find(s => s.store_id === csiDupe.store_id);
        return alert(`Client Store ID "${editCsi}" is already assigned to ${dupStore ? dupStore.store_name : 'another store'} for ${getClientName(e.client_id)} / ${getServiceName(e.service_id)}.`);
      }
    }
    e.group_id        = document.getElementById('ee-group').value || null;
    e.client_store_id = editCsi;
    e.installed_date  = document.getElementById('ee-installed').value;
    e.resignation_notification_date = document.getElementById('ee-notice').value;
    e.resigned_date   = document.getElementById('ee-resigned').value;
    e.active          = !e.resigned_date;
    closeModalDirect(); renderStoreServices();
  });
}

function updateEditGroupOptions() {
  const clientId = document.getElementById('ee-client').value;
  const groups   = DB.groups.filter(g=>g.client_id===clientId);
  document.getElementById('ee-group').innerHTML = '<option value="">— None —</option>' +
    groups.map(g=>`<option value="${g.group_id}">${g.group_name}</option>`).join('');
}

function applyResignNotice(enrollment_id) {
  const e = DB.service_enrollments.find(x=>x.enrollment_id===enrollment_id);
  e.resignation_notification_date = new Date().toISOString().split('T')[0];
  closeModalDirect(); renderStoreServices();
}

function applyResign(enrollment_id) {
  if (!confirm('Mark this enrollment as resigned? This will set today as the resigned date and deactivate the enrollment.')) return;
  const e = DB.service_enrollments.find(x=>x.enrollment_id===enrollment_id);
  const date = new Date().toISOString().split('T')[0];
  if (!e.resignation_notification_date) e.resignation_notification_date = date;
  e.resigned_date = date;
  e.active = false;
  closeModalDirect(); renderStoreServices();
}

function applyReactivate(enrollment_id) {
  if (!confirm('Reactivate this enrollment? Resigned and notice dates will be cleared.')) return;
  const e = DB.service_enrollments.find(x=>x.enrollment_id===enrollment_id);
  e.resigned_date = '';
  e.resignation_notification_date = '';
  e.active = true;
  closeModalDirect(); renderStoreServices();
}

function deleteEnrollment(id) {
  if (confirm('Permanently remove this enrollment record?')) {
    const idx = DB.service_enrollments.findIndex(e=>e.enrollment_id===id);
    if (idx>-1) DB.service_enrollments.splice(idx,1);
    closeModalDirect(); renderStoreServices();
  }
}

function filterEnrollmentClients() {
  const q   = document.getElementById('ne-client-search').value.toLowerCase();
  const sel = document.getElementById('ne-client');
  const filtered = [...DB.clients]
    .sort((a, b) => a.client_name.localeCompare(b.client_name))
    .filter(c => !q || c.client_name.toLowerCase().includes(q));
  sel.innerHTML = filtered.length
    ? filtered.map(c => `<option value="${c.client_id}">${truncateLabel(c.client_name, 30)}</option>`).join('')
    : '<option value="">— No matches —</option>';
  updateEnrollmentOptions();
}

function showAddEnrollmentModal() {
  const clientOptions = sortedOptions(DB.clients, 'client_id', 'client_name', '', 30);
  openModal('Add Service Enrollment', `
    <div class="form-grid">
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Client *</label>
        <input class="form-input" id="ne-client-search" placeholder="Search clients…" oninput="filterEnrollmentClients()" autocomplete="off" style="margin-bottom:6px;">
        <select class="form-select" id="ne-client" onchange="updateEnrollmentOptions()">${clientOptions}</select>
      </div>
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Service *</label>
        <select class="form-select" id="ne-service"></select>
      </div>
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Group</label>
        <select class="form-select" id="ne-group"><option value="">— None —</option></select>
      </div>
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Client Store ID</label>
        <input class="form-input" id="ne-csi">
      </div>
      <div class="form-group"><label class="form-label">Installed Date</label>
        <input class="form-input" type="date" id="ne-installed">
      </div>
    </div>`, () => {
    const clientId  = document.getElementById('ne-client').value;
    const serviceId = document.getElementById('ne-service').value;
    if (!serviceId) return alert('Please select a service. If none appear, add the service to this client under the Systems tab first.');

    const duplicate = DB.service_enrollments.find(e =>
      e.store_id === currentStore.store_id && e.service_id === serviceId && e.client_id === clientId
    );
    if (duplicate) {
      const state = !duplicate.active && duplicate.resigned_date ? 'resigned' : 'already exists';
      alert(`An enrollment for ${getServiceName(serviceId)} / ${getClientName(clientId)} ${state} for this store. ${!duplicate.active ? 'Use the Edit modal to reactivate it.' : 'Duplicate enrollments are not allowed.'}`);
      return;
    }

    const newCsi = (document.getElementById('ne-csi').value || '').trim();
    if (newCsi) {
      const csiDupe = DB.service_enrollments.find(e =>
        e.client_id === clientId && e.service_id === serviceId &&
        (e.client_store_id || '').trim() === newCsi && e.store_id !== currentStore.store_id
      );
      if (csiDupe) {
        const dupStore = DB.stores.find(s => s.store_id === csiDupe.store_id);
        return alert(`Client Store ID "${newCsi}" is already assigned to ${dupStore ? dupStore.store_name : 'another store'} for ${getClientName(clientId)} / ${getServiceName(serviceId)}.`);
      }
    }

    DB.service_enrollments.push({
      enrollment_id: genId(), store_id: currentStore.store_id,
      client_id: clientId,
      group_id: document.getElementById('ne-group').value || null,
      service_id: serviceId,
      client_store_id: newCsi,
      installed_date: document.getElementById('ne-installed').value,
      resignation_notification_date: '', resigned_date: '', active: true
    });
    closeModalDirect(); renderStoreServices();
  });
  setTimeout(updateEnrollmentOptions, 50);
}

function updateEnrollmentOptions() {
  const clientId = document.getElementById('ne-client').value;
  const configuredIds = DB.client_service_settings
    .filter(cs => cs.client_id === clientId)
    .map(cs => cs.service_id);
  const services = DB.services.filter(s => s.active && configuredIds.includes(s.service_id));
  document.getElementById('ne-service').innerHTML = services.length
    ? sortedOptions(services, 'service_id', 'service_name')
    : '<option value="">— No systems configured for this client —</option>';
  const groups = DB.groups.filter(g => g.client_id === clientId);
  document.getElementById('ne-group').innerHTML =
    sortedOptions(groups, 'group_id', 'group_name', '<option value="">— None —</option>');
}

// ── Software Tab ──
function renderStoreSoftware() {
  const storeSw = (DB.store_software||[]).filter(s=>s.store_id===currentStore.store_id);
  const tbody = storeSw.length ? storeSw.map(s=>{
    const sw = DB.charter_software.find(x=>x.charter_software_id===s.charter_software_id);
    const name = sw ? sw.software_name : '—';
    const rowClass = !s.active ? 'class="td-struck"' : '';
    const statusBadge = s.active
      ? '<span class="badge badge-green">Active</span>'
      : '<span class="badge badge-red">Inactive</span>';
    return `<tr ${rowClass}>
      <td><strong style="font-weight:500;">${name}</strong></td>
      <td class="td-mono">${s.store_identifier||'—'}</td>
      <td>${statusBadge}</td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="editStoreSoftware(${s.store_software_id})">Edit</button>
      </td>
    </tr>`;
  }).join('') : '';

  document.getElementById('store-software-content').innerHTML = storeSw.length
    ? `<table style="width:100%;border-collapse:collapse;">
        <thead><tr>
          <th style="padding:10px 16px;text-align:left;font-size:11px;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;background:var(--bg);border-bottom:1px solid var(--border);">Software</th>
          <th style="padding:10px 16px;text-align:left;font-size:11px;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;background:var(--bg);border-bottom:1px solid var(--border);">Software ID</th>
          <th style="padding:10px 16px;text-align:left;font-size:11px;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;background:var(--bg);border-bottom:1px solid var(--border);">Status</th>
          <th style="padding:10px 16px;background:var(--bg);border-bottom:1px solid var(--border);"></th>
        </tr></thead>
        <tbody>${tbody}</tbody>
      </table>`
    : '<div class="empty-state"><div class="empty-state-text">No software assigned to this store yet.</div></div>';
}

function editStoreSoftware(id) {
  const s = (DB.store_software||[]).find(x=>x.store_software_id===id);
  const sw = DB.charter_software.find(x=>x.charter_software_id===s.charter_software_id);
  openModal(`Edit ${sw?sw.software_name:'Software'} ID`, `
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Store Identifier</label><input class="form-input" id="esw-identifier" value="${s.store_identifier||''}"></div>
    <div class="form-group" style="margin-bottom:16px;"><label class="form-label">Status</label>
      <select class="form-select" id="esw-active">
        <option value="true" ${s.active?'selected':''}>Active</option>
        <option value="false" ${!s.active?'selected':''}>Inactive</option>
      </select>
    </div>
    <div style="border-top:1px solid var(--border);padding-top:16px;">
      <div style="font-size:11px;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px;">Danger Zone</div>
      <button class="btn btn-danger btn-sm" onclick="deleteStoreSoftware(${id})">Remove Software</button>
    </div>`, ()=>{
    s.store_identifier = document.getElementById('esw-identifier').value;
    s.active           = document.getElementById('esw-active').value==='true';
    closeModalDirect(); renderStoreSoftware();
  });
}

function deleteStoreSoftware(id) {
  if (!confirm('Are you sure you want to remove this software?')) return;
  const idx = (DB.store_software||[]).findIndex(s=>s.store_software_id===id);
  if (idx>-1) DB.store_software.splice(idx,1);
  closeModalDirect();
  renderStoreSoftware();
}

function showAddStoreSoftwareModal() {
  const existing = (DB.store_software||[]).filter(s=>s.store_id===currentStore.store_id&&s.active).map(s=>s.charter_software_id);
  const available = DB.charter_software.filter(s=>s.active && !existing.includes(s.charter_software_id));
  if (!available.length) {
    alert('All active software is already assigned to this store.');
    return;
  }
  openModal('Add Software', `
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Software *</label>
      <select class="form-select" id="asw-type">${available.map(s=>`<option value="${s.charter_software_id}">${s.software_name}</option>`).join('')}</select>
    </div>
    <div class="form-group"><label class="form-label">Store Identifier</label><input class="form-input" id="asw-identifier" placeholder="e.g. 1710"></div>`, ()=>{
    if (!DB.store_software) DB.store_software = [];
    DB.store_software.push({
      store_software_id:   genId(),
      store_id:            currentStore.store_id,
      charter_software_id: parseInt(document.getElementById('asw-type').value),
      store_identifier:    document.getElementById('asw-identifier').value,
      active:              true
    });
    closeModalDirect(); renderStoreSoftware();
  });
}

// ── Users Tab ──
function renderStoreUsers() {
  const accessIds = (DB.user_store_access||[]).filter(a=>a.store_id===currentStore.store_id).map(a=>a.user_id);
  const users     = DB.users.filter(u=>getUserBehaviour(u)==='store_user' && accessIds.includes(u.user_id));
  document.getElementById('store-users-tbody').innerHTML = users.length ? users.map(u=>{
    const svcCount = (DB.user_service_access||[]).filter(a=>a.user_id===u.user_id).length;
    const svcBadge = svcCount === 0
      ? '<span class="badge badge-red">0 services</span>'
      : `<span class="badge badge-gray">${svcCount} service${svcCount===1?'':'s'}</span>`;
    return `<tr style="cursor:pointer;" onclick="showUserRecord('${u.user_id}')">
      <td><strong style="font-weight:500;">${u.display_name}</strong></td>
      <td style="color:var(--text-2);">${u.email||'—'}</td>
      <td>${u.phone||'—'}</td>
      <td>${svcBadge}</td>
      <td>${activeBadge(u.active)}</td>
      <td><button class="btn btn-danger btn-sm" onclick="event.stopPropagation();removeStoreUser('${u.user_id}')">Remove</button></td>
    </tr>`;
  }).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-3);">No store users assigned</td></tr>';
}

function removeStoreUser(user_id) {
  if (confirm('Remove this user from store?')) {
    const idx = (DB.user_store_access||[]).findIndex(a=>a.user_id===user_id&&a.store_id===currentStore.store_id);
    if (idx>-1) DB.user_store_access.splice(idx,1);
    renderStoreUsers();
  }
}

let _storeUserPrefill = {};

function prefillStoreUserField(field) {
  const el = document.getElementById('su-' + field);
  if (el) el.value = _storeUserPrefill[field] || '';
}

function showAddStoreUserModal() {
  _storeUserPrefill = {
    display: currentStore.store_name || '',
    email:   currentStore.email      || '',
    phone:   currentStore.phone      || '',
  };
  const fillBtn = (field, label) =>
    _storeUserPrefill[field]
      ? `<button type="button" class="btn btn-secondary btn-sm" style="font-size:11px;padding:2px 8px;" onclick="prefillStoreUserField('${field}')">← ${label}</button>`
      : '';
  openModal('Add Store User', `
    <div style="padding:10px 14px;background:var(--bg);border-radius:var(--radius);margin-bottom:16px;font-size:13px;color:var(--text-2);">
      Creating a store user for <strong>${currentStore.store_name}</strong>
    </div>
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;padding:10px 14px;border:1px solid var(--border);border-radius:var(--radius);">
      <span class="form-label" style="margin:0;">Role</span>
      <span class="badge badge-gray">Store User</span>
    </div>
    <div class="form-grid">
      <div class="form-group" style="margin-bottom:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <label class="form-label" style="margin:0;">Display Name *</label>${fillBtn('display','Store name')}
        </div>
        <input class="form-input" id="su-display">
      </div>
      <div class="form-group" style="margin-bottom:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <label class="form-label" style="margin:0;">Email</label>${fillBtn('email','Store email')}
        </div>
        <input class="form-input" id="su-email">
      </div>
      <div class="form-group" style="margin-bottom:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <label class="form-label" style="margin:0;">Phone</label>${fillBtn('phone','Store phone')}
        </div>
        <input class="form-input" id="su-phone" oninput="this.value=this.value.replace(/[^0-9\\s]/g,'')">
      </div>
      <div class="form-group" style="margin-bottom:12px;"><label class="form-label">First Name</label><input class="form-input" id="su-first"></div>
      <div class="form-group"><label class="form-label">Last Name</label><input class="form-input" id="su-last"></div>
    </div>`, () => {
    const display = document.getElementById('su-display').value.trim();
    const email   = document.getElementById('su-email').value.trim();
    if (!display) return alert('Display name is required');
    if (email && !isValidEmail(email)) return alert('Please enter a valid email address.');
    const userId = genGuid();
    DB.users.push({
      user_id:      userId,
      display_name: display,
      first_name:   document.getElementById('su-first').value,
      last_name:    document.getElementById('su-last').value,
      email,
      phone:        stripPhone(document.getElementById('su-phone').value),
      role:         'store',
      client_id:    null,
      active:       true,
    });
    if (!DB.user_store_access) DB.user_store_access = [];
    DB.user_store_access.push({ id: genId(), user_id: userId, store_id: currentStore.store_id });
    closeModalDirect();
    showUserRecord(userId, 'services');
  });
}

// ── Header Notices ──
const HEADER_TYPES = ['header_warning', 'header_general'];

function noticeClass(type) {
  return type === 'header_warning' ? 'notice-rose' : 'notice-teal';
}
function noticeBtnClass(type) {
  return type === 'header_warning' ? 'btn-rose' : 'btn-teal';
}
function noticeDeleteBtnClass(type) {
  return type === 'header_warning' ? 'btn-danger' : 'btn-secondary';
}

function renderStoreHeaderNotes() {
  const notices = DB.notes.filter(n=>n.store_id===currentStore.store_id && HEADER_TYPES.includes(n.note_type)).sort((a,b)=>b.created_at.localeCompare(a.created_at));
  const el = document.getElementById('store-header-notes');
  if (!notices.length) { el.innerHTML = ''; return; }
  el.innerHTML = `
    <div style="margin-bottom:16px;">
      ${notices.map(n=>`
        <div class="notice ${noticeClass(n.note_type)}" style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:6px;">
          <span style="flex:1;">${n.note_content}</span>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            <button class="btn ${noticeBtnClass(n.note_type)} btn-sm" onclick="editHeaderNote(${n.note_id})">Edit</button>
            <button class="btn ${noticeDeleteBtnClass(n.note_type)} btn-sm" onclick="deleteHeaderNote(${n.note_id})">Delete</button>
          </div>
        </div>`).join('')}
    </div>`;
}

function showAddHeaderNoteModal() {
  openModal('Add Notice', `
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Type</label>
      <select class="form-input" id="hn-type">
        <option value="header_general">General</option>
        <option value="header_warning">Warning</option>
      </select>
    </div>
    <div class="form-group"><label class="form-label">Notice</label><textarea class="form-input" id="hn-text" style="height:80px;padding:8px;resize:vertical;" placeholder="e.g. Best contact is Sarah"></textarea></div>`, ()=>{
    const text = document.getElementById('hn-text').value;
    const type = document.getElementById('hn-type').value;
    if (!text.trim()) return alert('Notice cannot be empty');
    const now = new Date().toISOString().slice(0,16).replace('T',' ');
    DB.notes.push({note_id:genId(),store_id:currentStore.store_id,note_content:text,created_by_user_id:currentUser.user_id,created_by_name:currentUser.display_name,created_at:now,updated_at:now,note_type:type});
    closeModalDirect(); renderStoreHeaderNotes();
  });
}

function editHeaderNote(id) {
  const note = DB.notes.find(n=>n.note_id===id);
  if (!note) return;
  openModal('Edit Notice', `
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Type</label>
      <select class="form-input" id="edit-hn-type">
        <option value="header_general"${note.note_type==='header_general'?' selected':''}>General</option>
        <option value="header_warning"${note.note_type==='header_warning'?' selected':''}>Warning</option>
      </select>
    </div>
    <div class="form-group"><label class="form-label">Notice</label><textarea class="form-input" id="edit-hn-text" style="height:80px;padding:8px;resize:vertical;">${note.note_content}</textarea></div>`, ()=>{
    note.note_content = document.getElementById('edit-hn-text').value;
    note.note_type    = document.getElementById('edit-hn-type').value;
    note.updated_at   = new Date().toISOString().slice(0,16).replace('T',' ');
    closeModalDirect(); renderStoreHeaderNotes();
  });
}

function deleteHeaderNote(id) {
  if (confirm('Delete this notice?')) {
    const idx = DB.notes.findIndex(n=>n.note_id===id);
    if (idx>-1) DB.notes.splice(idx,1);
    renderStoreHeaderNotes();
  }
}

// ── Notes Tab ──
function renderStoreNotes() {
  const notes = DB.notes.filter(n=>n.store_id===currentStore.store_id && !HEADER_TYPES.includes(n.note_type)).sort((a,b)=>b.created_at.localeCompare(a.created_at));
  document.getElementById('store-notes-list').innerHTML = notes.length ? notes.map(n=>`
    <div class="note-card">
      <div class="note-meta">
        <span><span class="note-author">${n.created_by_name}</span> · ${n.created_at}${n.updated_at!==n.created_at?' <em>(edited)</em>':''}</span>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-secondary btn-sm" onclick="editNote(${n.note_id})">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteNote(${n.note_id})">Delete</button>
        </div>
      </div>
      <div class="note-body">${n.note_content}</div>
    </div>`).join('') : '<div class="empty-state"><div class="empty-state-text">No notes yet.</div></div>';
}

function showAddNoteModal() {
  openModal('Add Note', `
    <div class="form-group"><label class="form-label">Note</label><textarea class="form-input" id="nn-text" style="height:100px;padding:8px;resize:vertical;" placeholder="Enter your note here..."></textarea></div>`, ()=>{
    const text = document.getElementById('nn-text').value;
    if (!text.trim()) return alert('Note cannot be empty');
    const now = new Date().toISOString().slice(0,16).replace('T',' ');
    DB.notes.push({note_id:genId(),store_id:currentStore.store_id,note_content:text,created_by_user_id:currentUser.user_id,created_by_name:currentUser.display_name,created_at:now,updated_at:now,note_type:'standard'});
    closeModalDirect(); renderStoreNotes();
  });
}

function editNote(id) {
  const note = DB.notes.find(n=>n.note_id===id);
  if (!note) return;
  openModal('Edit Note', `<div class="form-group"><label class="form-label">Note</label><textarea class="form-input" id="edit-note-text" style="height:100px;padding:8px;resize:vertical;">${note.note_content}</textarea></div>`, ()=>{
    note.note_content = document.getElementById('edit-note-text').value;
    note.updated_at   = new Date().toISOString().slice(0,16).replace('T',' ');
    closeModalDirect(); renderStoreNotes();
  });
}

function deleteNote(id) {
  if (confirm('Delete this note?')) {
    const idx = DB.notes.findIndex(n=>n.note_id===id);
    if (idx>-1) DB.notes.splice(idx,1);
    renderStoreNotes();
  }
}

// ── Duplicate detection ──
function normalizeAddr(s) {
  return (s || '').replace(/,/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

// Returns { hardBlock: { type, match } | null, softConflicts: [{ store, fields }] }
function checkStoreDuplicates({ streetAddress, kia_id, phone, email, name }, excludeStoreId = null) {
  const others = DB.stores.filter(p => p.store_id !== excludeStoreId);

  if (streetAddress) {
    const m = others.find(p => p.street_address && normalizeAddr(p.street_address) === normalizeAddr(streetAddress));
    if (m) return { hardBlock: { type: 'address', match: m }, softConflicts: [] };
  }

  if (kia_id) {
    const m = others.find(p => p.kia_id && p.kia_id.trim() === kia_id.trim());
    if (m) return { hardBlock: { type: 'kia', match: m }, softConflicts: [] };
  }

  const byStore = {};
  const soft = (storeId, field) => {
    if (!byStore[storeId]) byStore[storeId] = { store: others.find(p => p.store_id === storeId), fields: [] };
    if (!byStore[storeId].fields.includes(field)) byStore[storeId].fields.push(field);
  };

  if (name)  others.filter(p => p.store_name.toLowerCase() === name.toLowerCase()).forEach(p => soft(p.store_id, 'store name'));
  if (phone) others.filter(p => p.phone && stripPhone(p.phone) === phone).forEach(p => soft(p.store_id, 'phone'));
  if (email) others.filter(p => p.email && p.email.toLowerCase() === email.toLowerCase()).forEach(p => soft(p.store_id, 'email'));

  return { hardBlock: null, softConflicts: Object.values(byStore) };
}

function duplicateStoreCard(store, matchedFields) {
  return `
    <div style="border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <a href="#" style="font-weight:500;font-size:13px;color:var(--navy);"
           onclick="event.preventDefault();closeModalDirect();showStoreRecord('${store.store_id}')">${store.store_name}</a>
        <span class="badge badge-gray">${store.ch_code}</span>
      </div>
      <div style="font-size:12px;color:var(--text-2);display:flex;flex-direction:column;gap:2px;">
        <div>${store.street_address || '—'}</div>
        <div>${formatPhone(store.phone) || '—'} &middot; ${store.email || '—'}</div>
        <div style="margin-top:4px;color:var(--navy);">Matching field${matchedFields.length>1?'s':''}: <strong>${matchedFields.join(', ')}</strong></div>
      </div>
    </div>`;
}

function showHardBlockModal(type, match, backFn = null) {
  const isAddr = type === 'address';
  openModal(
    isAddr ? 'Duplicate Address' : 'Duplicate KIA ID',
    `<div class="notice notice-rose" style="margin-bottom:14px;">
      ${isAddr
        ? 'A store already exists at this address. Street addresses must be unique.'
        : `KIA ID <strong>${match.kia_id}</strong> is already assigned to another store. KIA IDs must be unique.`}
    </div>
    <div class="field-section-title">Existing record</div>
    ${duplicateStoreCard(match, [isAddr ? 'street address' : 'KIA ID'])}`,
    null
  );
  if (backFn) setModalBackBtn(backFn);
}

function showSoftWarningModal(conflicts, onContinue, backFn = null) {
  const fieldNames = [...new Set(conflicts.flatMap(c => c.fields))];
  openModal('Possible Duplicate', `
    <div class="notice notice-amber" style="margin-bottom:14px;">
      The ${fieldNames.join(' and ')} you entered ${conflicts.length > 1 ? 'match existing stores' : 'matches an existing store'}.
      Review the record${conflicts.length > 1 ? 's' : ''} below before continuing.
    </div>
    ${conflicts.map(c => duplicateStoreCard(c.store, c.fields)).join('')}
    <p style="font-size:12px;color:var(--text-2);margin-top:10px;">
      The address is different, so this may be a legitimate record. You can continue if you're sure.
    </p>`,
    onContinue
  );
  document.getElementById('modal-confirm-btn').textContent = 'Continue anyway';
  if (backFn) setModalBackBtn(backFn);
}

// ── Add Store modal ──
const ADD_STORE_FORM = `
  <div class="form-grid">
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Store Name *</label><input class="form-input" id="ns-name" placeholder="e.g. Smith's Pharmacy"></div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">KIA ID</label><input class="form-input" id="ns-kia"></div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Phone *</label><input class="form-input" id="ns-phone" oninput="this.value=this.value.replace(/[^0-9\\s]/g,'')"></div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Email</label><input class="form-input" id="ns-email"></div>
  </div>
  <div style="margin-bottom:12px;">
    <label class="form-label" style="margin-bottom:5px;display:block;">Paste full address to auto-fill</label>
    <div style="display:flex;gap:8px;">
      <input class="form-input" id="ns-parse-input" placeholder="e.g. 87 Percy Street Portland VIC 3305" style="flex:1;">
      <button type="button" class="btn btn-secondary" onclick="parseAddressNew()">Parse</button>
    </div>
  </div>
  <div class="form-grid">
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Street Number</label><input class="form-input" id="ns-street-number" placeholder="e.g. 87 or Shop 2/11"></div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Street Name *</label><input class="form-input" id="ns-street-name"></div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">Suburb *</label><input class="form-input" id="ns-suburb"></div>
    <div class="form-group" style="margin-bottom:12px;"><label class="form-label">State *</label>
      <select class="form-select" id="ns-state">
        <option value="">— Select —</option>
        <option>VIC</option><option>NSW</option><option>QLD</option>
        <option>SA</option><option>WA</option><option>TAS</option><option>NT</option><option>ACT</option>
      </select>
    </div>
    <div class="form-group"><label class="form-label">Postcode</label><input class="form-input" id="ns-postcode"></div>
  </div>`;

let addStoreFormData = null;

function commitNewStore(store) {
  DB.stores.push(store);
  closeModalDirect();
  renderStores();
}

function showAddStoreModal(prefill = null) {
  openModal('Add Store', ADD_STORE_FORM, () => {
    const name         = document.getElementById('ns-name').value.trim();
    const phone        = stripPhone(document.getElementById('ns-phone').value);
    const email        = (document.getElementById('ns-email').value || '').trim();
    const kia_id       = (document.getElementById('ns-kia').value || '').trim();
    const streetNumber = document.getElementById('ns-street-number').value.trim();
    const streetName   = document.getElementById('ns-street-name').value.trim();
    const suburb       = document.getElementById('ns-suburb').value.trim();
    const state        = document.getElementById('ns-state').value;
    const postcode     = document.getElementById('ns-postcode').value.trim();

    if (!name)                            return alert('Store name is required');
    if (!phone)                           return alert('Phone number is required');
    if (email && !isValidEmail(email))    return alert('Please enter a valid email address.');
    if (!streetName || !suburb || !state) return alert('Street name, suburb and state are required');

    const streetAddress = buildStreetAddress(streetNumber, streetName, suburb, state, postcode);

    addStoreFormData = { name, phone, email, kia_id, streetNumber, streetName, suburb, state, postcode };
    const backFn = () => showAddStoreModal(addStoreFormData);

    const newStore = {
      store_id: genGuid(), ch_code: genChCode(), store_name: name,
      street_number: streetNumber, street_name: streetName,
      suburb, state, postcode, street_address: streetAddress,
      phone, email, kia_id,
      banner_id: null, dispense_software_id: null, pos_software_id: null,
      active: true, updated_at: new Date().toISOString().split('T')[0],
      updated_by: currentUser.display_name, resignation_notification_date: ''
    };

    const { hardBlock, softConflicts } = checkStoreDuplicates({ streetAddress, kia_id, phone, email, name });
    if (hardBlock)            return showHardBlockModal(hardBlock.type, hardBlock.match, backFn);
    if (softConflicts.length) return showSoftWarningModal(softConflicts, () => commitNewStore(newStore), backFn);
    commitNewStore(newStore);
  });

  if (prefill) {
    document.getElementById('ns-name').value          = prefill.name || '';
    document.getElementById('ns-phone').value         = prefill.phone || '';
    document.getElementById('ns-email').value         = prefill.email || '';
    document.getElementById('ns-kia').value           = prefill.kia_id || '';
    document.getElementById('ns-street-number').value = prefill.streetNumber || '';
    document.getElementById('ns-street-name').value   = prefill.streetName || '';
    document.getElementById('ns-suburb').value        = prefill.suburb || '';
    document.getElementById('ns-state').value         = prefill.state || '';
    document.getElementById('ns-postcode').value      = prefill.postcode || '';
  }
}

function parseAddressString(raw) {
  // Full state name → abbreviation map
  const stateMap = {
    'victoria': 'VIC', 'new south wales': 'NSW', 'queensland': 'QLD',
    'south australia': 'SA', 'western australia': 'WA', 'tasmania': 'TAS',
    'northern territory': 'NT', 'australian capital territory': 'ACT'
  };

  let working = raw.trim();

  // Extract postcode (4 digits near end)
  const postcodeMatch = working.match(/\b(\d{4})\b[\s,]*$/);
  const postcode = postcodeMatch ? postcodeMatch[1] : '';
  if (postcodeMatch) working = working.slice(0, postcodeMatch.index).trim();

  // Extract full state names first (before abbreviations, longest match first)
  let state = '';
  const fullStateNames = Object.keys(stateMap).sort((a,b) => b.length - a.length);
  for (const name of fullStateNames) {
    const re = new RegExp(name, 'i');
    if (re.test(working)) {
      state = stateMap[name];
      working = working.replace(re, ' ').replace(/\s+/g, ' ').trim();
      break;
    }
  }
  // Fall back to abbreviations if no full name matched
  if (!state) {
    const abbrMatch = working.match(/\b(VIC|NSW|QLD|SA|WA|TAS|NT|ACT)\b/i);
    if (abbrMatch) {
      state = abbrMatch[1].toUpperCase();
      working = working.replace(abbrMatch[0], ' ').replace(/\s+/g, ' ').trim();
    }
  }

  // Strip trailing commas and clean up
  working = working.replace(/,\s*$/, '').trim();

  // Split on commas — common in addresses like "256-258 Banna Ave, Griffith, Griffith"
  const commaParts = working.split(',').map(s => s.trim()).filter(Boolean);

  let streetNumber = '', streetName = '', suburb = '';

  if (commaParts.length >= 2) {
    // Last part is suburb (deduplicate if repeated e.g. "Griffith, Griffith")
    const rawSuburb = commaParts[commaParts.length - 1];
    const prevPart  = commaParts[commaParts.length - 2];
    suburb = rawSuburb.toLowerCase() === prevPart.toLowerCase() ? rawSuburb : rawSuburb;

    // First part is street
    const streetPart = commaParts[0];
    const numMatch = streetPart.match(/^((?:\d+[\w\/-]*(?:[-\/]\d+[\w]*)*)|(?:(?:shop|unit|suite|level|lot|flat)\s*[\w\/\-]+))\s+/i);
    streetNumber = numMatch ? numMatch[1].trim() : '';
    streetName   = streetPart.slice(streetNumber.length).trim();
  } else {
    // No commas — parse positionally
    const numMatch = working.match(/^((?:\d+[\w\/-]*(?:[-\/]\d+[\w]*)*)|(?:(?:shop|unit|suite|level|lot|flat)\s*[\w\/\-]+))\s+/i);
    streetNumber = numMatch ? numMatch[1].trim() : '';
    const rest   = working.slice(streetNumber.length).trim();
    const words  = rest.split(/\s+/);
    suburb       = words.length > 1 ? words[words.length - 1] : '';
    streetName   = words.slice(0, words.length > 1 ? -1 : undefined).join(' ');
  }

  // Deduplicate suburb if it appears twice in comma parts
  if (commaParts.length >= 3) {
    const last = commaParts[commaParts.length - 1].toLowerCase();
    const prev = commaParts[commaParts.length - 2].toLowerCase();
    if (last === prev) suburb = commaParts[commaParts.length - 1];
  }

  return { streetNumber, streetName, suburb, state, postcode };
}

function parseAddress() {
  const raw = document.getElementById('ei-parse-input').value.trim();
  if (!raw) return;
  const p = parseAddressString(raw);
  document.getElementById('ei-street-number').value = p.streetNumber;
  document.getElementById('ei-street-name').value   = p.streetName;
  document.getElementById('ei-suburb').value        = p.suburb;
  document.getElementById('ei-state').value         = p.state;
  document.getElementById('ei-postcode').value      = p.postcode;
}

function parseAddressNew() {
  const raw = document.getElementById('ns-parse-input').value.trim();
  if (!raw) return;
  const p = parseAddressString(raw);
  document.getElementById('ns-street-number').value = p.streetNumber;
  document.getElementById('ns-street-name').value   = p.streetName;
  document.getElementById('ns-suburb').value        = p.suburb;
  document.getElementById('ns-state').value         = p.state;
  document.getElementById('ns-postcode').value      = p.postcode;
}

// ── Advanced Search ──
function showAdvancedSearch() {
  document.getElementById('as-pos').innerHTML     = '<option value="">Any POS</option>'     + DB.software.filter(s=>s.is_pos).map(s=>`<option value="${s.software_id}">${s.software_name}</option>`).join('');
  document.getElementById('as-dispense').innerHTML= '<option value="">Any Dispense</option>' + DB.software.filter(s=>s.is_dispense).map(s=>`<option value="${s.software_id}">${s.software_name}</option>`).join('');
  showPage('advanced-search');
}

function runAdvancedSearch() {
  const name        = document.getElementById('as-name').value.toLowerCase();
  const chcode      = document.getElementById('as-chcode').value.toLowerCase();
  const kia         = document.getElementById('as-kia').value;
  const phone       = document.getElementById('as-phone').value.replace(/\s/g,'');
  const address     = document.getElementById('as-address').value.toLowerCase();
  const swId        = document.getElementById('as-software-id').value;
  const clientStoreId = document.getElementById('as-client-store-id').value.toLowerCase();
  const state       = document.getElementById('as-state').value;
  const pos         = document.getElementById('as-pos').value;
  const dispense    = document.getElementById('as-dispense').value;
  const active      = document.getElementById('as-active').value;

  const results = DB.stores.filter(p=>{
    if (name    && !p.store_name.toLowerCase().includes(name)) return false;
    if (chcode  && !p.ch_code.toLowerCase().includes(chcode))     return false;
    if (kia     && !(p.kia_id||'').includes(kia))                 return false;
    if (phone   && !(p.phone||'').replace(/\s/g,'').includes(phone)) return false;
    if (address && !(p.street_address||'').toLowerCase().includes(address)) return false;
    if (state   && p.state || getState(p.street_address)!==state)            return false;
    if (active!=='' && String(p.active)!==active)                 return false;
    if (pos     && p.pos_software_id!==parseInt(pos))             return false;
    if (dispense && p.dispense_software_id!==parseInt(dispense))  return false;
    if (swId    && !DB.store_software.some(s=>s.store_id===p.store_id&&s.store_identifier.includes(swId))) return false;
    if (clientStoreId && !DB.service_enrollments.some(e=>e.store_id===p.store_id&&(e.client_store_id||'').toLowerCase().includes(clientStoreId))) return false;
    return true;
  });

  document.getElementById('as-results-card').style.display = 'block';
  document.getElementById('as-results-label').textContent  = `${results.length} result${results.length!==1?'s':''} found`;
  document.getElementById('as-results-tbody').innerHTML = results.length ? results.map(p=>`
    <tr>
      <td class="td-mono">${p.ch_code}</td>
      <td>${p.store_name}</td>
      <td class="td-mono">${p.kia_id||'—'}</td>
      <td>${formatPhone(p.phone)}</td>
      <td><span class="badge badge-gray">${p.state || getState(p.street_address)||'—'}</span></td>
      <td>${activeBadge(p.active)}</td>
      <td><button class="btn btn-secondary btn-sm" onclick="showStoreRecord('${p.store_id}')">View</button></td>
    </tr>`).join('') : '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-3);">No stores match your search criteria</td></tr>';
}

function clearAdvancedSearch() {
  ['as-name','as-chcode','as-kia','as-phone','as-address','as-software-id','as-client-store-id'].forEach(id=>document.getElementById(id).value='');
  ['as-state','as-pos','as-dispense','as-active'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('as-results-card').style.display='none';
}
