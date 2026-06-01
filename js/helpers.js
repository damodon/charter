// ════════════════════════════════════════
// HELPERS — shared utility functions
// ════════════════════════════════════════

let nextId = 1000;
function genId() { return ++nextId; }
function genGuid() { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&0x3|0x8)).toString(16);}); }
function genChCode() { const max = Math.max(...DB.stores.map(p=>parseInt(p.ch_code.replace('CH','')))); return 'CH'+String(max+1).padStart(6,'0'); }

// ── Lookups ──
function getState(address) {
  if (!address) return '';
  const m = address.match(/\b(VIC|NSW|QLD|SA|WA|TAS|NT|ACT)\b/);
  return m ? m[1] : '';
}
function getLocalTime(state) {
  const now = new Date();
  const offsets = {VIC:10,NSW:10,QLD:10,SA:9.5,WA:8,TAS:10,NT:9.5,ACT:10};
  const off = offsets[state];
  if (!off) return '—';
  const utc = now.getTime() + now.getTimezoneOffset()*60000;
  const local = new Date(utc + off*3600000);
  return local.toLocaleTimeString('en-AU',{hour:'2-digit',minute:'2-digit',hour12:true});
}
function getSoftwareName(id) { const s = DB.software.find(x=>x.software_id===id); return s ? s.software_name : '—'; }
function getBannerName(id)   { const b = DB.banners.find(x=>x.banner_id===id); return b ? b.banner_name : '—'; }
function getClientName(id)   { const c = DB.clients.find(x=>x.client_id===id); return c ? c.client_name : '—'; }
function getGroupName(id)    { const g = DB.groups.find(x=>x.group_id===id); return g ? g.group_name : '—'; }
function getServiceName(id)  { const s = DB.services.find(x=>x.service_id===id); return s ? s.service_name : '—'; }
function getCompanyName(id)  { const c = DB.software_companies.find(x=>x.company_id===id); return c ? c.company_name : '—'; }

function truncateLabel(text, max) {
  const s = String(text);
  return max && s.length > max ? s.slice(0, max) + '…' : s;
}

// Sorts an array and returns <option> HTML, alphabetically by labelKey.
// Use this for all dropdowns to keep ordering consistent site-wide.
// Pass maxLen to truncate long labels (useful for client name dropdowns).
function sortedOptions(arr, valueKey, labelKey, leadingHtml='', maxLen=0) {
  const opts = [...arr]
    .sort((a, b) => String(a[labelKey]).localeCompare(String(b[labelKey])))
    .map(item => `<option value="${item[valueKey]}">${truncateLabel(item[labelKey], maxLen)}</option>`)
    .join('');
  return leadingHtml + opts;
}

// ── Badges ──
function getUserBehaviour(u) {
  if (!u || !u.role_id) return '';
  const def = DB.role_definitions.find(r => r.role_id === u.role_id);
  return def ? def.behaviour : '';
}

function roleBadge(roleId) {
  if (!roleId) return '<span class="badge badge-gray">—</span>';
  const def = DB.role_definitions.find(r => r.role_id === roleId);
  if (!def) return `<span class="badge badge-gray">${roleId}</span>`;
  const clsMap = { superadmin: 'badge-navy', headoffice: 'badge-amber' };
  const cls = clsMap[def.behaviour] || 'badge-gray';
  return `<span class="badge ${cls}">${def.display_name}</span>`;
}
function activeBadge(active) {
  return active
    ? '<span class="badge badge-green">Active</span>'
    : '<span class="badge badge-red">Inactive</span>';
}
function storeStatusBadge(status) {
  if (status === 'active')   return '<span class="badge badge-green">Active</span>';
  if (status === 'closed')   return '<span class="badge badge-red">Closed</span>';
  return '<span class="badge badge-gray">Inactive</span>';
}

// ── Validation ──
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ── Duplicate checks ──
function clientNameExists(name, excludeClientId=null) {
  const lower = name.toLowerCase();
  const found = DB.clients.find(c => c.client_name.toLowerCase() === lower && c.client_id !== excludeClientId);
  return found ? found.client_name : null;
}
function groupNameExistsForClient(clientId, name, excludePrimaryId=null, excludeSecondaryId=null) {
  const lower = name.toLowerCase();
  const p = DB.groups.find(g => g.client_id === clientId && g.group_name.toLowerCase() === lower && g.group_id !== excludePrimaryId);
  const s = (DB.secondary_groups||[]).find(g => g.client_id === clientId && g.secondary_group_name.toLowerCase() === lower && g.secondary_group_id !== excludeSecondaryId);
  return p ? p.group_name : s ? s.secondary_group_name : null;
}

// ── Service helpers ──
function getStoreServices(store_id, clientId=null) {
  return DB.service_enrollments.filter(e => e.store_id === store_id && e.active && (!clientId || e.client_id === clientId));
}
function storeHasService(store_id, serviceId, clientId=null) {
  return getStoreServices(store_id, clientId).some(e => e.service_id === serviceId);
}

// ── Select populators ──
function populateBannerSelect(elId, selected) {
  const el = document.getElementById(elId);
  el.innerHTML = '<option value="">— No Banner —</option>' +
    DB.banners.filter(b=>b.active).map(b=>`<option value="${b.banner_id}" ${b.banner_id===selected?'selected':''}>${b.banner_name}</option>`).join('');
}
function populateSoftwareSelect(elId, dispense, pos, selected) {
  const el = document.getElementById(elId);
  el.innerHTML = '<option value="">— None —</option>' +
    DB.software.filter(s=>s.active&&(dispense?s.is_dispense:true)&&(pos?s.is_pos:true)&&(!dispense||!pos))
      .map(s=>`<option value="${s.software_id}" ${s.software_id===selected?'selected':''}>${s.software_name}</option>`).join('');
}

// ── Toast ──
function showToast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.style.opacity = '1';
  clearTimeout(el._toastTimeout);
  el._toastTimeout = setTimeout(() => { el.style.opacity = '0'; }, 2000);
}

function showConfirmToast(message, onConfirm) {
  const existing = document.getElementById('confirm-toast');
  if (existing) existing.remove();
  const backdrop = document.createElement('div');
  backdrop.id = 'confirm-toast-backdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.25);z-index:9998;';
  const el = document.createElement('div');
  el.id = 'confirm-toast';
  el.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:#fff;color:#1a2a3a;padding:28px 40px;border-radius:10px;font-size:15px;font-weight:500;font-family:"DM Sans",sans-serif;z-index:9999;box-shadow:0 8px 32px rgba(0,0,0,0.18);text-align:center;min-width:340px;max-width:480px;line-height:1.5;';
  el.innerHTML = `<div style="margin-bottom:20px;">${message}</div><div style="display:flex;gap:10px;justify-content:center;"><button id="cft-proceed" class="btn btn-primary">Proceed</button><button id="cft-cancel" class="btn btn-secondary">Cancel</button></div>`;
  document.body.appendChild(backdrop);
  document.body.appendChild(el);
  const dismiss = () => { el.remove(); backdrop.remove(); };
  document.getElementById('cft-proceed').addEventListener('click', () => { onConfirm(); dismiss(); });
  document.getElementById('cft-cancel').addEventListener('click', dismiss);
  backdrop.addEventListener('click', dismiss);
}

// ── CSV Export ──
function downloadCSV(filename, headers, rows) {
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map(r => r.map(esc).join(',')).join('\n');
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([csv], {type:'text/csv'})),
    download: filename,
  });
  a.click();
  URL.revokeObjectURL(a.href);
}

// ── Pagination ──
function renderPagination(containerId, total, current, perPage, callback, perPageCallback) {
  const totalPages = Math.ceil(total / perPage);
  const container  = document.getElementById(containerId);
  if (totalPages <= 1 && !perPageCallback) { container.innerHTML = ''; return; }

  const sizes = [10, 20, 50, 100];
  let html = '';

  if (perPageCallback) {
    html += `<span style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-2);">Show
      <select style="height:28px;padding:0 6px;border:1px solid var(--border);border-radius:6px;font-size:12px;font-family:'DM Sans',sans-serif;background:white;cursor:pointer;"
        onchange="(${perPageCallback.toString()})(parseInt(this.value))">
        ${sizes.map(s => `<option value="${s}"${s === perPage ? ' selected' : ''}>${s}</option>`).join('')}
      </select>
    </span>`;
  }

  if (totalPages > 1) {
    html += `<span class="pagination-info">Showing ${Math.min((current-1)*perPage+1, total)}–${Math.min(current*perPage, total)} of ${total}</span>`;
    html += `<button class="page-btn" onclick="(${callback.toString()})(${current-1})" ${current===1?'disabled':''}>‹</button>`;
    for (let i = 1; i <= totalPages; i++) {
      if (i===1||i===totalPages||Math.abs(i-current)<=1) {
        html += `<button class="page-btn ${i===current?'active':''}" onclick="(${callback.toString()})(${i})">${i}</button>`;
      } else if (Math.abs(i-current)===2) {
        html += `<span style="padding:0 4px;color:var(--text-3);">…</span>`;
      }
    }
    html += `<button class="page-btn" onclick="(${callback.toString()})(${current+1})" ${current===totalPages?'disabled':''}>›</button>`;
  } else {
    html += `<span class="pagination-info">${total} result${total !== 1 ? 's' : ''}</span>`;
  }

  container.innerHTML = html;
}
